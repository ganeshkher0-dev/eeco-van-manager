# Implementation Plan: Eeco Van Manager (Offline-First PWA)

## Overview

Implementation proceeds from shared foundation (scaffold, shell, PWA, storage) into the pure domain layer, then its property tests, then the screens that consume both, followed by the PDF and Settings flows, and finally example, edge-case, integration, and smoke verification. Every task cites the requirement clauses it satisfies, and the nine property tests map one-to-one with design Properties 1 through 9.

## Tasks

- [x] 1.1 Scaffold the app: Vite + React + TypeScript project in the workspace root, install and configure Tailwind CSS (dark-class strategy, warm slate base with emerald accents), add `lucide-react`, and set a 44px minimum tap-target utility class applied to all buttons. _Requirements: 9.1_
- [x] 1.2 Build the shared shell: hash router for all routes (`#/dashboard`, `#/students`, `#/attendance`, `#/office`, `#/trips`, `#/fuel`, `#/ledger`, `#/vehicle`, `#/report`, `#/settings`), sticky bottom tab bar, header with `ThemeToggle` persisting the choice in localStorage, and a global toast component for save/error feedback. _Requirements: 1.2, 9.1_
- [x] 1.3 Add PWA support with `vite-plugin-pwa`: web manifest (name, standalone display, theme colors, maskable 192/512 icons), precache service worker, and a build-time assertion that `manifest.webmanifest` and the service worker file are emitted. _Requirements: 8.1_
- [x] 2.1 Create `src/domain/types.ts` with all record models and unions exactly as specified in Data Models (Student, OfficePassenger, AttendanceRecord, TripLog, FuelLog, LedgerEntry, OdoLog, VehicleDoc, BackupEnvelope) plus `ID`, `ISODate`, and `MonthKey` aliases. _Requirements: 2.1, 3.1, 4.1, 10.1_
- [x] 2.2 Create `src/data/db.ts`: open IndexedDB database `eeco-van-manager` v1 with all eight object stores and their indexes, expose a generic promise-based CRUD repository per store, implement the Fusion Company default passenger seed on first launch, and add the `useCollection` hook (load, add, update, remove, re-read after mutation). _Requirements: 2.1, 3.1, 10.1_
- [x] 2.3 Implement storage error handling: every mutation surfaces a persistent toast on IndexedDB failure and keeps the triggering form open with its input intact. _Requirements: 10.1_
- [x] 2.4 Create `src/data/backup.ts`: export all stores into a versioned Backup Envelope JSON via download plus Web Share fallback; implement restore that validates schema version and replaces all stores in one transaction, aborting without mutation on invalid payloads. _Requirements: 7.2_
- [x] 3.1 Implement `src/domain/selectors.ts` with pure functions: `monthKey`, `inMonth`, `todayCounts`, `attendanceMonthSummary`, `tripKm`, `tripsMonthSummary`, `fuelMonthSummary`, `monthTotals`, `pendingKhata`, `dashboardForToday`, and `reportForMonth` per the signatures and rounding rules in the design. _Requirements: 1.1, 2.3, 3.3, 4.2, 5.3, 5.4, 6.1, 7.1_
- [x] 3.2 Implement `src/domain/validation.ts`: shared field validators (trimmed non-empty names, finite non-negative numbers, phone character whitelist, `endKm >= startKm`, expense category whitelist, income category and payment mode unions) returning per-field error maps. _Requirements: 2.1, 3.1, 3.2, 4.1, 5.1, 5.2_
- [-] 4.1 Write the fast-check property test for design Property 1 (aggregation conservation): generated ledger entries and month keys must satisfy per-category/per-party sums equal to grand totals and net profit equal to income minus expense. _Requirements: 5.4, 7.1_
- [-] 4.2 Write the fast-check property test for design Property 2 (Khata non-negativity and payment invariance): pending rows never negative, zero when dues are covered, and unchanged when a payment is split across income entries. _Requirements: 5.3_
- [-] 4.3 Write the fast-check property test for design Property 3 (month summary partition): per-student attendance totals and per-passenger trip totals equal counts over the month, and row sums equal month totals. _Requirements: 2.3, 3.3_
- [-] 4.4 Write the fast-check property test for design Property 4 (KM diff invariants): computed KM equals end minus start, negative diffs rejected, and monthly KM totals equal summed daily diffs for trips and odometer logs. _Requirements: 3.2, 4.2, 6.1_
- [-] 4.5 Write the fast-check property test for design Property 5 (fuel mileage arithmetic): month totals equal row sums, mileage and cost-per-KM formulas hold when denominators are positive, and ratios are omitted when a denominator is zero. _Requirements: 4.2_
- [x] 4.6 Write the fast-check property test for design Property 6 (attendance upsert idempotence): arbitrary toggle sequences leave exactly one record per student/date/session matching the last toggle. _Requirements: 2.2_
- [-] 4.7 Write the fast-check property test for design Property 7 (backup round trip): restore of an exported envelope reproduces arbitrary generated store contents exactly, and invalid payloads abort without mutation. _Requirements: 7.2_
- [-] 4.8 Write the fast-check property test for design Property 8 (report dataset reference equivalence): `reportForMonth` numbers equal the individual selector outputs for generated records and month keys. _Requirements: 7.1_
- [-] 4.9 Write the fast-check property test for design Property 9 (name validation contract): generated strings pass name validation only when trimmed length is at least one, and numeric fields accept only finite non-negative values. _Requirements: 2.1, 3.1, 4.1_
- [x] 5.1 Build the Home Dashboard screen rendering the five summary cards (today present/absent kids, today income, today CNG/expense, month net profit, pending fees count) from `dashboardForToday`, plus the five quick-action buttons wired to their routes. _Requirements: 1.1, 1.2_
- [x] 5.2 Build the Students screen: searchable directory list of active/inactive Students with exact names, add/edit modal `StudentForm` applying validation, delete with named confirmation, active toggle, and tap-to-call `tel:` link for the parent phone. _Requirements: 2.1_
- [x] 5.3 Build the Attendance screen: date picker defaulting to today, active Students listed by exact name with independent Pickup and Drop Present/Absent/Holiday toggles and note field persisting immediately via upsert, and the monthly grid showing each Student's name with present and absent totals for the selected month. _Requirements: 2.2, 2.3_
- [x] 6.1 Build the Office Passengers screen: directory CRUD with editable madam/staff name, company field defaulting to Fusion Company plus addable companies, phone tap-to-call, pickup/drop addresses, usual timing, and billing mode selection (monthly package Rs. or per-trip rate Rs.), including the one-tap add-Fusion-madam helper. _Requirements: 3.1_
- [x] 6.2 Build the Trip Log screen: entry form with passenger select by exact name, date, trip type, start/end KM with live computed total KM, charge Rs., paid/pending status, validation rejecting end KM below start KM, plus the monthly summary table per passenger/company (trips, KM, earned, pending). _Requirements: 3.2, 3.3_
- [x] 7.1 Build the Fuel screen: refill form (date, CNG/Petrol type, amount Rs., quantity, pump name, odometer), saved refill list, and the month mileage panel showing total Rs., total kg, average KM per kg, and cost per KM. _Requirements: 4.1, 4.2_
- [x] 8.1 Build the Ledger screen tabs and forms: Income tab recording student fee payments by exact Student name, office trip payments by exact passenger/company name, and extra bookings with Paid/Partial/Pending and Cash/UPI modes; Expense tab with the fixed category list and note field, both validated through the shared validators. _Requirements: 5.1, 5.2_
- [x] 8.2 Build the Ledger month/year filter, Khata tab listing pending student fees and pending office payments by exact name with amounts, and the net profit banner from `monthTotals`. _Requirements: 5.3, 5.4_
- [~] 9.1 Build the Vehicle screen odometer section: daily start/end KM entry form with validation and list, plus the month's total KM driven display. _Requirements: 6.1_
- [~] 9.2 Build the Vehicle documents section: tracker cards for Insurance, PUC, CNG Cylinder Hydro-Test, Fitness/Permit, and Next Engine Oil Service with due dates and warning badges distinguishing due-within-15-days and overdue states. _Requirements: 6.2_
- [~] 10.1 Implement `src/report/pdf.ts`: build the `reportForMonth` dataset and render the five-section A4 PDF (title block, financial summary, student attendance and fee status by exact name, office trip summary by exact name, fuel log with mileage footer, full expense list) with repeating striped autotables, empty-month "No records" rows, try/catch with toast on failure, and `eeco-report-YYYY-MM.pdf` saving with Web Share fallback. _Requirements: 7.1_
- [~] 10.2 Build the Report screen: month/year selector, live preview of summary numbers, and the one-tap Download PDF Report button invoking the PDF builder fully offline. _Requirements: 7.1_
- [~] 11.1 Build the Settings screen: theme toggle reuse, JSON backup export button, restore-from-file flow with confirmation dialog and invalid-file error toast, and a clear-all-data danger zone behind a typed confirmation. _Requirements: 7.2, 9.1_
- [~] 12.1 Write example tests for form flows: student create/edit/delete, passenger create with Fusion preset, trip save with computed KM, income and expense entry creation, and dashboard quick-action navigation. _Requirements: 1.2, 2.1, 3.1, 3.2, 5.1, 5.2_
- [~] 12.2 Write edge-case tests for Vehicle Document badge boundaries at 0, 14, 15, and 16 days before due and the overdue state, and for empty-month summary rendering. _Requirements: 6.2_
- [~] 12.3 Write component tests asserting the attendance toggle writes one record per student/session, the month grid shows exact Student names, and the Khata list shows exact party names. _Requirements: 2.2, 2.3, 5.3_
- [~] 12.4 Write the persistence integration test: with a jsdom/fake-indexeddb harness, records survive a simulated reload and all mutations round-trip through the repository. _Requirements: 10.1_
- [~] 12.5 Write the PDF smoke test: generating a report for a seeded month produces a non-empty PDF blob and the dataset sections match seeded names and totals. _Requirements: 7.1_
- [~] 12.6 Final verification checkpoint: run the full Vitest suite (including all nine property tests at 100+ iterations), run the production build, verify manifest and service worker emission, and complete the manual Android checklist: install to home screen, airplane-mode launch, refresh persistence, PDF download, backup/restore round trip. _Requirements: 8.1, 10.1_
- [ ]* 12.7 Add an optional in-app "How to install" help card on the dashboard explaining Add to Home Screen for the brother's first setup. _Requirements: 8.1_

## Notes

- Language and stack are fixed by the user: React + Vite + TypeScript, Tailwind CSS, lucide-react, jspdf + jspdf-autotable, IndexedDB via `idb`, fast-check for property tests, Vitest + Testing Library for example tests. No open clarifying choice remains.
- Property tests must run with at least 100 fast-check iterations each (task 12.6 enforces this).
- Keep all money arithmetic in whole-rupee integers inside `selectors.ts`; round only at display/PDF boundaries.
- The Fusion Company passenger seed must be editable and deletable like any other record, never re-inserted after deletion.
## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3", "2.4"] },
    { "id": 2, "tasks": ["3.1", "3.2"] },
    { "id": 3, "tasks": ["4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "4.7", "4.8", "4.9"] },
    { "id": 4, "tasks": ["5.1", "5.2", "5.3", "6.1", "6.2", "7.1", "8.1", "8.2", "9.1", "9.2", "11.1"] },
    { "id": 5, "tasks": ["10.1", "10.2"] },
    { "id": 6, "tasks": ["12.1", "12.2", "12.3", "12.4", "12.5", "12.6", "12.7"] }
  ]
}
```
