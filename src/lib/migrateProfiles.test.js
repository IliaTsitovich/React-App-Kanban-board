import { describe, expect, it } from 'vitest';
import { stripLegacyAccountData } from './migrateProfiles';
import { STORAGE_KEYS } from './storageKeys';

describe('stripLegacyAccountData', () => {
  it('removes emails and password hashes left by old versions', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.profiles,
      JSON.stringify([
        { id: '1', username: 'ilia', createdAt: '2026-01-01', email: 'a@b.c', passwordHash: 'x', salt: 'y', role: 'admin' },
        { id: 2, username: 'broken' },
      ])
    );

    stripLegacyAccountData();

    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEYS.profiles))).toEqual([
      { id: '1', username: 'ilia', createdAt: '2026-01-01' },
    ]);
  });

  it('leaves unreadable data alone', () => {
    window.localStorage.setItem(STORAGE_KEYS.profiles, '{not json');
    expect(() => stripLegacyAccountData()).not.toThrow();
    expect(window.localStorage.getItem(STORAGE_KEYS.profiles)).toBe('{not json');
  });
});
