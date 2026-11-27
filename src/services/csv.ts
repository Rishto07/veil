import Papa from 'papaparse';

/** Result of parsing CSV source. */
export interface ParsedCsv {
  /** Rows as string cells. Numeric-looking strings are NOT converted. */
  rows: string[][];
  /** Papa Parse error messages (irregular input, unterminated quotes, etc.). */
  errors: string[];
  /** Whether a UTF-8 BOM was stripped. */
  hadBom: boolean;
  /** Detected record delimiter. */
  delimiter: string;
  /** Whether header row was detected (informational). */
  hasHeader: boolean;
}

const FORMULA_TRIGGERS = new Set(['=', '+', '-', '@', '\t', '\r', '\n']);

/** Strip a UTF-8 BOM. */
export function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/**
 * Parse CSV robustly using Papa Parse. No dynamic typing: numeric-looking
 * strings stay strings. Empty cells stay empty. Irregular rows are preserved.
 */
export function parseCsv(source: string): ParsedCsv {
  // Normalize line endings (CRLF/CR/LF) so mixed files parse consistently.
  // Note: line-ending normalization inside quoted multiline cells also applies;
  // sanitized CSV output is re-serialized, not byte-for-byte preserved.
  const input = stripBom(source).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const result = Papa.parse<string[]>(input, {
    dynamicTyping: false,
    skipEmptyLines: false,
    // auto-detect delimiter; don't mutate headers
    transformHeader: (h: string) => h,
  });
  const rows = (result.data ?? []).map((row) => row.map((cell) => cell ?? ''));
  // Papa Parse can append a trailing empty row for a trailing newline; drop a
  // single trailing [''] artifact but preserve intentional empty rows.
  if (rows.length > 1) {
    const last = rows[rows.length - 1];
    if (last && last.length === 1 && last[0] === '' && /\r?\n$/.test(input)) {
      rows.pop();
    }
  }
  return {
    rows,
    errors: (result.errors ?? []).map(
      (e) => `${e.type}: ${e.message}${e.row !== undefined ? ` (row ${e.row})` : ''}`,
    ),
    hadBom: source.charCodeAt(0) === 0xfeff,
    delimiter: result.meta.delimiter || ',',
    hasHeader: result.meta.fields !== undefined,
  };
}

/**
 * Spreadsheet formula-injection safe-export policy.
 *
 * A cell is "unsafe" if its first character is a formula trigger
 * (`= + - @`, tab, CR, LF) or it begins with whitespace followed by a trigger.
 * Unsafe cells are prefixed with a single apostrophe `'` so spreadsheet
 * applications treat them as literal text. Pure numeric strings are exempt.
 * Returns the transformed cell and whether a transformation was applied.
 */
export function safeExportCell(cell: string): { value: string; transformed: boolean } {
  const value = cell;
  if (value === '') {
    return { value, transformed: false };
  }
  // Pure numeric strings (incl. leading minus, decimals, exponent) are safe.
  if (/^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(value)) {
    return { value, transformed: false };
  }
  const first = value[0] ?? '';
  const leadingSpaceThenTrigger = /^\s*[=+\-@]/.test(value);
  if (FORMULA_TRIGGERS.has(first) || leadingSpaceThenTrigger) {
    return { value: `'${value}`, transformed: true };
  }
  return { value, transformed: false };
}

/** Serialize one CSV cell with quoting. */
function serializeCell(cell: string): string {
  const needsQuote = /[",\n\r]/.test(cell) || /^\s|\s$/.test(cell);
  if (!needsQuote) {
    return cell;
  }
  return `"${cell.replace(/"/g, '""')}"`;
}

/** Serialize rows to CSV with `\n` line endings. */
export function serializeCsv(rows: string[][]): string {
  return rows.map((row) => row.map(serializeCell).join(',')).join('\n');
}

export interface SanitizedCsvResult {
  /** Safe-exported CSV text. */
  csv: string;
  /** Row count. */
  rowCount: number;
  /** Max column count. */
  columnCount: number;
  /** Number of cells altered by safe-export (formula injection protection), NOT PII. */
  exportSafetyTransforms: number;
  /** Papa Parse errors from re-parsing sanitized source. */
  errors: string[];
}

/**
 * Build sanitized, safe-exported CSV from already-PII-sanitized CSV source.
 * Re-parses sanitized source to normalize structure; applies formula-injection
 * protection; re-serializes. NOT byte-for-byte preserving.
 */
export function buildSanitizedCsv(sanitizedSource: string): SanitizedCsvResult {
  const parsed = parseCsv(sanitizedSource);
  let exportSafetyTransforms = 0;
  const rows = parsed.rows.map((row) =>
    row.map((cell) => {
      const { value, transformed } = safeExportCell(cell);
      if (transformed) {
        exportSafetyTransforms += 1;
      }
      return value;
    }),
  );
  const columnCount = rows.reduce((max, r) => Math.max(max, r.length), 0);
  return {
    csv: serializeCsv(rows),
    rowCount: rows.length,
    columnCount,
    exportSafetyTransforms,
    errors: parsed.errors,
  };
}
