import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { readStored, removeStored, takeUnreadableDataFlag, writeStored } from './storage';

vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

const schema = z.array(z.string());

afterEach(() => {
  vi.restoreAllMocks();
  takeUnreadableDataFlag();
});

describe('readStored', () => {
  it('returns the fallback when nothing is stored', () => {
    expect(readStored('key', schema, ['fallback'])).toEqual(['fallback']);
  });

  it('returns stored data that matches the schema', () => {
    window.localStorage.setItem('key', JSON.stringify(['a', 'b']));
    expect(readStored('key', schema, [])).toEqual(['a', 'b']);
  });

  it('keeps a copy of unreadable data instead of losing it', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    window.localStorage.setItem('key', '{not json');

    expect(readStored('key', schema, [])).toEqual([]);
    expect(window.localStorage.getItem('key:corrupt')).toBe('{not json');
    expect(window.localStorage.getItem('key')).toBe('{not json');
    expect(takeUnreadableDataFlag()).toBe(true);
    expect(takeUnreadableDataFlag()).toBe(false);
  });

  it('treats data with the wrong shape as unreadable', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    window.localStorage.setItem('key', JSON.stringify({ not: 'an array' }));
    expect(readStored('key', schema, ['fallback'])).toEqual(['fallback']);
    expect(window.localStorage.getItem('key:corrupt')).not.toBeNull();
  });
});

describe('writeStored', () => {
  it('saves JSON and reports success', () => {
    expect(writeStored('key', ['a'])).toBe(true);
    expect(window.localStorage.getItem('key')).toBe('["a"]');
  });

  it('reports failure and warns the user when storage is full', async () => {
    const { toast } = await import('sonner');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    expect(writeStored('key', ['a'])).toBe(false);
    expect(toast.error).toHaveBeenCalled();
  });
});

describe('removeStored', () => {
  it('removes the value and its corrupt copy', () => {
    window.localStorage.setItem('key', '[]');
    window.localStorage.setItem('key:corrupt', 'x');
    removeStored('key');
    expect(window.localStorage.length).toBe(0);
  });
});
