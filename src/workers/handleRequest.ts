import type { WorkerRequest, WorkerResponse } from '../contracts/index.js';
import { detect, redact } from '../core/index.js';
import { PseudonymRegistry } from '../core/redaction/pseudonyms.js';
import { buildSanitizedCsv } from '../services/csv.js';

/** Worker-local, in-memory pseudonym registry. */
let registry = new PseudonymRegistry();

/** Reset worker session state (clears pseudonym mappings). */
export function resetWorkerSession(): void {
  registry = new PseudonymRegistry();
}

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

/** Pure request handler (no `self`), testable in isolation. */
export function handleRequest(request: WorkerRequest): WorkerResponse {
  if (request.kind === 'reset') {
    resetWorkerSession();
    return { requestId: request.requestId, kind: 'reset', ok: true };
  }

  const payload = request.payload;
  if (!payload) {
    return { requestId: request.requestId, kind: 'process', ok: false, error: 'Missing payload.' };
  }

  const started = nowMs();
  try {
    const kind = payload.documentKind;
    const detection = detect(payload.source, { documentKind: kind });

    registry.clear();
    const redaction = redact(
      payload.source,
      {
        mode: payload.mode,
        selectedCategories: payload.selectedCategories,
        excludedOccurrenceIds: payload.excludedOccurrenceIds,
      },
      { documentKind: kind, registry },
    );

    let sanitizedCsv: string | undefined;
    let exportSafetyTransforms = 0;
    let audit = redaction.audit;
    if (kind === 'csv' && payload.produceSanitizedCsv !== false) {
      const csv = buildSanitizedCsv(redaction.sanitizedText);
      sanitizedCsv = payload.csvSafeExport === false ? redaction.sanitizedText : csv.csv;
      exportSafetyTransforms = payload.csvSafeExport === false ? 0 : csv.exportSafetyTransforms;
      audit = {
        ...audit,
        documentKind: 'csv',
        csvRowCount: csv.rowCount,
        csvColumnCount: csv.columnCount,
        exportSafetyTransforms,
      };
    }

    return {
      requestId: request.requestId,
      kind: 'process',
      ok: true,
      result: {
        detection,
        redaction,
        sanitizedCsv,
        exportSafetyTransforms,
        audit,
        durationMs: nowMs() - started,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown worker error.';
    return { requestId: request.requestId, kind: 'process', ok: false, error: message };
  }
}
