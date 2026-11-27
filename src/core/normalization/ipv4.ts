/** Canonicalize a dotted-quad IPv4 address (strip leading zeros per octet). */
export function normalizeIpv4(value: string): string {
  const parts = value.split('.');
  if (parts.length !== 4) {
    return value.trim();
  }
  const octets = parts.map((p) => String(Number.parseInt(p, 10)));
  return octets.join('.');
}

/** Validate IPv4 octets 0-255, no leading zeros rule applied loosely. */
export function isValidIpv4(value: string): boolean {
  const parts = value.split('.');
  if (parts.length !== 4) {
    return false;
  }
  for (const part of parts) {
    if (!/^[0-9]{1,3}$/.test(part)) {
      return false;
    }
    const n = Number.parseInt(part, 10);
    if (n < 0 || n > 255) {
      return false;
    }
    // Reject leading zeros like 01.2.3.4 (ambiguous octal forms).
    if (part.length > 1 && part.startsWith('0')) {
      return false;
    }
  }
  return true;
}
