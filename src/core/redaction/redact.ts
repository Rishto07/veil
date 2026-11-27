import type {
  AuditSummary,
  DetectionOccurrence,
  DiffSegment,
  EntityType,
  RedactionMode,
  RedactionOptions,
  RedactionResult,
  Replacement,
} from '../../contracts/index.js';
import { ENTITY_TYPES } from '../../contracts/index.js';
import { detect, type DetectOptions } from '../detect.js';
import { partialMask } from './partialMask.js';
import { PseudonymRegistry } from './pseudonyms.js';

export const FULL_MASK = '[REDACTED]';

/** Session-scoped pseudonym registry used when no registry is passed. */
export const sessionPseudonyms = new PseudonymRegistry();

function emptyCounts(): Record<EntityType, number> {
  const c = {} as Record<EntityType, number>;
  for (const t of ENTITY_TYPES) {
    c[t] = 0;
  }
  return c;
}

function buildReplacementText(
  occurrence: DetectionOccurrence,
  mode: RedactionMode,
  registry: PseudonymRegistry,
): { text: string; pseudonym?: string } {
  switch (mode) {
    case 'full_mask':
      return { text: FULL_MASK };
    case 'partial_mask':
      return { text: partialMask(occurrence) };
    case 'pseudonymize': {
      const pseudonym = registry.assign(occurrence.type, occurrence.normalized);
      return { text: pseudonym, pseudonym };
    }
  }
}

export interface RedactContext extends DetectOptions {
  /** Pseudonym registry; defaults to the session registry. */
  registry?: PseudonymRegistry;
}

/**
 * Public engine function: detect PII in `text` and apply redaction.
 * Pure w.r.t. `text`; the only mutation is the passed/cached pseudonym registry
 * (in-memory only). Original input is never modified. No I/O, no network.
 */
export function redact(
  text: string,
  options: RedactionOptions,
  context: RedactContext = {},
): RedactionResult {
  const kind = context.documentKind ?? 'text';
  // Detect ALL categories for accurate counts; redaction filters separately.
  const detection = detect(text, { documentKind: kind });
  const occurrences = detection.occurrences;
  const countsByType = detection.countsByType;
  const uniqueCountsByType = detection.uniqueCountsByType;

  const selected = new Set(options.selectedCategories);
  const excluded = new Set(options.excludedOccurrenceIds ?? []);
  // Default to a fresh per-call registry: deterministic + consistent output.
  // Pass `registry: sessionPseudonyms` for session-persistent mappings.
  const registry = context.registry ?? new PseudonymRegistry();

  const redactedFlags = new Map<string, boolean>();
  for (const o of occurrences) {
    const redacted = selected.has(o.type) && !excluded.has(o.id);
    redactedFlags.set(o.id, redacted);
  }

  // Deterministic source order for pseudonym assignment.
  const ordered = [...occurrences].sort((a, b) => a.start - b.start || a.end - b.end);

  const replacements: Replacement[] = [];
  const diffSegments: DiffSegment[] = [];
  const redactedCountsByType = emptyCounts();
  const redactedUnique = new Map<EntityType, Set<string>>();
  for (const t of ENTITY_TYPES) {
    redactedUnique.set(t, new Set<string>());
  }

  let cursor = 0;
  let outputOffset = 0;
  let sanitized = '';
  let redactedCount = 0;

  for (const o of ordered) {
    const isRedacted = redactedFlags.get(o.id) ?? false;
    if (!isRedacted) {
      continue; // left intact; appears in `unchanged` segments
    }

    if (o.start > cursor) {
      const unchangedText = text.slice(cursor, o.start);
      diffSegments.push({
        kind: 'unchanged',
        text: unchangedText,
        sourceStart: cursor,
        sourceEnd: o.start,
        outputStart: outputOffset,
        outputEnd: outputOffset + unchangedText.length,
      });
      sanitized += unchangedText;
      outputOffset += unchangedText.length;
    }

    const { text: replacementText, pseudonym } = buildReplacementText(o, options.mode, registry);
    const sourceStart = o.start;
    const sourceEnd = o.end;
    const outputStart = outputOffset;
    const outputEnd = outputOffset + replacementText.length;

    replacements.push({
      occurrenceId: o.id,
      type: o.type,
      sourceStart,
      sourceEnd,
      originalValue: o.value,
      replacement: replacementText,
      outputStart,
      outputEnd,
      pseudonym,
      redacted: true,
    });

    diffSegments.push({ kind: 'removed', text: o.value, sourceStart, sourceEnd });
    diffSegments.push({ kind: 'added', text: replacementText, outputStart, outputEnd });

    sanitized += replacementText;
    outputOffset = outputEnd;
    cursor = sourceEnd;
    redactedCount += 1;
    redactedCountsByType[o.type] += 1;
    redactedUnique.get(o.type)?.add(o.normalized);
  }

  if (cursor < text.length) {
    const unchangedText = text.slice(cursor);
    diffSegments.push({
      kind: 'unchanged',
      text: unchangedText,
      sourceStart: cursor,
      sourceEnd: text.length,
      outputStart: outputOffset,
      outputEnd: outputOffset + unchangedText.length,
    });
    sanitized += unchangedText;
  }

  const excludedCount = occurrences.length - redactedCount;

  const redactedUniqueCountsByType = emptyCounts();
  for (const t of ENTITY_TYPES) {
    redactedUniqueCountsByType[t] = redactedUnique.get(t)?.size ?? 0;
  }

  const ruleIds = [...new Set(occurrences.map((o) => o.ruleId))].sort();

  const audit: AuditSummary = {
    mode: options.mode,
    selectedCategories: [...options.selectedCategories],
    totalOccurrences: occurrences.length,
    redactedCount,
    excludedCount,
    countsByType,
    redactedCountsByType,
    uniqueCountsByType,
    redactedUniqueCountsByType,
    ruleIds,
    documentKind: kind,
    exportSafetyTransforms: 0,
  };

  return {
    source: text,
    sanitizedText: sanitized,
    replacements,
    diffSegments,
    occurrences,
    redactedCount,
    excludedCount,
    redactedCountsByType,
    audit,
  };
}

