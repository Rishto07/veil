import type {
  AuditSummary,
  DetectionOccurrence,
  DiffSegment,
  DocumentState,
  EntityType,
  FileMetadata,
  RedactionMode,
} from '../contracts/index.js';
import { ENTITY_TYPES } from '../contracts/index.js';

export interface WorkspaceState extends DocumentState {
  sanitizedCsv: string | null;
  excludedOccurrenceIds: string[];
  audit: AuditSummary | null;
  isCsv: boolean;
  lastDurationMs: number | null;
}

export function emptyCounts(): Record<EntityType, number> {
  const c = {} as Record<EntityType, number>;
  for (const t of ENTITY_TYPES) c[t] = 0;
  return c;
}

export function initialState(): WorkspaceState {
  return {
    input: '',
    sanitizedOutput: '',
    sanitizedCsv: null,
    occurrences: [],
    countsByType: emptyCounts(),
    uniqueCountsByType: emptyCounts(),
    redactedCountsByType: emptyCounts(),
    redactionMode: 'full_mask',
    processingState: 'idle',
    selectedCategories: [...ENTITY_TYPES],
    fileMetadata: null,
    error: null,
    diffSegments: [],
    source: 'empty',
    excludedOccurrenceIds: [],
    audit: null,
    isCsv: false,
    lastDurationMs: null,
  };
}

export type WorkspaceAction =
  | {
      type: 'SET_INPUT';
      input: string;
      source?: WorkspaceState['source'];
      fileMetadata?: FileMetadata | null;
      isCsv?: boolean;
    }
  | { type: 'SET_MODE'; mode: RedactionMode }
  | { type: 'SET_CATEGORIES'; categories: EntityType[] }
  | { type: 'TOGGLE_CATEGORY'; category: EntityType }
  | { type: 'TOGGLE_OCCURRENCE'; occurrenceId: string }
  | { type: 'PROCESSING_START' }
  | { type: 'PROCESSING_SUCCESS'; payload: ProcessingPayload }
  | { type: 'PROCESSING_ERROR'; error: string }
  | { type: 'CLEAR_SESSION' };

export interface ProcessingPayload {
  sanitizedOutput: string;
  sanitizedCsv: string | null;
  occurrences: DetectionOccurrence[];
  countsByType: Record<EntityType, number>;
  uniqueCountsByType: Record<EntityType, number>;
  redactedCountsByType: Record<EntityType, number>;
  diffSegments: DiffSegment[];
  audit: AuditSummary | null;
  durationMs: number;
}

export function workspaceReducer(state: WorkspaceState, action: WorkspaceAction): WorkspaceState {
  switch (action.type) {
    case 'SET_INPUT':
      return {
        ...state,
        input: action.input,
        source: action.source ?? state.source,
        fileMetadata: action.fileMetadata !== undefined ? action.fileMetadata : state.fileMetadata,
        isCsv: action.isCsv ?? state.isCsv,
        error: null,
      };
    case 'SET_MODE':
      return { ...state, redactionMode: action.mode };
    case 'SET_CATEGORIES':
      return { ...state, selectedCategories: action.categories };
    case 'TOGGLE_CATEGORY': {
      const has = state.selectedCategories.includes(action.category);
      const selectedCategories = has
        ? state.selectedCategories.filter((c) => c !== action.category)
        : [...state.selectedCategories, action.category];
      return { ...state, selectedCategories };
    }
    case 'TOGGLE_OCCURRENCE': {
      const has = state.excludedOccurrenceIds.includes(action.occurrenceId);
      const excludedOccurrenceIds = has
        ? state.excludedOccurrenceIds.filter((id) => id !== action.occurrenceId)
        : [...state.excludedOccurrenceIds, action.occurrenceId];
      return { ...state, excludedOccurrenceIds };
    }
    case 'PROCESSING_START':
      return { ...state, processingState: 'processing', error: null };
    case 'PROCESSING_SUCCESS':
      return {
        ...state,
        processingState: 'success',
        sanitizedOutput: action.payload.sanitizedOutput,
        sanitizedCsv: action.payload.sanitizedCsv,
        occurrences: action.payload.occurrences,
        countsByType: action.payload.countsByType,
        uniqueCountsByType: action.payload.uniqueCountsByType,
        redactedCountsByType: action.payload.redactedCountsByType,
        diffSegments: action.payload.diffSegments,
        audit: action.payload.audit,
        lastDurationMs: action.payload.durationMs,
        error: null,
      };
    case 'PROCESSING_ERROR':
      return { ...state, processingState: 'error', error: action.error };
    case 'CLEAR_SESSION':
      return initialState();
    default:
      return state;
  }
}
