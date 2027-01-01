import 'fake-indexeddb/auto';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { AllData, STORE_NAMES } from '../domain/types';
import { attendanceRecord } from './attendance';
import { buildEnvelope, restoreBackup } from './backup';
import { getAll, put, readAll, remove, replaceAll } from './db';

const empty = () => Object.fromEntries(STORE_NAMES.map((n) => [n, []])) as unknown as AllData;
const studentRows = fc.uniqueArray(
  fc.record({ id: fc.uuid(), name: fc.string(), monthlyFeeRs: fc.nat(), active: fc.boolean(), createdAt: fc.constant('2026-12-01') }),
  { selector: (s) => s.id, maxLength: 5 },
);

describe('storage', () => {
  it('seeds one Fusion passenger on first launch and never again after delete', async () => {
    const [first] = await getAll('officePassengers');
    expect(first.company).toBe('Fusion Company');
    await remove('officePassengers', first.id);
    expect(await getAll('officePassengers')).toEqual([]);
  });

  it('6: attendance toggles leave one record with the last status', async () => {
    const statuses = fc.array(fc.constantFrom('Present' as const, 'Absent' as const, 'Holiday' as const), { minLength: 1, maxLength: 6 });
    await fc.assert(fc.asyncProperty(statuses, async (seq) => {
      await replaceAll(empty());
      for (const status of seq) await put('attendance', attendanceRecord('s1', '2026-12-27', 'Pickup', status));
      const rows = await getAll('attendance');
      expect(rows).toHaveLength(1);
      expect(rows[0].status).toBe(seq[seq.length - 1]);
    }), { numRuns: 100 });
  });

  it('7: backup round trip; bad files change nothing', async () => {
    await fc.assert(fc.asyncProperty(studentRows, async (students) => {
      const data = { ...empty(), students };
      await replaceAll(empty());
      await restoreBackup(JSON.stringify(buildEnvelope(data)));
      const sorted = [...students].sort((a, b) => (a.id < b.id ? -1 : 1));
      expect((await readAll()).students).toEqual(sorted);
      for (const bad of ['{', '{"schemaVersion":2}', JSON.stringify(buildEnvelope(data)).slice(0, -5),
        JSON.stringify(buildEnvelope({ ...empty(), students: [{ id: 'x' }] } as unknown as AllData))]) {
        await expect(restoreBackup(bad)).rejects.toThrow('Backup file invalid');
      }
      expect((await readAll()).students).toEqual(sorted);
    }), { numRuns: 100 });
  });
});
