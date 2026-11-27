/**
 * IPv6 parsing + canonicalization (RFC 4291 syntax, RFC 5952 output).
 */

function parseIpv4Tail(s: string): [number, number] | null {
  const parts = s.split('.');
  if (parts.length !== 4) {
    return null;
  }
  const nums: number[] = [];
  for (const p of parts) {
    if (!/^[0-9]{1,3}$/.test(p)) {
      return null;
    }
    const n = Number.parseInt(p, 10);
    if (n > 255) {
      return null;
    }
    if (p.length > 1 && p.startsWith('0')) {
      return null;
    }
    nums.push(n);
  }
  const [a, b, c, d] = nums;
  if (a === undefined || b === undefined || c === undefined || d === undefined) {
    return null;
  }
  return [(a << 8) | b, (c << 8) | d];
}

function parseGroups(str: string): number[] | null {
  if (str === '') {
    return [];
  }
  const groups = str.split(':');
  const out: number[] = [];
  for (const g of groups) {
    if (g === '') {
      return null;
    }
    if (!/^[0-9A-Fa-f]{1,4}$/.test(g)) {
      return null;
    }
    out.push(Number.parseInt(g, 16));
  }
  return out;
}

/** Parse an IPv6 address into 8 hextets (16-bit numbers), or null if invalid. */
export function parseIpv6(address: string): number[] | null {
  let s = address.trim();
  if (s.length === 0) {
    return null;
  }
  if (s.startsWith('[') && s.endsWith(']')) {
    s = s.slice(1, -1);
  }
  if (s.includes('%')) {
    return null; // zone identifiers unsupported
  }

  // Extract an embedded IPv4 dotted tail (e.g. ::ffff:192.1.1 / 2001:db8::1.1).
  let ipv4: [number, number] | null = null;
  const ipv4Match = /(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/.exec(s);
  if (ipv4Match) {
    ipv4 = parseIpv4Tail(ipv4Match[1] ?? '');
    if (!ipv4) {
      return null;
    }
    s = s.slice(0, s.length - (ipv4Match[1] ?? '').length); // drop the IPv4 tail
    // Remove a single colon that separated hextets from the IPv4 tail,
    // but preserve a `::` compression marker.
    if (s.endsWith(':') && !s.endsWith('::')) {
      s = s.slice(0, -1);
    }
  } else if (s.includes('.')) {
    return null; // a dotted tail that isn't valid IPv4
  }

  const halves = s.split('::');
  if (halves.length > 2) {
    return null;
  }
  const hasDoubleColon = halves.length === 2;

  const left = parseGroups(halves[0] ?? '');
  if (left === null) {
    return null;
  }
  let right: number[] = [];
  if (hasDoubleColon) {
    const parsed = parseGroups(halves[1] ?? '');
    if (parsed === null) {
      return null;
    }
    right = parsed;
  }

  const explicit = left.length + right.length;
  const ipv4Count = ipv4 ? 2 : 0;

  if (!hasDoubleColon) {
    const hextets = [...left, ...right, ...(ipv4 ?? [])];
    return hextets.length === 8 ? hextets : null;
  }

  // "::" must compress at least one group.
  const zeros = 8 - explicit - ipv4Count;
  if (zeros < 1) {
    return null;
  }
  const hextets = [...left, ...new Array<number>(zeros).fill(0), ...right, ...(ipv4 ?? [])];
  return hextets.length === 8 ? hextets : null;
}

/** Canonical RFC 5952 form: lowercase, no leading zeros, longest zero run compressed. */
export function normalizeIpv6(address: string): string {
  const hextets = parseIpv6(address);
  if (!hextets) {
    return address.trim().toLowerCase();
  }
  const hex = hextets.map((h) => h.toString(16));
  let bestStart = -1;
  let bestLen = 0;
  let curStart = -1;
  let curLen = 0;
  for (let i = 0; i < 8; i += 1) {
    if (hextets[i] === 0) {
      if (curStart === -1) {
        curStart = i;
        curLen = 1;
      } else {
        curLen += 1;
      }
      if (curLen > bestLen) {
        bestLen = curLen;
        bestStart = curStart;
      }
    } else {
      curStart = -1;
      curLen = 0;
    }
  }
  if (bestLen < 2) {
    return hex.join(':');
  }
  const before = hex.slice(0, bestStart).join(':');
  const after = hex.slice(bestStart + bestLen).join(':');
  return `${before}::${after}`;
}

/** True if string parses as a valid IPv6 address. */
export function isValidIpv6(address: string): boolean {
  return parseIpv6(address) !== null;
}
