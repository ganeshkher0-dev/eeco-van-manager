import { openDB, DBSchema } from 'idb';

export interface Student {
  id?: number;
  name: string;
  school: string;
  monthlyFee: number;
  phone: string;
  active: boolean;
}

export interface Attendance {
  id?: number;
  date: string; // YYYY-MM-DD
  studentId: number;
  morning: boolean;
  evening: boolean;
}

export interface FuelTripLog {
  id?: number;
  date: string;
  startKm: number;
  endKm: number;
  cngAmount: number; // ₹
  cngKg: number;
  notes: string;
}

export interface Expense {
  id?: number;
  date: string;
  title: string;
  amount: number; // ₹
  category: 'Maintenance' | 'Toll' | 'Other';
}

interface EecoDB extends DBSchema {
  students: {
    key: number;
    value: Student;
    indexes: { 'by-name': string };
  };
  attendance: {
    key: number;
    value: Attendance;
    indexes: { 'by-date': string };
  };
  trips: {
    key: number;
    value: FuelTripLog;
    indexes: { 'by-date': string };
  };
  expenses: {
    key: number;
    value: Expense;
    indexes: { 'by-date': string };
  };
}

export const dbPromise = openDB<EecoDB>('eeco-van-manager-db', 1, {
  upgrade(db) {
    const studentStore = db.createObjectStore('students', {
      keyPath: 'id',
      autoIncrement: true,
    });
    studentStore.createIndex('by-name', 'name');

    const attStore = db.createObjectStore('attendance', {
      keyPath: 'id',
      autoIncrement: true,
    });
    attStore.createIndex('by-date', 'date');

    const tripStore = db.createObjectStore('trips', {
      keyPath: 'id',
      autoIncrement: true,
    });
    tripStore.createIndex('by-date', 'date');

    const expStore = db.createObjectStore('expenses', {
      keyPath: 'id',
      autoIncrement: true,
    });
    expStore.createIndex('by-date', 'date');
  },
});