import type { DetectionOccurrence } from '../../contracts/index.js';
import { occurrenceId } from './email.js';
import { isValidIpv4, normalizeIpv4 } from '../normalization/index.js';

export const IPV4_RULE_ID = 'ipv4.dotted-quad';

const IPV4_REGEX = /(?<![0-9.])(?:[0-9]{1,3}\.){3}[0-9]{1,3}(?![0-9.])/g;

export function detectIpv4(text: string): DetectionOccurrence[] {
  const out: DetectionOccurrence[] = [];

  // Quick DoS prevention: skip if text is extremely long with no dots
  if (text.length > 10000 && !text.includes('.')) {
    return out;
  }

  for (const match of text.matchAll(IPV4_REGEX)) {
    const value = match[0];
    const start = match.index;
    const end = start + value.length;
    if (!isValidIpv4(value)) {
      continue;
    }
    out.push({
      id: occurrenceId('ipv4', start, end),
      type: 'ipv4',
      start,
      end,
      value,
      normalized: normalizeIpv4(value),
      validationStatus: 'valid',
      confidence: 'high',
      ruleId: IPV4_RULE_ID,
    });
  }
  return out;
}
