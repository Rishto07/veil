/** Normalize an email address for identity grouping. */
export function normalizeEmail(value: string): string {
  // Lowercase + trim only. `a+tag@x` is a distinct mailbox from `a@x`.
  return value.trim().toLowerCase();
}
