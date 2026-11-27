import { describe, it, expect } from 'vitest';
import { workspaceReducer, initialState } from '../../../src/app/state.js';

describe('workspace reducer', () => {
  it('SET_INPUT preserves original + clears error', () => {
    const s = workspaceReducer(
      { ...initialState(), error: 'x' },
      { type: 'SET_INPUT', input: 'hello', source: 'paste' },
    );
    expect(s.input).toBe('hello');
    expect(s.source).toBe('paste');
    expect(s.error).toBeNull();
  });
  it('mode switching does not modify input', () => {
    const s = { ...initialState(), input: 'a@x.com' };
    const s2 = workspaceReducer(s, { type: 'SET_MODE', mode: 'pseudonymize' });
    expect(s2.input).toBe('a@x.com');
    expect(s2.redactionMode).toBe('pseudonymize');
  });
  it('TOGGLE_CATEGORY', () => {
    const s = initialState();
    const off = workspaceReducer(s, { type: 'TOGGLE_CATEGORY', category: 'email' });
    expect(off.selectedCategories).not.toContain('email');
    const on = workspaceReducer(off, { type: 'TOGGLE_CATEGORY', category: 'email' });
    expect(on.selectedCategories).toContain('email');
  });
  it('TOGGLE_OCCURRENCE exclusion', () => {
    const s = initialState();
    const s2 = workspaceReducer(s, { type: 'TOGGLE_OCCURRENCE', occurrenceId: 'occ_1' });
    expect(s2.excludedOccurrenceIds).toContain('occ_1');
    const s3 = workspaceReducer(s2, { type: 'TOGGLE_OCCURRENCE', occurrenceId: 'occ_1' });
    expect(s3.excludedOccurrenceIds).not.toContain('occ_1');
  });
  it('PROCESSING_ERROR', () => {
    const s = workspaceReducer(initialState(), { type: 'PROCESSING_ERROR', error: 'boom' });
    expect(s.processingState).toBe('error');
    expect(s.error).toBe('boom');
  });
  it('CLEAR_SESSION resets everything', () => {
    const s = workspaceReducer(
      { ...initialState(), input: 'secret', sanitizedOutput: 'x', excludedOccurrenceIds: ['a'], error: 'e' },
      { type: 'CLEAR_SESSION' },
    );
    expect(s.input).toBe('');
    expect(s.sanitizedOutput).toBe('');
    expect(s.excludedOccurrenceIds).toEqual([]);
    expect(s.error).toBeNull();
    expect(s.processingState).toBe('idle');
  });
});
