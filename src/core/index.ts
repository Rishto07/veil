/**
 * VEIL core engine — public API.
 *
 * Pure, client-side, no I/O, no network. See docs/ENGINE_API.md.
 */
import { sessionPseudonyms } from './redaction/redact.js';

export { detect, type DetectOptions } from './detect.js';
export { redact, sessionPseudonyms, FULL_MASK, type RedactContext } from './redaction/redact.js';
export { PseudonymRegistry } from './redaction/pseudonyms.js';
export { partialMask } from './redaction/partialMask.js';
export { luhnValid } from './validators/luhn.js';
export { verhoeffValid } from './validators/verhoeff.js';
export { maskCsvBoundaries } from './csvMask.js';
export * from './normalization/index.js';

/** Public engine function: reset session state, clearing pseudonym mappings. */
export function resetSession(): void {
  sessionPseudonyms.clear();
}
