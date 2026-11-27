import type { AuditSummary } from '../contracts/index.js';

/**
 * Build a privacy-safe JSON audit. Contains counts + rule ids only.
 * No raw values, no normalized identifiers, no original input, no sanitized
 * output, no pseudonym mappings.
 */
export function buildAuditJson(audit: AuditSummary | null): string {
  const safe = audit ?? null;
  return JSON.stringify(
    {
      product: 'VEIL',
      schemaVersion: 1,
      audit: safe,
      note: 'Privacy-safe audit: counts and rule identifiers only. No raw values, normalized identifiers, original input, or pseudonym mappings.',
    },
    null,
    2,
  );
}
