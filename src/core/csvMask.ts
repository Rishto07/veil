/**
 * CSV-aware boundary masking.
 *
 * Produces a copy of `source` with identical length (UTF-16 code units) in
 * which CSV structural characters — cell separators (`,`), field quotes (`"`,
 * including escaped `""`), and record separators (`\n`, `\r`, `\r\n`) — are
 * replaced with `\x00`. This lets detectors scan for PII without ever matching
 * across cell boundaries, while preserving exact source offsets.
 *
 * A lightweight state machine tracks whether we're inside a quoted field;
 * inside a quoted field, commas and newlines are content, not boundaries.
 */
export function maskCsvBoundaries(source: string): string {
  if (source.length === 0) {
    return source;
  }
  const NUL = '\x00';
  const out = source.split('');
  let inQuotes = false;
  let fieldStart = true; // at start of a field (allows leading-quote detection)

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (ch === undefined) {
      continue;
    }

    if (inQuotes) {
      if (ch === '"') {
        // Escaped quote `""` inside a quoted field.
        if (source[i + 1] === '"') {
          out[i] = NUL;
          out[i + 1] = NUL;
          i += 1;
        } else {
          // Closing quote.
          out[i] = NUL;
          inQuotes = false;
        }
      }
      // Commas/newlines inside quotes are content; leave them? 
      // They are not boundaries, but PII can't span them; we DO mask
      // record separators inside quotes so PII can't span lines.
      if (out[i] === ch && (ch === '\n' || ch === '\r')) {
        out[i] = NUL;
      }
      continue;
    }

    // Not in quotes.
    if (ch === '"' && fieldStart) {
      out[i] = NUL;
      inQuotes = true;
      fieldStart = false;
      continue;
    }
    if (ch === ',') {
      out[i] = NUL;
      fieldStart = true;
      continue;
    }
    if (ch === '\n' || ch === '\r') {
      out[i] = NUL;
      fieldStart = true;
      continue;
    }
    if (ch !== ' ') {
      // a non-space, non-boundary char inside an unquoted field
      fieldStart = false;
    }
  }

  return out.join('');
}
