# Design Document — Eeco Van Manager (Offline-First PWA)

## Overview

Eeco Van Manager is a single-page, offline-first Progressive Web App for the owner-driver of one Maruti Eeco van who runs a school transport service and an office staff pickup/drop service (primary client: "Fusion Company" madams/staff). The app runs entirely on the driver's Android phone: all data is stored locally in IndexedDB, a service worker caches the app shell for offline launch and install-to-home-screen, and monthly business reports are generated as PDFs fully offline via jspdf + jspdf-autotable.

The product has seven user-facing areas:

1. Home Dashboard (today's quick view + quick actions)
2. School Kids directory + daily attendance (pickup/drop) + monthly attendance summary
3. Office passengers directory (Fusion Company preset) + daily trip log + monthly trip summary
4. CNG/Fuel tracker with mileage calculator
5. Money ledger (income / expenses / pending khata) with month filter and net profit
6. Vehicle log: daily odometer entries + document/service due tracker with 15-day warnings
7. Monthly PDF report generator + JSON backup/restore in Settings

## Key Decisions

| # | Decision | Rationale |
|---|----------|-----------|
| D1 | React 18 + Vite + TypeScript | Requested stack; TypeScript gives typed record models and catches ledger/attendance shape errors early. |
| D2 | Tailwind CSS with `dark` class strategy, default warm slate theme with emerald accents | Requested; theme toggle persisted in localStorage; all interactive targets at least 44px tap size. |
| D3 | Lucide icons via `lucide-react` | Requested; no icon fonts, works offline after precache. |
| D4 | IndexedDB via the `idb` library as the only source of truth for business records | Years of attendance/trip/fuel/ledger rows exceed what LocalStorage should hold; `idb` gives promise-based typed stores. Theme + UI prefs stay in localStorage. |
| D5 | Single-vehicle model | User confirmed one Eeco van; vehicle screens and PDFs are simplified and no vehicle picker is needed. Data model keeps a `vehicleId` constant so multi-vehicle support could be added later without migrations. |
| D6 | Denormalized flat records with generated ids (`crypto.randomUUID()` fallback to counter) | Simple append/edit/delete semantics per store; no relational joins needed beyond lookup by ids. |
| D7 | All derived money/KM/mileage numbers computed by a pure "selectors" module from raw records | Keeps components dumb, makes aggregation unit-testable and property-testable. |
| D8 | PDF generated client-side with jspdf + jspdf-autotable, section-per-table layout | Requested; no network, no server. |
| D9 | PWA via `vite-plugin-pwa` (injectManifest precache + manifest.webmanifest) | Installable on Android home screen; offline app shell. |
| D10 | Backup/restore as a single JSON envelope with schema version, exported through the browser download/share API; restore replaces all stores inside one transaction | Lets the brother move data to a new phone; version field enables future migrations. |
| D11 | Dates stored as `YYYY-MM-DD` strings; month scoping as `YYYY-MM` | Avoids timezone bugs; simple index prefixes for month queries. |

## Architecture

The app is a client-only SPA. A thin data-access layer wraps IndexedDB; a pure domain layer computes all summaries; React screens render summaries and dispatch record mutations.

```mermaid
flowchart TD
  subgraph UI[React Screens + Components]
    DASH[Home Dashboard]
    STU[Students Directory]
    ATT[Attendance Screen]
    OFF[Office Passengers]
    TRP[Trip Log]
    FUE[Fuel Tracker]
    LED[Ledger Income/Expense/Khata]
    VEH[Vehicle Log & Docs]
    SET[Settings Backup/Theme]
    PDFR[PDF Report Screen]
  end
  subgraph DOMAIN[Pure Domain Layer - selectors.ts]
    AGG[Aggregations: totals, mileage, net profit, pending khata]
    SUMM[Monthly summaries: attendance, trips, fuel, ledger]
    PDFD[PDF dataset builder: reportForMonth]
  end
  subgraph DATA[Data Layer - db.ts]
    REPO[Generic CRUD repository per object store]
    TXN[Backup export / restore transaction]
  subgraph DEVICE
    IDB[(IndexedDB eeco-van-manager)]
    SW[Service Worker precache]
    FS[Browser download / share target]
  end
  UI --> DOMAIN
  UI --> REPO
  REPO --> IDB
  TXN --> IDB
  PDFD --> PDFR
  PDFR -->|jspdf| FS
  SW --> UI
```

Routing uses hash-based routes (`#/dashboard`, `#/students`, `#/attendance`, `#/office`, `#/trips`, `#/fuel`, `#/ledger`, `#/vehicle`, `#/report`, `#/settings`) so deep links work offline from the home screen without server rewrites.

### App state pattern

- A `useCollection<T>(storeName)` hook subscribes to a store, loads all rows once, exposes `add`, `update`, `remove`; it re-reads the store after every mutation and re-renders dependents. No global state library needed.
- Month/year selection for summary screens lives in component state (defaults to the current month), persisted per screen in localStorage so the brother's last view survives refresh.

## Data Layer & Storage Schema

Database `eeco-van-manager`, version 1. Object stores (all with `keyPath: 'id'`):

- `students`
- `officePassengers`
- `attendance` — index `byDate` on `date`, index `byStudent` on `studentId`
- `trips` — index `byDate` on `date`, index `byPassenger` on `passengerId`
- `fuelLogs` — index `byDate` on `date`
- `ledgerEntries` — index `byDate` on `date`, index `byParty` on `partyId`
- `odoLogs` — index `byDate` on `date`
- `vehicleDocs` (insurance, PUC, cylinder test, fitness/permit, next oil service)

## Data Models

Single-vehicle note: every store implicitly belongs to the one Eeco van; records carry no vehicle field.

```ts
type ID = string;
type ISODate = string;      // YYYY-MM-DD
type MonthKey = string;     // YYYY-MM
type FuelType = 'CNG' | 'Petrol';
type PaymentStatus = 'Paid' | 'Partial' | 'Pending';
type PayMode = 'Cash' | 'UPI';

interface Student {
  id: ID; name: string;              // required, trimmed, non-empty
  classSection?: string; parentName?: string; parentPhone?: string;
  stopOrAddress?: string; schoolName?: string;
  monthlyFeeRs: number;               // >= 0
  joinDate?: ISODate; active: boolean;
  createdAt: ISODate;
}

interface OfficePassenger {
  id: ID; name: string;               // e.g. "Fusion Company Madam"
  company: string;                    // default preset "Fusion Company"
  phone?: string; pickupAddress?: string; dropAddress?: string;
  usualTiming?: string;
  billing: { kind: 'MonthlyPackage'; amountRs: number }
         | { kind: 'PerTrip'; rateRs: number };
  active: boolean; createdAt: ISODate;
}

// One row per student per half-day session; only saved when explicitly marked.
interface AttendanceRecord {
  id: ID; studentId: ID; date: ISODate; session: 'Pickup' | 'Drop';
  status: 'Present' | 'Absent' | 'Holiday'; note?: string;
}

interface TripLog {
  id: ID; passengerId: ID; date: ISODate;
  tripType: 'Pickup' | 'Drop' | 'Both';
  startKm: number; endKm: number;     // endKm >= startKm enforced on save
  chargeRs: number; paymentStatus: 'Paid' | 'Pending';
}

interface FuelLog {
  id: ID; date: ISODate; fuelType: FuelType;
  amountRs: number; quantity: number;   // kg for CNG, litres for Petrol
  pumpName?: string; odometerKm?: number;
}

interface LedgerEntry {
  id: ID; date: ISODate;
  kind: 'Income' | 'Expense';
  // Income: category 'StudentFee' | 'OfficeTrip' | 'ExtraBooking'
  // Expense: category 'CNGFuel' | 'ServicingRepairs' | 'OilTyre' | 'TollParking' |
  //          'Challan' | 'DriverHelper' | 'Cleaning' | 'Other'
  category: string;
  amountRs: number;
  partyId?: ID;        // studentId or officePassengerId when applicable
  partyKind?: 'Student' | 'OfficePassenger';
  paymentStatus?: PaymentStatus;  // income only
  payMode?: PayMode;                // income only
  note?: string;
}

interface OdoLog { id: ID; date: ISODate; startKm: number; endKm: number; }

interface VehicleDoc {
  id: ID; kind: 'Insurance' | 'PUC' | 'CNGHydroTest' | 'FitnessPermit' | 'NextOilService';
  dueDate: ISODate; note?: string;
}

interface BackupEnvelope { schemaVersion: 1; exportedAt: string; stores: Record<string, unknown[]> }
```

Seed behavior: on first launch, if `officePassengers` is empty the data layer inserts one editable passenger named "Fusion Company Madam" under company "Fusion Company" (per-trip billing, editable/deletable like any other row), and the office screen offers a one-tap "Add Fusion Company madam" helper.

## Components and Interfaces

Shared shell: sticky bottom tab bar (Dashboard, Kids, Office, Fuel, Ledger, More) with 44px+ targets, `ThemeToggle` in the header, toast component for save confirmations.

| Screen (route) | Content | Key components |
|---|---|---|
| Dashboard `#/dashboard` | Cards: Present/Absent kids today, today's income, today's CNG/expense, month net profit, pending fees count | `SummaryCard`, `QuickActions` (Mark Attendance, Add CNG, Add Office Trip, Add Expense, Generate Monthly PDF) navigating to prefilled forms |
| Students `#/students` | Searchable directory, add/edit/delete, tap-to-call `tel:` link on parent phone, active/inactive toggle | `StudentForm` (modal), `StudentRow`, `DirectorySearch` |
| Attendance `#/attendance` | Date picker (default today); all active students listed by exact name with Pickup and Drop Present/Absent/Holiday toggles and note field; monthly grid per student (present/absent totals) | `AttendanceDayList`, `SessionToggles`, `AttendanceMonthGrid` |
| Office `#/office` | Passenger/staff directory CRUD, companies beyond Fusion addable, tap-to-call, billing mode display | `PassengerForm`, `PassengerRow`, `CompanyFilter` |
| Trips `#/trips` | Daily trip log form (passenger select, date, type, start/end KM with live total KM, charge, paid/pending) + monthly summary table (per passenger/company: trips, KM, earned, pending) | `TripForm`, `TripMonthSummary` |
| Fuel `#/fuel` | Refill form + log list + month mileage panel: total Rs, total kg, avg KM/kg, cost per KM | `FuelForm`, `FuelLogList`, `MileagePanel` |
| Ledger `#/ledger` | Tabs Income / Expense / Khata; income entries link party by exact name; expense categories fixed list; Khata lists pending student fees and pending office payments by name; month/year filter; net profit banner | `IncomeForm`, `ExpenseForm`, `LedgerTabs`, `KhataList`, `MonthPicker` |
| Vehicle `#/vehicle` | Daily odo log form + list; docs tracker cards with due date and warning badge when due within 15 days (amber) or overdue (red) | `OdoForm`, `DocCard` |
| Report `#/report` | Month/year selector, preview summary numbers, "Download PDF Report" button | `ReportPreview`, `DownloadPdfButton` |
| Settings `#/settings` | Theme toggle, JSON backup export (download + Web Share), restore from file with confirm dialog, danger zone clear-data | `BackupRestore`, `ThemeToggle`, `DangerZone` |

Form validation rules: required name fields reject blank/whitespace-only; numbers must parse to finite values >= 0 (fees, amounts, quantity) and trip `endKm >= startKm`; phone fields accept digits/`+`/`-`/space only. Invalid submits show inline field errors, never silently coerce.

## Pure domain module (`src/domain/selectors.ts`)

All money is whole-rupee integer arithmetic; mileage/cost-per-KM results round to 1 decimal for display only.

```ts
function monthKey(d: ISODate): MonthKey
function inMonth(record: {date: ISODate}, m: MonthKey): boolean

// Attendance
function todayCounts(students: Student[], attendance: AttendanceRecord[], d: ISODate):
  { presentStudents: number; absentStudents: number }
function attendanceMonthSummary(attendance: AttendanceRecord[], m: MonthKey):
  Record<studentId, { present: number; absent: number }>

// Trips
function tripKm(t: TripLog): number                       // (endKm - startKm) * (Both ? 1 : 1) — raw diff
function tripsMonthSummary(trips: TripLog[], m: MonthKey):
  Array<{ passengerId; trips: number; km: number; earnedRs: number; pendingRs: number }>

// Fuel
function fuelMonthSummary(fuel: FuelLog[], m: MonthKey):
  { totalRs: number; totalKgCng: number; totalKm?: number; avgKmPerKg?: number; costPerKm?: number }
// avgKmPerKg = monthly odo KM / total CNG kg when both > 0; costPerKm = total fuel Rs / monthly KM.

// Ledger / Khata
function monthTotals(entries: LedgerEntry[], m: MonthKey): { incomeRs: number; expenseRs: number; netProfitRs: number }
function pendingKhata(students: Student[], passengers: OfficePassenger[],
                     attendance: AttendanceRecord[], trips: TripLog[],
                     ledger: LedgerEntry[], m: MonthKey):
  { studentRows: Array<{ name; monthsDueRs: number }>;
    officeRows: Array<{ name; pendingTripRs: number }> }
// Student pending for month = monthlyFee (if active and any attendance that month) minus income entries
// categorized StudentFee for that student in that month; floor at 0.
// Office pending = sum of Pending trip charges for the month for that passenger
// minus income categorized OfficeTrip for that passenger in the month; floor at 0.

// Dashboard + report dataset
function dashboardForToday(allRecords..., d: ISODate, m: MonthKey): DashboardStats
function reportForMonth(allRecords..., m: MonthKey): MonthReportDataset
```

`MonthReportDataset` is the single structure the PDF builder consumes, containing: financial summary, per-student attendance counts and fee status by exact name, per-passenger trip summary by exact name, fuel log rows plus mileage line, and the full expense list.

## PDF Report Design

`src/report/pdf.ts` builds an A4 portrait document with `jspdf` + `jspdf-autotable`:

1. Title block: "Eeco Van Manager — Monthly Report", selected month/year, generated date.
2. Table A — Financial Summary: Total Income, Total CNG, Total Other Expenses, Net Profit.
3. Table B — Students: exact name, class, present days, absent days, fee status (Paid / Partial / Pending) and paid amount.
4. Table C — Office Trips: exact madam/staff name and company, trips count, total KM, earned Rs, pending Rs.
5. Table D — CNG/Fuel: each refill row (date, type, Rs, quantity, pump, odometer) plus a footer row with totals and average KM/kg and cost per KM.
6. Table E — Expenses: date, category, note, amount.

Tables use `autotable` with striped rows and repeating headers across pages. Output filename: `eeco-report-YYYY-MM.pdf`, saved via `doc.save()` (download) with a Web Share fallback for Android file handoff.

## PWA & Offline Behavior

- `vite-plugin-pwa` generates `manifest.webmanifest` (name "Eeco Van Manager", short name "Eeco Manager", standalone display, theme color matching active theme, maskable van-themed icon set at 192/512) and precaches the built shell, fonts, and icons.
- Service worker serves precached assets on offline launch; runtime caching is unnecessary because the app makes no network calls.
- The app renders an offline-ready state normally; IndexedDB persistence survives refresh and reinstall of the PWA window.

## Error Handling

- IndexedDB open/mutation failures surface a persistent toast "Storage problem — data may not save. Try a backup export." and the failing form stays open so input is not lost.
- Delete actions require a confirmation dialog naming the record ("Delete student Aarav Sharma? His attendance history stays but will show as deleted student." — deletion keeps orphan-safe summaries by filtering attendance of non-existent students).
- Restore replaces all stores inside one transaction; on parse/schema failure it aborts with "Backup file invalid" and leaves current data untouched.
- PDF generation wraps in try/catch with a toast on failure; empty months render tables with a "No records" row rather than blank sections.

## Testing Strategy

- Unit tests (Vitest) over the pure selectors: today counts, month summaries, pending khata math, mileage and net profit, boundary cases (empty month, partial payments, inactive students, trips with equal KM).
- Component tests (Vitest + Testing Library) for forms (validation rules above), attendance toggles writing one record per student/session, and month-grid rendering by exact student name.
- Property-based tests (fast-check) for the correctness properties below, run at 100+ iterations in CI and locally.
- Manual smoke checklist documented in tasks: install to Android home screen, airplane-mode launch, refresh persistence, PDF download, backup/restore round trip on device.

## Correctness Properties

The property-based test approach fits the pure domain layer and the backup serializer; forms, rendering, PWA install, and PDF byte generation are covered by example, edge-case, integration, and smoke tests instead. Library: `fast-check` with at least 100 iterations per property, colocated with `selectors.ts` and `backup.ts`. Each property below maps one-to-one to a property test task in `tasks.md`.

### Property 1: Aggregation conservation

For any generated set of Ledger Entries and any Month Key, the per-category and per-party sums re-added together equal the month grand totals, and net profit equals total income minus total expenses with entries outside the month excluded. **Validates: Requirements 5.4, 7.1**

### Property 2: Khata non-negativity and payment invariance

For any generated Students, Attendance Records, Trips, and income entries, each Khata pending row is greater than or equal to zero; pending equals zero for a Student or Office Passenger whose recorded income for the month meets the dues; splitting a recorded payment into multiple income entries does not change the pending amount. **Validates: Requirements 5.3**

### Property 3: Month summary partition

For any generated Attendance Records and Month Key, each Student's reported present and absent totals equal the counts of that Student's records within the month, and the sum across all Students equals the total records in that month. The same partition law holds for trip summaries: trips count, KM, earned, and pending per Office Passenger. **Validates: Requirements 2.3, 3.3**

### Property 4: KM diff invariants

For any generated valid Trip or Odometer Log rows, computed KM equals end KM minus start KM and is never negative; invalid pairs where end KM is less than start KM are rejected for every generated invalid pair; monthly KM totals equal the sum of daily diffs. **Validates: Requirements 3.2, 4.2, 6.1**

### Property 5: Fuel mileage arithmetic

For any generated Fuel Logs and monthly odometer KM, total Rs and total kg equal sums of rows in the month; when total kg is greater than zero and month KM is greater than zero, average KM per kg equals month KM divided by total kg and cost per KM equals total Rs divided by month KM; when either denominator is zero the summary reports the totals and omits the ratios. **Validates: Requirements 4.2**

### Property 6: Attendance upsert idempotence

For any Student, date, and Session, applying an arbitrary sequence of toggle actions (Present, Absent, Holiday) leaves exactly one Attendance Record per Student, date, and Session whose final status equals the last applied toggle. **Validates: Requirements 2.2**

### Property 7: Backup round trip

For any generated store contents, restoring from the exported Backup Envelope reproduces the contents exactly, including empty stores; restoring a truncated or schema-mismatched payload aborts with an error and leaves current contents unchanged. **Validates: Requirements 7.2**

### Property 8: Report dataset reference equivalence

For any generated records and Month Key, the `reportForMonth` dataset yields the same numbers as calling each individual selector (`monthTotals`, `attendanceMonthSummary`, `tripsMonthSummary`, `fuelMonthSummary`, `pendingKhata`) directly. **Validates: Requirements 7.1**

### Property 9: Name validation contract

For any generated string, Student or Office Passenger creation accepts it as a name only when the trimmed length is at least one character; numeric fields accept finite values greater than or equal to zero and reject everything else. **Validates: Requirements 2.1, 3.1, 4.1**

Edge cases routed to example tests (not properties): document warning badge boundaries at 0, 14, 15, and 16 days from due date and overdue state (6.2); theme persistence key and tap-target sizing checks (9.1); dashboard card render and quick-action navigation (1.1, 1.2); income/expense form flows and category enumeration (5.1, 5.2); storage persistence across reload in a jsdom-backed harness (10.1); manifest/service-worker emission in the build output and device smoke checklist (8.1).
## Requirements Traceability

| Design area | Requirements covered |
|---|---|
| Dashboard screen, `dashboardForToday` selector | 1.1, 1.2 |
| Students directory, attendance stores, `AttendanceDayList`, `AttendanceMonthGrid`, upsert repository behavior | 2.1, 2.2, 2.3 |
| Office passenger store with Fusion Company seed, trip store, `TripForm`, `tripsMonthSummary` | 3.1, 3.2, 3.3 |
| Fuel store, `FuelForm`, `fuelMonthSummary` mileage math | 4.1, 4.2 |
| Ledger stores, income/expense forms, `monthTotals`, `pendingKhata`, `KhataList`, `MonthPicker` | 5.1, 5.2, 5.3, 5.4 |
| Odometer store, `OdoForm`, `VehicleDoc` cards with 15-day badge logic | 6.1, 6.2 |
| `reportForMonth` dataset + `src/report/pdf.ts` layout; `BackupRestore` export/restore transaction | 7.1, 7.2 |
| `vite-plugin-pwa` manifest and precache Service Worker, no-network runtime calls | 8.1 |
| Tailwind dark/light strategy, persisted theme, 44px tap targets, label conventions | 9.1 |
| IndexedDB as sole source of truth via `idb` repositories and localStorage UI prefs | 10.1 |
| Correctness Properties 1 through 9 | 5.4, 7.1, 5.3, 2.3, 3.3, 3.2, 4.2, 6.1, 2.2, 7.2, 2.1, 3.1, 4.1 |

Every numbered requirement in `requirements.md` maps to at least one design area above, and every correctness property cites the requirement clauses it validates.


## Decisions added on 2026-12-27 (these replace earlier text where they differ)

- Saving a fuel refill also writes a `CNGFuel` expense (ledger id `fuel-<id>`); deleting the refill removes it.
- A Paid trip writes an `OfficeTrip` income (ledger id `trip-<id>`); marking it Pending or deleting it removes it.
  Manual OfficeTrip income is refused while that passenger has Pending trips, to avoid counting twice.
- Khata carries dues forward. Students are charged for each month with attendance, minus all fee
  payments received so far. Office dues are the trips still Pending.
- `Student.feeHistory` keeps the old fee for old months after a fee change.
- Dashboard shows a van card (Eeco photo, vehicle number, driver name and mobile) above the summary.
  It is stored in a new `profile` store (database version 2) and is included in backups.
- Theme changed at the Driver's request for a more professional look: neutral slate surfaces, navy header, deep blue accent (replaces warm slate and emerald).
