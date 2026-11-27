import { describe, it, expect } from 'vitest';
import {
  ingestFile,
  kindFromFileName,
  validateTextSize,
  IngestionError,
  MAX_INPUT_BYTES,
  SUPPORTED_EXTENSIONS,
} from '../../../src/services/fileIngestion.js';

function makeFile(content: string, name: string, type = ''): File {
  return new File([content], name, { type });
}

describe('file ingestion', () => {
  it('reads TXT', async () => {
    const d = await ingestFile(makeFile('hello alice@x.com', 'notes.txt', 'text/plain'));
    expect(d.kind).toBe('text');
    expect(d.text).toContain('alice@x.com');
    expect(d.fileName).toBe('notes.txt');
    expect(d.size).toBeGreaterThan(0);
  });
  it('reads CSV', async () => {
    const d = await ingestFile(makeFile('a,b\n1,2', 'data.csv', 'text/csv'));
    expect(d.kind).toBe('csv');
  });
  it('does not rely on MIME type (extension wins)', async () => {
    const d = await ingestFile(makeFile('a,b\n1,2', 'data.csv', 'application/octet-stream'));
    expect(d.kind).toBe('csv');
    await expect(ingestFile(makeFile('x', 'evil.csv.exe', 'text/csv'))).rejects.toBeInstanceOf(
      IngestionError,
    );
  });
  it('rejects unsupported extensions', async () => {
    await expect(ingestFile(makeFile('x', 'a.pdf'))).rejects.toBeInstanceOf(IngestionError);
    await expect(ingestFile(makeFile('x', 'a.json'))).rejects.toBeInstanceOf(IngestionError);
    await expect(ingestFile(makeFile('x', 'noext'))).rejects.toBeInstanceOf(IngestionError);
  });
  it('handles empty files', async () => {
    const d = await ingestFile(makeFile('', 'empty.txt'));
    expect(d.text).toBe('');
  });
  it('handles UTF-8 BOM + CRLF', async () => {
    const d = await ingestFile(makeFile('\uFEFFa\r\nb', 'x.txt'));
    expect(d.text.charCodeAt(0)).not.toBe(0xfeff);
    expect(d.text).toContain('a\r\nb');
  });
  it('rejects oversized input', async () => {
    const big = new File([new Uint8Array(MAX_INPUT_BYTES + 1)], 'big.txt');
    await expect(ingestFile(big)).rejects.toBeInstanceOf(IngestionError);
  });
  it('kindFromFileName', () => {
    expect(kindFromFileName('X.CSV')).toBe('csv');
    expect(kindFromFileName('x.txt')).toBe('text');
  });
  it('SUPPORTED_EXTENSIONS', () => {
    expect([...SUPPORTED_EXTENSIONS]).toEqual(['.txt', '.csv']);
  });
});

describe('validateTextSize', () => {
  it('throws when too large (UTF-8 bytes)', () => {
    expect(() => validateTextSize('a'.repeat(10), 5)).toThrow(IngestionError);
    expect(() => validateTextSize('😀'.repeat(3), 5)).toThrow(IngestionError); // 12 bytes
  });
  it('ok under limit', () => {
    expect(() => validateTextSize('abc', 100)).not.toThrow();
  });
});
