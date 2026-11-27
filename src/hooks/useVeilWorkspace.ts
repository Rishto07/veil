import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import type {
  ApplicationActions,
  EntityType,
  RedactionMode,
  WorkspaceViewModel,
} from '../contracts/index.js';
import { ENTITY_TYPES } from '../contracts/index.js';
import { DetectionWorkerClient, WorkerCancelledError } from '../services/workerClient.js';
import { downloadText, revokeAllObjectUrls } from '../services/download.js';
import { ingestFile, validateTextSize, IngestionError } from '../services/fileIngestion.js';
import { resetSession } from '../core/index.js';
import { buildAuditJson } from '../services/audit.js';
import { SAMPLE_TEXT } from '../assets/sample.js';
import { initialState, workspaceReducer, emptyCounts, type ProcessingPayload } from '../app/state.js';

const DEBOUNCE_MS = 180;

export function useVeilWorkspace(): WorkspaceViewModel {
  const [state, dispatch] = useReducer(workspaceReducer, undefined, initialState);
  const clientRef = useRef<DetectionWorkerClient | null>(null);
  const seqRef = useRef(0);
  const appliedRef = useRef(0);

  const getClient = useCallback((): DetectionWorkerClient => {
    if (!clientRef.current) {
      clientRef.current = new DetectionWorkerClient();
    }
    return clientRef.current;
  }, []);

  // Keep latest state in a ref so async callbacks read fresh values.
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });

  const runProcessing = useCallback(() => {
    const s = stateRef.current;
    const client = getClient();
    const seq = ++seqRef.current;
    dispatch({ type: 'PROCESSING_START' });

    void client
      .submit({
        source: s.input,
        mode: s.redactionMode,
        selectedCategories: s.selectedCategories,
        excludedOccurrenceIds: s.excludedOccurrenceIds,
        documentKind: s.isCsv ? 'csv' : 'text',
        produceSanitizedCsv: s.isCsv,
        csvSafeExport: true,
      })
      .promise.then((result) => {
        if (seq < appliedRef.current) return; // stale
        appliedRef.current = seq;
        const payload: ProcessingPayload = {
          sanitizedOutput: result.redaction.sanitizedText,
          sanitizedCsv: result.sanitizedCsv ?? null,
          occurrences: result.redaction.occurrences,
          countsByType: result.detection.countsByType,
          uniqueCountsByType: result.detection.uniqueCountsByType,
          redactedCountsByType: result.redaction.redactedCountsByType,
          diffSegments: result.redaction.diffSegments,
          audit: result.audit,
          durationMs: result.durationMs,
        };
        dispatch({ type: 'PROCESSING_SUCCESS', payload });
      })
      .catch((err: unknown) => {
        if (err instanceof WorkerCancelledError) return; // superseded
        if (seq < appliedRef.current) return;
        appliedRef.current = seq;
        const message = err instanceof Error ? err.message : 'Processing failed.';
        dispatch({ type: 'PROCESSING_ERROR', error: message });
      });
  }, [getClient]);

  // Debounced live reprocessing.
  useEffect(() => {
    if (state.input === '') {
      // Invalidate any in-flight result before publishing the empty state. The
      // worker may still finish, but its sequence can no longer overwrite a
      // document the user has cleared.
      const seq = ++seqRef.current;
      appliedRef.current = seq;
      dispatch({
        type: 'PROCESSING_SUCCESS',
        payload: {
          sanitizedOutput: '',
          sanitizedCsv: null,
          occurrences: [],
          countsByType: emptyCounts(),
          uniqueCountsByType: emptyCounts(),
          redactedCountsByType: emptyCounts(),
          diffSegments: [],
          audit: null,
          durationMs: 0,
        },
      });
      return;
    }
    const timer = setTimeout(() => runProcessing(), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [
    state.input,
    state.redactionMode,
    state.selectedCategories,
    state.excludedOccurrenceIds,
    state.isCsv,
    runProcessing,
  ]);

  // Cleanup worker + object URLs on unmount.
  useEffect(() => {
    return () => {
      clientRef.current?.terminate();
      revokeAllObjectUrls();
    };
  }, []);

  // ---- actions -------------------------------------------------------------
  const setInput = useCallback((text: string) => {
    try {
      validateTextSize(text);
    } catch (err) {
      const message = err instanceof IngestionError ? err.message : 'Input too large.';
      dispatch({ type: 'PROCESSING_ERROR', error: message });
      return;
    }
    dispatch({ type: 'SET_INPUT', input: text });
  }, []);

  const setRedactionMode = useCallback((mode: RedactionMode) => {
    dispatch({ type: 'SET_MODE', mode });
  }, []);

  const toggleCategory = useCallback((category: EntityType) => {
    dispatch({ type: 'TOGGLE_CATEGORY', category });
  }, []);

  const setSelectedCategories = useCallback((categories: EntityType[]) => {
    dispatch({ type: 'SET_CATEGORIES', categories });
  }, []);

  const toggleOccurrence = useCallback((occurrenceId: string) => {
    dispatch({ type: 'TOGGLE_OCCURRENCE', occurrenceId });
  }, []);

  const ingestFileAction = useCallback((file: File) => {
    void (async () => {
      try {
        const doc = await ingestFile(file);
        validateTextSize(doc.text);
        dispatch({
          type: 'SET_INPUT',
          input: doc.text,
          source: 'file',
          isCsv: doc.kind === 'csv',
          fileMetadata: {
            name: doc.fileName,
            size: doc.size,
            mimeType: doc.mimeType,
            lastModified: doc.lastModified,
            kind: doc.kind,
          },
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Could not read file.';
        dispatch({ type: 'PROCESSING_ERROR', error: message });
      }
    })();
  }, []);

  const loadSample = useCallback(() => {
    dispatch({ type: 'SET_INPUT', input: SAMPLE_TEXT, source: 'sample', isCsv: false, fileMetadata: null });
  }, []);

  const copySanitized = useCallback(async () => {
    const s = stateRef.current;
    const text = s.isCsv && s.sanitizedCsv ? s.sanitizedCsv : s.sanitizedOutput;
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text); // rejects on failure for UI handling
    } else {
      throw new Error('Clipboard API unavailable.');
    }
  }, []);

  const downloadSanitizedTxt = useCallback(() => {
    downloadText(stateRef.current.sanitizedOutput, 'veil-sanitized.txt', 'text/plain;charset=utf-8');
  }, []);

  const downloadSanitizedCsv = useCallback(() => {
    const s = stateRef.current;
    const csv = s.isCsv && s.sanitizedCsv ? s.sanitizedCsv : s.sanitizedOutput;
    downloadText(csv, 'veil-sanitized.csv', 'text/csv;charset=utf-8');
  }, []);

  const downloadAudit = useCallback(() => {
    downloadText(buildAuditJson(stateRef.current.audit), 'veil-audit.json', 'application/json;charset=utf-8');
  }, []);

  const clearSession = useCallback(() => {
    seqRef.current += 1;
    appliedRef.current = seqRef.current;
    const client = clientRef.current;
    if (client) {
      client.restart();
      void client.reset();
    }
    resetSession();
    revokeAllObjectUrls();
    dispatch({ type: 'CLEAR_SESSION' });
  }, []);

  const retry = useCallback(() => runProcessing(), [runProcessing]);

  const actions: ApplicationActions = useMemo(
    () => ({
      setInput,
      setRedactionMode,
      toggleCategory,
      setSelectedCategories,
      ingestFile: ingestFileAction,
      loadSample,
      copySanitized,
      downloadSanitizedTxt,
      downloadSanitizedCsv,
      downloadAudit,
      clearSession,
      retry,
      toggleOccurrence,
    }),
    [
      setInput,
      setRedactionMode,
      toggleCategory,
      setSelectedCategories,
      ingestFileAction,
      loadSample,
      copySanitized,
      downloadSanitizedTxt,
      downloadSanitizedCsv,
      downloadAudit,
      clearSession,
      retry,
      toggleOccurrence,
    ],
  );

  const totalOccurrences = state.occurrences.length;
  const totalUnique = ENTITY_TYPES.reduce((sum, t) => sum + (state.uniqueCountsByType[t] ?? 0), 0);
  const totalRedacted = ENTITY_TYPES.reduce((sum, t) => sum + (state.redactedCountsByType[t] ?? 0), 0);

  return {
    input: state.input,
    sanitizedOutput: state.sanitizedOutput,
    sanitizedCsv: state.sanitizedCsv,
    occurrences: state.occurrences,
    countsByType: state.countsByType,
    uniqueCountsByType: state.uniqueCountsByType,
    redactedCountsByType: state.redactedCountsByType,
    totalOccurrences,
    totalUnique,
    totalRedacted,
    redactionMode: state.redactionMode,
    processingState: state.processingState,
    selectedCategories: state.selectedCategories,
    excludedOccurrenceIds: state.excludedOccurrenceIds,
    fileMetadata: state.fileMetadata,
    error: state.error,
    diffSegments: state.diffSegments,
    audit: state.audit,
    source: state.source,
    isCsv: state.isCsv,
    lastDurationMs: state.lastDurationMs,
    actions,
  };
}
