import type { DetectionOccurrence, EntityType } from '../../contracts/index.js';

/**
 * Category-specific partial masking. Only documented, non-sensitive context
 * is retained. See docs/ENGINE_API.md "Partial mask policy".
 */

function maskDigitsKeepLast4(value: string): string {
  const digits = value.replace(/[^0-9]/g, '');
  if (digits.length <= 4) {
    return '****';
  }
  const last4 = digits.slice(-4);
  return `${'*'.repeat(Math.min(8, digits.length - 4))}${last4}`;
}

function partialEmail(value: string): string {
  const at = value.lastIndexOf('@');
  if (at <= 0) {
    return '***';
  }
  const local = value.slice(0, at);
  const domain = value.slice(at); // includes '@'
  const first = local[0] ?? '';
  return `${first}***${domain}`;
}

function partialIpv4(value: string): string {
  const parts = value.split('.');
  if (parts.length !== 4) {
    return '***.***.***.***';
  }
  return `${parts[0]}.***.***.***`;
}

function partialIpv6(value: string): string {
  const firstColon = value.indexOf(':');
  const head = firstColon >= 0 ? value.slice(0, firstColon) : value.slice(0, 4);
  return `${head}:****:****:****:****:****:****:****`;
}

function partialPan(value: string): string {
  const v = value.toUpperCase();
  if (v.length < 4) {
    return '****';
  }
  return `***${v.slice(-4)}`;
}

function partialPhone(value: string): string {
  const digits = value.replace(/[^0-9]/g, '');
  const last4 = digits.slice(-4);
  return `${'*'.repeat(6)}${last4}`;
}

const MASK_BY_TYPE: Record<EntityType, (value: string) => string> = {
  email: partialEmail,
  phone: partialPhone,
  ipv4: partialIpv4,
  ipv6: partialIpv6,
  pan: partialPan,
  aadhaar: maskDigitsKeepLast4,
  credit_card: maskDigitsKeepLast4,
};

/** Produce a category-specific partial mask for an occurrence. */
export function partialMask(occurrence: DetectionOccurrence): string {
  const fn = MASK_BY_TYPE[occurrence.type];
  return fn(occurrence.value);
}
