import type { DetectionOccurrence, DetectionResult, EntityType } from '../contracts/index.js';
import { ENTITY_TYPES } from '../contracts/index.js';
import { detectEmail } from './detectors/email.js';
import { detectPhone } from './detectors/phone.js';
import { detectIpv4 } from './detectors/ipv4.js';
import { detectIpv6 } from './detectors/ipv6.js';
import { detectPan } from './detectors/pan.js';
import { detectAadhaar } from './detectors/aadhaar.js';
import { detectCreditCard } from './detectors/creditCard.js';
import { maskCsvBoundaries } from './csvMask.js';

export interface DetectOptions {
  /** When 'csv', mask cell boundaries so PII can't match across cells. Offsets preserved. */
  documentKind?: 'text' | 'csv';
  /** Restrict detection to these categories. Defaults to all. */
  enabledCategories?: EntityType[];
}

/** Replace spans with NUL (1:1 length) so other detectors can't match inside them. */
function maskSpans(text: string, spans: DetectionOccurrence[]): string {
  if (spans.length === 0) return text;
  const arr = text.split('');
  for (const s of spans) {
    for (let i = s.start; i < s.end && i < arr.length; i += 1) {
      arr[i] = '\x00';
    }
  }
  return arr.join('');
}

// Overlap arbitration priority: more specific / stronger-validated types win.
const TYPE_PRIORITY: Record<EntityType, number> = {
  credit_card: 7,
  aadhaar: 6,
  pan: 5,
  ipv6: 4,
  ipv4: 3,
  phone: 2,
  email: 1,
};

function emptyCounts(): Record<EntityType, number> {
  const c = {} as Record<EntityType, number>;
  for (const t of ENTITY_TYPES) {
    c[t] = 0;
  }
  return c;
}

/** Remove overlapping occurrences; prefer longer spans, then type priority, then earlier start. */
function arbitrate(candidates: DetectionOccurrence[]): DetectionOccurrence[] {
  const sorted = [...candidates].sort((a, b) => {
    const aLen = a.end - a.start;
    const bLen = b.end - b.start;
    if (a.start !== b.start) {
      return a.start - b.start;
    }
    if (aLen !== bLen) {
      return bLen - aLen; // longer first
    }
    return TYPE_PRIORITY[b.type] - TYPE_PRIORITY[a.type];
  });

  const accepted: DetectionOccurrence[] = [];
  for (const cand of sorted) {
    const overlaps = accepted.some((a) => cand.start < a.end && a.start < cand.end);
    if (!overlaps) {
      accepted.push(cand);
    }
  }
  accepted.sort((a, b) => a.start - b.start || a.end - b.end);
  return accepted;
}

function nowMs(): number {
  // Local, non-network timing. performance.now in browsers; Date.now in Node.
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

/**
 * Public engine function: detect all supported PII occurrences in `text`.
 * Pure; no I/O; no network. Offsets are UTF-16 code units, inclusive-start,
 * exclusive-end, in the original `text`.
 */
export function detect(text: string, options: DetectOptions = {}): DetectionResult {
  const started = nowMs();
  const kind = options.documentKind ?? 'text';
  // For CSV, scan a boundary-masked copy; offsets map 1:1 to original text.
  const scanText = kind === 'csv' ? maskCsvBoundaries(text) : text;

  const enabled = options.enabledCategories;
  const isEnabled = (t: EntityType): boolean => !enabled || enabled.includes(t);

  const candidates: DetectionOccurrence[] = [];
  // Stage 1: unambiguous strong types.
  const stage1: DetectionOccurrence[] = [];
  if (isEnabled('email')) stage1.push(...detectEmail(scanText));
  if (isEnabled('ipv4')) stage1.push(...detectIpv4(scanText));
  if (isEnabled('ipv6')) stage1.push(...detectIpv6(scanText));
  if (isEnabled('pan')) stage1.push(...detectPan(scanText));
  candidates.push(...stage1);

  // Stage 2: numeric-structured types on text with stage1 spans masked.
  const scanA = maskSpans(scanText, stage1);
  const stage2: DetectionOccurrence[] = [];
  if (isEnabled('aadhaar')) stage2.push(...detectAadhaar(scanA));
  if (isEnabled('credit_card')) stage2.push(...detectCreditCard(scanA));
  candidates.push(...stage2);

  // Stage 3: phone on text with all strong spans masked.
  if (isEnabled('phone')) {
    const scanB = maskSpans(scanA, stage2);
    candidates.push(...detectPhone(scanB));
  }

  // Re-slice `value` from the ORIGINAL text to guarantee slice(start,end)===value.
  const occurrences = arbitrate(candidates).map((o) => ({
    ...o,
    value: text.slice(o.start, o.end),
  }));

  const countsByType = emptyCounts();
  const uniqueSets = new Map<EntityType, Set<string>>();
  for (const t of ENTITY_TYPES) {
    uniqueSets.set(t, new Set<string>());
  }
  const allUnique = new Set<string>();
  for (const o of occurrences) {
    countsByType[o.type] += 1;
    uniqueSets.get(o.type)?.add(o.normalized);
    allUnique.add(`${o.type}::${o.normalized}`);
  }
  const uniqueCountsByType = emptyCounts();
  for (const t of ENTITY_TYPES) {
    uniqueCountsByType[t] = uniqueSets.get(t)?.size ?? 0;
  }

  return {
    source: text,
    occurrences,
    countsByType,
    uniqueCountsByType,
    totalOccurrences: occurrences.length,
    totalUnique: allUnique.size,
    scannedLength: text.length,
    durationMs: nowMs() - started,
  };
}
