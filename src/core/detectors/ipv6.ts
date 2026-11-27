import type { DetectionOccurrence } from '../../contracts/index.js';
import { occurrenceId } from './email.js';
import { isValidIpv6, normalizeIpv6 } from '../normalization/index.js';

export const IPV6_RULE_ID = 'ipv6.rfc4291';

// Candidate run containing at least one colon, made of hex digits, colons, dots.
const IPV6_CANDIDATE = /[0-9A-Fa-f:.]*:[0-9A-Fa-f:.]+/g;

export function detectIpv6(text: string): DetectionOccurrence[] {
  const out: DetectionOccurrence[] = [];

  // Quick DoS prevention: skip if text is extremely long with no colons
  if (text.length > 10000 && !text.includes(':')) {
    return out;
  }

  for (const match of text.matchAll(IPV6_CANDIDATE)) {
    let value = match[0];
    let start = match.index;
    // Trim trailing punctuation that the character class may have swept up.
    while (value.length > 0 && /[.:]$/.test(value) && !value.endsWith('::')) {
      // keep trailing '::' but drop a dangling single ':' or '.'
      if (value.endsWith('::')) {
        break;
      }
      value = value.slice(0, -1);
    }
    // Trim leading dots.
    while (value.startsWith('.')) {
      value = value.slice(1);
      start += 1;
    }
    const end = start + value.length;
    if (value.length === 0) {
      continue;
    }
    // Boundary checks against longer tokens.
    const before = (start > 0 ? text[start - 1] : '') ?? '';
    const after = (end < text.length ? text[end] : '') ?? '';
    if (/[A-Za-z0-9_:.]/.test(before) || /[A-Za-z0-9_:]/.test(after)) {
      continue;
    }
    if (!isValidIpv6(value)) {
      continue;
    }
    out.push({
      id: occurrenceId('ipv6', start, end),
      type: 'ipv6',
      start,
      end,
      value,
      normalized: normalizeIpv6(value),
      validationStatus: 'valid',
      confidence: 'high',
      ruleId: IPV6_RULE_ID,
    });
  }
  return out;
}
