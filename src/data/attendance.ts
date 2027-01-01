import { AttendanceRecord, AttendanceStatus, ID, ISODate, Session } from '../domain/types';

/** One record per student/date/session: the id itself makes saving an upsert. */
export function attendanceRecord(
  studentId: ID, date: ISODate, session: Session, status: AttendanceStatus, note?: string,
): AttendanceRecord {
  return { id: `${studentId}|${date}|${session}`, studentId, date, session, status, note };
}
