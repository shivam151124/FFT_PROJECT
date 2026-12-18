import { describe, it, expect, vi, afterEach } from 'vitest';
import { webcrypto } from 'node:crypto';
import { computeFileHash } from '../lib/db';

const ABC_SHA256 = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';

function abc() {
  return new Uint8Array([97, 98, 99]).buffer;
}

describe('file hash', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the SHA-256 of the file as hex', async () => {
    vi.stubGlobal('crypto', webcrypto);
    expect(await computeFileHash(abc())).toBe(ABC_SHA256);
  });

  it('gives the same hash on plain http where crypto.subtle is missing', async () => {
    vi.stubGlobal('crypto', {});
    expect(await computeFileHash(abc())).toBe(ABC_SHA256);
  });
});
