import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { buildEnvelope, restoreBackup } from './backup';
import { getAll, put, readAll } from './db';

const van = { id: 'main', vehicleNumber: 'RJ 27 AB 1234', driverName: 'D', driverPhone: '900', photo: 'data:image/jpeg;base64,AA==' };

describe('van profile', () => {
  it('survives a backup round trip', async () => {
    await put('profile', van);
    const text = JSON.stringify(buildEnvelope(await readAll()));
    await put('profile', { ...van, driverName: 'changed' });
    await restoreBackup(text);
    expect(await getAll('profile')).toEqual([van]);
  });

  it('accepts an older backup without a profile', async () => {
    const envelope = buildEnvelope(await readAll());
    const { profile: _profile, ...stores } = envelope.stores;
    await restoreBackup(JSON.stringify({ ...envelope, stores }));
    expect(await getAll('profile')).toEqual([]);
  });
});
