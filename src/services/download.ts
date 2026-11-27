/** Privacy-safe file downloads via Blob + object URLs. No network. No PII in filenames. */

const activeObjectUrls = new Set<string>();

/** Create an object URL and track it for later revocation. */
export function createTrackedObjectUrl(blob: Blob): string {
  const url = URL.createObjectURL(blob);
  activeObjectUrls.add(url);
  return url;
}

/** Revoke a single object URL. */
export function revokeObjectUrl(url: string): void {
  if (activeObjectUrls.has(url)) {
    URL.revokeObjectURL(url);
    activeObjectUrls.delete(url);
  } else {
    URL.revokeObjectURL(url);
  }
}

/** Revoke all tracked object URLs (called on clear-session). */
export function revokeAllObjectUrls(): void {
  for (const url of activeObjectUrls) {
    URL.revokeObjectURL(url);
  }
  activeObjectUrls.clear();
}

/** Number of currently tracked object URLs (for tests/telemetry-free diagnostics). */
export function activeObjectUrlCount(): number {
  return activeObjectUrls.size;
}

/**
 * Trigger a browser download. Filename must not contain original PII.
 * Revokes the object URL after triggering.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = createTrackedObjectUrl(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoke asynchronously to let the download start.
  setTimeout(() => revokeObjectUrl(url), 0);
}

/** Download text content. */
export function downloadText(content: string, filename: string, mimeType = 'text/plain;charset=utf-8'): void {
  downloadBlob(new Blob([content], { type: mimeType }), filename);
}
