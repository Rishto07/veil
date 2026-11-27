import { stripBom } from './csv.js';

/** Configurable maximum input size in bytes. */
export const MAX_INPUT_BYTES = 5 * 1024 * 1024; // 5 MiB

/** Supported file extensions. */
export const SUPPORTED_EXTENSIONS = ['.txt', '.csv'] as const;

export type DocumentKind = 'text' | 'csv';

export interface IngestedDocument {
  /** Raw text, UTF-8, BOM stripped. */
  text: string;
  /** Detected kind. */
  kind: DocumentKind;
  /** Safe metadata (in-memory only). */
  fileName: string;
  size: number;
  mimeType: string;
  lastModified: number;
}

export class IngestionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IngestionError';
  }
}

function extensionOf(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx).toLowerCase() : '';
}

/** Determine document kind from extension (not trusting MIME). */
export function kindFromFileName(name: string): DocumentKind {
  return extensionOf(name) === '.csv' ? 'csv' : 'text';
}

/**
 * Validate + read a File as UTF-8 text. Never uploads anywhere.
 * @throws IngestionError on unsupported extension, oversized, or read failure.
 */
export async function ingestFile(file: File, maxBytes: number = MAX_INPUT_BYTES): Promise<IngestedDocument> {
  const ext = extensionOf(file.name);
  if (!(SUPPORTED_EXTENSIONS as readonly string[]).includes(ext)) {
    throw new IngestionError(
      `Unsupported file type "${ext || file.name}". Only ${SUPPORTED_EXTENSIONS.join(' and ')} files are supported.`,
    );
  }
  if (file.size > maxBytes) {
    throw new IngestionError(
      `File is too large (${formatBytes(file.size)}). Maximum is ${formatBytes(maxBytes)}.`,
    );
  }
  let raw: string;
  try {
    raw = await file.text();
  } catch {
    // Fallback for environments without File.text()
    try {
      const buffer = await file.arrayBuffer();
      raw = new TextDecoder('utf-8').decode(buffer);
    } catch {
      throw new IngestionError('Could not read the file. It may be corrupted.');
    }
  }
  const text = stripBom(raw);
  return {
    text,
    kind: kindFromFileName(file.name),
    fileName: file.name,
    size: file.size,
    mimeType: file.type || '',
    lastModified: file.lastModified,
  };
}

/** Validate pasted text against size limit (UTF-8 byte length). */
export function validateTextSize(text: string, maxBytes: number = MAX_INPUT_BYTES): void {
  const byteLength = new TextEncoder().encode(text).length;
  if (byteLength > maxBytes) {
    throw new IngestionError(
      `Input is too large (${formatBytes(byteLength)}). Maximum is ${formatBytes(maxBytes)}.`,
    );
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
