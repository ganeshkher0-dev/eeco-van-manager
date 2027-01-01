export type ID = string;
export type ISODate = string; // YYYY-MM-DD
export type MonthKey = string; // YYYY-MM

export type FuelType = 'CNG' | 'Petrol';
export type PaymentStatus = 'Paid' | 'Partial' | 'Pending';
export type PayMode = 'Cash' | 'UPI';
export type Session = 'Pickup' | 'Drop';
export type AttendanceStatus = 'Present' | 'Absent' | 'Holiday';

export const INCOME_CATEGORIES = ['StudentFee', 'OfficeTrip', 'ExtraBooking'] as const;
export const EXPENSE_CATEGORIES = [
  'CNGFuel', 'ServicingRepairs', 'OilTyre', 'TollParking', 'Challan', 'DriverHelper', 'Cleaning', 'Other',
] as const;

export interface Student {
  id: ID;
  name: string;
  classSection?: string;
  parentName?: string;
  parentPhone?: string;
  stopOrAddress?: string;
  schoolName?: string;
  monthlyFeeRs: number;
  /** Fee changes over time, so old months keep the old fee. */
  feeHistory?: { from: MonthKey; amountRs: number }[];
  joinDate?: ISODate;
  active: boolean;
  createdAt: ISODate;
}

export interface OfficePassenger {
  id: ID;
  name: string;
  company: string;
  phone?: string;
  pickupAddress?: string;
  dropAddress?: string;
  usualTiming?: string;
  billing: { kind: 'MonthlyPackage'; amountRs: number } | { kind: 'PerTrip'; rateRs: number };
  active: boolean;
  createdAt: ISODate;
}

export interface AttendanceRecord {
  id: ID;
  studentId: ID;
  date: ISODate;
  session: Session;
  status: AttendanceStatus;
  note?: string;
}

export interface TripLog {
  id: ID;
  passengerId: ID;
  date: ISODate;
  tripType: 'Pickup' | 'Drop' | 'Both';
  startKm: number;
  endKm: number;
  chargeRs: number;
  paymentStatus: 'Paid' | 'Pending';
}

export interface FuelLog {
  id: ID;
  date: ISODate;
  fuelType: FuelType;
  amountRs: number;
  quantity: number;
  pumpName?: string;
  odometerKm?: number;
}

export interface LedgerEntry {
  id: ID;
  date: ISODate;
  kind: 'Income' | 'Expense';
  category: string;
  amountRs: number;
  partyId?: ID;
  partyKind?: 'Student' | 'OfficePassenger';
  paymentStatus?: PaymentStatus;
  payMode?: PayMode;
  note?: string;
}

export interface OdoLog {
  id: ID;
  date: ISODate;
  startKm: number;
  endKm: number;
}

export interface VehicleDoc {
  id: ID;
  kind: 'Insurance' | 'PUC' | 'CNGHydroTest' | 'FitnessPermit' | 'NextOilService';
  dueDate: ISODate;
  note?: string;
}

/** Single record (id 'main'): the van and its driver, shown on the Dashboard. */
export interface VanProfile {
  id: ID;
  vehicleNumber: string;
  driverName: string;
  driverPhone: string;
  /** Resized JPEG as a data URL, so it travels inside the backup file. */
  photo?: string;
}

export interface StoreRecords {
  profile: VanProfile;
  students: Student;
  officePassengers: OfficePassenger;
  attendance: AttendanceRecord;
  trips: TripLog;
  fuelLogs: FuelLog;
  ledgerEntries: LedgerEntry;
  odoLogs: OdoLog;
  vehicleDocs: VehicleDoc;
}

export type StoreName = keyof StoreRecords;
export type AllData = { [K in StoreName]: StoreRecords[K][] };

export const STORE_NAMES: StoreName[] = [
  'students', 'officePassengers', 'attendance', 'trips', 'fuelLogs', 'ledgerEntries', 'odoLogs', 'vehicleDocs', 'profile',
];

export interface BackupEnvelope {
  schemaVersion: 1;
  exportedAt: string;
  stores: AllData;
}
