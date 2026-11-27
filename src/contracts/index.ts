/**
 * VEIL shared integration contracts — the source of truth.
 *
 * These types are shared between the detection/redaction core engine,
 * the Web Worker boundary, the application state layer, and the UI.
 * Breaking changes require explicit coordination across owners.
 */

/** Supported PII entity categories. */
export type EntityType =
  | 'email'
  | 'phone'
  | 'ipv4'
  | 'ipv6'
  | 'pan'
  | 'aadhaar'
  | 'credit_card';

/** All supported entity types, in stable display order. */
export const ENTITY_TYPES: readonly EntityType[] = [
  'email',
  'phone',
  'ipv4',
  'ipv6',
  'pan',
  'aadhaar',
  'credit_card',
];

/** Human-readable labels for entity types. */
export const ENTITY_TYPE_LABELS: Record<EntityType, string> = {
  email: 'Email address',
  phone: 'Phone number',
  ipv4: 'IPv4 address',
  ipv6: 'IPv6 address',
  pan: 'Indian PAN',
  aadhaar: 'Aadhaar number',
  credit_card: 'Credit card',
};

/**
 * Whether a detected span passed structural/checksum validation.
 * - `valid`: the span satisfies all checks the rule can verify.
 * - `invalid`: the span matched a candidate pattern but failed validation (not emitted).
 * - `unverified`: format matched but no checksum verification exists for this type.
 */
export type ValidationStatus = 'valid' | 'invalid' | 'unverified';

/** Confidence category attached to each detection. */
export type ConfidenceCategory = 'high' | 'medium' | 'low';

/**
 * A single detected sensitive span.
 *
 * Offsets are JavaScript UTF-16 code-unit offsets into the original source
 * string, with an inclusive `start` and exclusive `end`, such that
 * `source.slice(start, end) === value`.
 */
export interface DetectionOccurrence {
  /** Stable occurrence identifier (deterministic for identical input). */
  id: string;
  /** Entity type. */
  type: EntityType;
  /** Inclusive start offset in UTF-16 code units in the original source. */
  start: number;
  /** Exclusive end offset in UTF-16 code units in the original source. */
  end: number;
  /** Original value exactly as it appears in the source. */
  value: string;
  /** Canonical normalized identity used for pseudonym grouping. Never exported. */
  normalized: string;
  /** Validation status. */
  validationStatus: ValidationStatus;
  /** Confidence category. */
  confidence: ConfidenceCategory;
  /** Identifier of the detection rule that produced this occurrence. */
  ruleId: string;
}

/** Result of running detection over a source string. */
export interface DetectionResult {
  /** Original input text (kept in memory only). */
  source: string;
  /** Occurrences sorted by start offset, then end offset. */
  occurrences: DetectionOccurrence[];
  /** Per-category occurrence counts. */
  countsByType: Record<EntityType, number>;
  /** Per-category counts of distinct normalized identities. */
  uniqueCountsByType: Record<EntityType, number>;
  /** Total occurrences. */
  totalOccurrences: number;
  /** Total distinct normalized identities across all categories. */
  totalUnique: number;
  /** Number of characters scanned (UTF-16 code units). */
  scannedLength: number;
  /** Processing duration in milliseconds, measured locally. */
  durationMs: number;
}

/** Redaction mode. */
export type RedactionMode = 'full_mask' | 'partial_mask' | 'pseudonymize';

/** All redaction modes. */
export const REDACTION_MODES: readonly RedactionMode[] = [
  'full_mask',
  'partial_mask',
  'pseudonymize',
];

/** Options controlling redaction. */
export interface RedactionOptions {
  /** Redaction mode. */
  mode: RedactionMode;
  /** Categories to redact. Occurrences in unselected categories are left intact. */
  selectedCategories: EntityType[];
  /**
   * Optional per-occurrence exclusion. Occurrence ids listed here are NOT
   * redacted even when their category is selected. Requires occurrence-level
   * selection support in the caller.
   */
  excludedOccurrenceIds?: string[];
  /** Session-scoped pseudonym registry key, reserved for callers; core is deterministic per call. */
  sessionId?: string;
}

/** A replacement applied to the source text. */
export interface Replacement {
  /** Occurrence id this replacement satisfies. */
  occurrenceId: string;
  /** Entity type. */
  type: EntityType;
  /** Inclusive start offset in original source. */
  sourceStart: number;
  /** Exclusive end offset in original source. */
  sourceEnd: number;
  /** Original value (in-memory only). */
  originalValue: string;
  /** Replacement text inserted into output. */
  replacement: string;
  /** Inclusive start offset in sanitized output. */
  outputStart: number;
  /** Exclusive end offset in sanitized output. */
  outputEnd: number;
  /** Pseudonym assigned (only when mode is pseudonymize). */
  pseudonym?: string;
  /** Whether this occurrence was redacted. */
  redacted: boolean;
}

/** Result of applying redaction to a source string. */
export interface RedactionResult {
  /** Original input text (in-memory only). */
  source: string;
  /** Sanitized output text. */
  sanitizedText: string;
  /** Replacements applied, sorted by sourceStart. */
  replacements: Replacement[];
  /** Actual source-to-output diff segments. */
  diffSegments: DiffSegment[];
  /** Occurrences considered. */
  occurrences: DetectionOccurrence[];
  /** Number of occurrences redacted. */
  redactedCount: number;
  /** Number of detected occurrences intentionally left intact. */
  excludedCount: number;
  /** Per-category redacted occurrence counts. */
  redactedCountsByType: Record<EntityType, number>;
  /** Deterministic privacy-safe audit summary. */
  audit: AuditSummary;
}

/** Kind of diff segment. */
export type DiffSegmentKind = 'unchanged' | 'removed' | 'added';

/** A contiguous segment of an actual source-to-output diff. */
export interface DiffSegment {
  /** Segment kind. */
  kind: DiffSegmentKind;
  /** Text content (in-memory only). */
  text: string;
  /** Source range in original input (for `unchanged`/`removed`). */
  sourceStart?: number;
  sourceEnd?: number;
  /** Output range in sanitized output (for `unchanged`/`added`). */
  outputStart?: number;
  outputEnd?: number;
}

/**
 * Privacy-safe audit summary. Contains counts and rule identifiers only.
 * Never contains raw values, normalized identifiers, original input,
 * sanitized output, or pseudonym mappings.
 */
export interface AuditSummary {
  /** Redaction mode used. */
  mode: RedactionMode;
  /** Selected categories. */
  selectedCategories: EntityType[];
  /** Total occurrences considered. */
  totalOccurrences: number;
  /** Occurrences redacted. */
  redactedCount: number;
  /** Occurrences intentionally left intact. */
  excludedCount: number;
  /** Per-category occurrence counts. */
  countsByType: Record<EntityType, number>;
  /** Per-category redacted counts. */
  redactedCountsByType: Record<EntityType, number>;
  /** Per-category distinct normalized identity counts. Counts only, no identities. */
  uniqueCountsByType: Record<EntityType, number>;
  /** Per-category count of distinct normalized identities that were redacted. */
  redactedUniqueCountsByType: Record<EntityType, number>;
  /** Detection rule identifiers that fired. */
  ruleIds: string[];
  /** Document kind. */
  documentKind: 'text' | 'csv';
  /** Number of CSV rows in sanitized output (CSV only). */
  csvRowCount?: number;
  /** Number of CSV columns in sanitized output (CSV only). */
  csvColumnCount?: number;
  /**
   * Number of cells altered by export safety transformations (e.g. spreadsheet
   * formula-injection protection) that are NOT PII redactions. CSV export only.
   */
  exportSafetyTransforms: number;
}

/** Lifecycle status of document processing. */
export type ProcessingState = 'idle' | 'processing' | 'success' | 'error';

/** Origin of current document content. */
export type DocumentSource = 'empty' | 'paste' | 'file' | 'sample';

/** File metadata for ingested documents (in-memory only). */
export interface FileMetadata {
  /** File name. Never used in generated output filenames when it may contain PII. */
  name: string;
  /** File size in bytes. */
  size: number;
  /** MIME type as reported by the browser (not trusted). */
  mimeType: string;
  /** Last modified timestamp (ms since epoch). */
  lastModified: number;
  /** Detected document kind. */
  kind: 'text' | 'csv';
}

/** Current document state. */
export interface DocumentState {
  /** Raw input text (in-memory only). */
  input: string;
  /** Sanitized output text. */
  sanitizedOutput: string;
  /** Detected occurrences. */
  occurrences: DetectionOccurrence[];
  /** Per-category occurrence counts. */
  countsByType: Record<EntityType, number>;
  /** Per-category unique normalized identity counts. */
  uniqueCountsByType: Record<EntityType, number>;
  /** Per-category redacted occurrence counts. */
  redactedCountsByType: Record<EntityType, number>;
  /** Selected redaction mode. */
  redactionMode: RedactionMode;
  /** Processing state. */
  processingState: ProcessingState;
  /** Categories selected for redaction. */
  selectedCategories: EntityType[];
  /** File metadata, when a file was ingested. */
  fileMetadata: FileMetadata | null;
  /** Current error message, when processingState is `error`. */
  error: string | null;
  /** Actual diff segments. */
  diffSegments: DiffSegment[];
  /** Where the current content came from. */
  source: DocumentSource;
}

// ---------------------------------------------------------------------------
// Web Worker protocol
// ---------------------------------------------------------------------------

/** CSV options echoed back to the caller for re-serialization. */
export interface WorkerProcessRequest {
  /** Raw source text. */
  source: string;
  /** Redaction mode. */
  mode: RedactionMode;
  /** Categories to redact. */
  selectedCategories: EntityType[];
  /** Excluded occurrence ids. */
  excludedOccurrenceIds?: string[];
  /** Document kind. */
  documentKind: 'text' | 'csv';
  /** Whether to produce sanitized CSV output (CSV kind only). */
  produceSanitizedCsv?: boolean;
  /** Safe-export policy for CSV serialization. */
  csvSafeExport?: boolean;
}

/** Worker request kinds. */
export type WorkerRequestKind = 'process' | 'reset';

/** Message sent to the detection worker. */
export interface WorkerRequest {
  /** Correlating request identifier for stale-response protection. */
  requestId: string;
  /** Request kind. */
  kind: WorkerRequestKind;
  /** Payload for `process`. */
  payload?: WorkerProcessRequest;
}

/** Output for a successful `process`. */
export interface WorkerProcessResult {
  /** Canonical detection result. */
  detection: DetectionResult;
  /** Canonical redaction result. */
  redaction: RedactionResult;
  /** Sanitized CSV serialization, when requested. */
  sanitizedCsv?: string;
  /** Export safety transform count for CSV. */
  exportSafetyTransforms?: number;
  /** Privacy-safe audit. */
  audit: AuditSummary;
  /** Locally measured processing time in ms. */
  durationMs: number;
}

/** Worker response. */
export type WorkerResponse =
  | { requestId: string; kind: 'process'; ok: true; result: WorkerProcessResult }
  | { requestId: string; kind: 'process'; ok: false; error: string }
  | { requestId: string; kind: 'reset'; ok: true }
  | { requestId: string; kind: 'reset'; ok: false; error: string };

// ---------------------------------------------------------------------------
// Application actions
// ---------------------------------------------------------------------------

/** Actions exposed by the application to the UI. */
export interface ApplicationActions {
  /** Replace current input text. */
  setInput(text: string): void;
  /** Set redaction mode. */
  setRedactionMode(mode: RedactionMode): void;
  /** Toggle a single category. */
  toggleCategory(type: EntityType): void;
  /** Set selected categories. */
  setSelectedCategories(categories: EntityType[]): void;
  /** Ingest a File (TXT/CSV). */
  ingestFile(file: File): void;
  /** Load synthetic sample document. */
  loadSample(): void;
  /** Copy sanitized output to clipboard. */
  copySanitized(): Promise<void>;
  /** Download sanitized TXT. */
  downloadSanitizedTxt(): void;
  /** Download sanitized CSV. */
  downloadSanitizedCsv(): void;
  /** Download privacy-safe JSON audit. */
  downloadAudit(): void;
  /** Clear session: reset state, worker, mappings, object URLs. */
  clearSession(): void;
  /** Retry after an error. */
  retry(): void;
  /** Toggle individual occurrence selection. */
  toggleOccurrence(occurrenceId: string): void;
}

/** View model handed to the presentation layer. */
export interface WorkspaceViewModel {
  /** Current raw input. */
  input: string;
  /** Sanitized output. */
  sanitizedOutput: string;
  /** Sanitized CSV serialization, when document kind is CSV. */
  sanitizedCsv: string | null;
  /** Entity occurrences. */
  occurrences: DetectionOccurrence[];
  /** Per-category counts. */
  countsByType: Record<EntityType, number>;
  /** Per-category unique counts. */
  uniqueCountsByType: Record<EntityType, number>;
  /** Per-category redacted counts. */
  redactedCountsByType: Record<EntityType, number>;
  /** Total occurrences. */
  totalOccurrences: number;
  /** Total unique normalized identities. */
  totalUnique: number;
  /** Total redacted occurrences. */
  totalRedacted: number;
  /** Selected redaction mode. */
  redactionMode: RedactionMode;
  /** Processing state. */
  processingState: ProcessingState;
  /** Selected categories. */
  selectedCategories: EntityType[];
  /** Excluded occurrence ids. */
  excludedOccurrenceIds: string[];
  /** File metadata. */
  fileMetadata: FileMetadata | null;
  /** Error state. */
  error: string | null;
  /** Diff segments. */
  diffSegments: DiffSegment[];
  /** Privacy-safe audit summary. */
  audit: AuditSummary | null;
  /** Document source. */
  source: DocumentSource;
  /** Whether current content is CSV. */
  isCsv: boolean;
  /** Locally measured processing duration (ms). */
  lastDurationMs: number | null;
  /** Actions. */
  actions: ApplicationActions;
}
