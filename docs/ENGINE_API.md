# ENGINE API

`src/core/` is a pure, dependency-light, no-I/O, no-network engine. ZEUS-owned; contracts from `src/contracts/`.

## Public functions

```ts
detect(text: string, options?: DetectOptions): DetectionResult
redact(text: string, options: RedactionOptions, context?: RedactContext): RedactionResult
resetSession(): void
```

- **`detect`** — find all PII. `DetectOptions.documentKind: 'text'|'csv'`; `enabledCategories`.
  Returns `DetectionResult` (occurrences + counts + unique + scannedLength + local `durationMs`).
- **`redact`** — detect + apply. `RedactionOptions { mode, selectedCategories, excludedOccurrenceIds?, sessionId? }`.
  `RedactContext { documentKind, registry? }`. Returns `RedactionResult`. Pure w.r.t. `text`.
  Pseudonym registry in-memory; **fresh per call by default** (deterministic); pass `registry`
  (`PseudonymRegistry` / `sessionPseudonyms`) for session persistence.
- **`resetSession`** — clears session pseudonym mappings. (App-level clear-session also resets worker + URLs.)

## DetectionOccurrence

```ts
{
  (id, type, start, end, value, normalized, validationStatus, confidence, ruleId);
}
```

- `type: EntityType` = `email|phone|ipv4|ipv6|pan|aadhaar|credit_card`.
- **Offsets: JavaScript UTF-16 code units; inclusive `start`, exclusive `end`; `source.slice(start,end)===value`.**
- `id = occ_<type>_<start>_<end>` (stable).
- `validationStatus: valid|invalid|unverified`. `confidence: high|medium|low`. `ruleId`.

### Rules

- `email.rfc5322-basic`
- `phone.libphonenumber` (`libphonenumber-js`, independently maintained and locally bundled; `isValid`; E.164; defaultCountry IN)
- `ipv4.dotted-quad`; `ipv6.rfc4291`
- `pan.indian.format`
- `aadhaar.format` / `aadhaar.verhoeff` (12-digit, first 2-9, `4-4-4`, Verhoeff)
- `credit_card.luhn` (13-19, space/dash, **Luhn required**)

### Normalization (identity)

email→lowercase+trim (not +tag strip); phone→**E.164**; ipv4→canonical; ipv6→**RFC 5952**;
pan→uppercase; aadhaar→digits; card→digits. Repeated normalized→same pseudonym.

### CSV

`documentKind:'csv'` → same-length `\x00` boundary masking; **no cross-cell matching**; offsets
in original source preserved. (Re-serialization for output in `src/services/csv.ts`.)

## RedactionMode

`full_mask` | `partial_mask` | `pseudonymize`.

### Full Mask

`[REDACTED]`.

### Partial Mask policy (documented retained context)

- **email**: first local char + `***` + `@domain` → `a***@example.com`
- **phone**: `******` + last 4 digits of printed number
- **ipv4**: first octet + `.***.***.***`
- **ipv6**: first hextet + `:****:...`
- **pan**: `***` + last 4
- **aadhaar**: `********` + last 4
- **credit_card**: `*`×(n-4) + last 4 (separators not preserved)

### Consistent Pseudonymization

Per-type `PREFIX_N` (`EMAIL_1`,`PHONE_2`,`IPV4_1`,`IPV6_1`,`PAN_1`,`AADHAAR_1`,`CARD_1`);
key=`type::normalized`; ordered by first occurrence (start,end); in-memory; reset.

## Diff

`diffSegments: DiffSegment[]`. `kind: unchanged|removed|added`. `unchanged`: source+output
ranges; `removed`: source range (original); `added`: output range (replacement).
`replacements: Replacement[]` (occurrenceId, type, sourceStart/End, originalValue,
replacement, outputStart/End, pseudonym?, redacted). Reconstruct output from `unchanged`+`added`.

## AuditSummary (privacy-safe)

mode, selectedCategories, totals, redacted/excluded, countsByType, redactedCountsByType,
uniqueCountsByType, redactedUniqueCountsByType, ruleIds, documentKind, csvRowCount/ColumnCount,
exportSafetyTransforms, PII vs safety separated. **No raw, no normalized, no input/output,
no pseudonyms.**

## CSV serialization (`src/services/csv.ts`)

Papa Parse in; safe-export out; formula-injection; `exportSafetyTransforms`; not byte-for-byte.
