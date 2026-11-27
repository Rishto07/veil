# UI CONTRACT

Presentation layer (`src/components/`, ATHENA-owned) consumes the canonical
`WorkspaceViewModel` + `ApplicationActions` from `src/contracts/index.ts`. No business logic
in components; no raw-as-HTML.

## WorkspaceViewModel

```ts
{
  input; sanitizedOutput; sanitizedCsv: string|null;
  occurrences: DetectionOccurrence[];
  countsByType; uniqueCountsByType; redactedCountsByType;      // Record<EntityType,number>
  totalOccurrences; totalUnique; totalRedacted;
  redactionMode: RedactionMode;                                // full_mask|partial_mask|pseudonymize
  processingState: ProcessingState;                            // idle|processing|success|error
  selectedCategories: EntityType[];
  excludedOccurrenceIds: string[];
  fileMetadata: FileMetadata|null;                             // {name,size,mimeType,lastModified,kind}
  error: string|null;
  diffSegments: DiffSegment[];
  audit: AuditSummary|null;
  source; isCsv; lastDurationMs;
  actions: ApplicationActions;
}
```

Maps the required contract: **current input, sanitized output, entity occurrences, entity
counts, unique counts, selected redaction mode, processing state, selected categories, file
metadata, error state, diff segments, application actions.**

## ApplicationActions

```ts
setInput(text)
setRedactionMode(mode)
toggleCategory(type)
setSelectedCategories(categories)
ingestFile(file: File)
loadSample()
copySanitized(): Promise<void>
downloadSanitizedTxt()
downloadSanitizedCsv()
downloadAudit()
clearSession()
retry()
toggleOccurrence(occurrenceId)
```

## State machine

`ProcessingState`: `idle → processing → success | error`; `retry`; `clearSession → idle`.
Original `input` never modified; mode switching never modifies original. `processedState`
announcements polite/not-excessive.

## Accessibility

Semantic HTML; labels; keyboard; focus; `role=status`/`role=alert`; `aria-live=polite`;
responsive; reduced-motion; no raw HTML. axe-clean.

## Views

`Workspace`, `InputPanel`, `ModeSelector`, `CategorySelector`, `ProcessingStatus`, `StatsPanel`,
`DiffView`, `OutputPanel`, `OccurrenceList`.
