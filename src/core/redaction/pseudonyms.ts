import type { EntityType } from '../../contracts/index.js';

const PSEUDONYM_PREFIX: Record<EntityType, string> = {
  email: 'EMAIL',
  phone: 'PHONE',
  ipv4: 'IPV4',
  ipv6: 'IPV6',
  pan: 'PAN',
  aadhaar: 'AADHAAR',
  credit_card: 'CARD',
};

/**
 * Session-scoped registry mapping normalized identities to stable placeholders.
 * Lives only in memory. Cleared on session reset. Never exported.
 */
export class PseudonymRegistry {
  private readonly map = new Map<string, string>();
  private readonly counters = new Map<EntityType, number>();

  /** Get (or assign) a stable pseudonym for a normalized identity. */
  assign(type: EntityType, normalized: string): string {
    const key = `${type}::${normalized}`;
    const existing = this.map.get(key);
    if (existing !== undefined) {
      return existing;
    }
    const next = (this.counters.get(type) ?? 0) + 1;
    this.counters.set(type, next);
    const pseudonym = `${PSEUDONYM_PREFIX[type]}_${next}`;
    this.map.set(key, pseudonym);
    return pseudonym;
  }

  /** Clear all mappings. */
  clear(): void {
    this.map.clear();
    this.counters.clear();
  }

  /** Number of distinct identities currently mapped. */
  get size(): number {
    return this.map.size;
  }
}
