# Requirements Document

## Introduction

Eeco Van Manager is an offline-first, installable Progressive Web App for the owner-driver of a single Maruti Eeco van who runs a school kids transport service and an office staff pickup/drop service (primary client: Fusion Company madams and staff). The App must work with zero internet connection on an Android phone, never lose saved records on refresh, and produce monthly business PDF reports offline. The full technical behavior is specified in the design document (`design.md`), including the storage schema, pure domain module, and PDF layout; this document states the user-facing requirements that design must satisfy.

## Glossary

- **App**: Eeco Van Manager, the Progressive Web App described by this document.
- **Driver**: The van owner-operator who uses the App on his Android phone.
- **Student**: A school kid enrolled for pickup/drop transport, identified by full name.
- **Office Passenger**: A company staff member or madam transported for a company such as Fusion Company, identified by name and company.
- **Fusion Company**: The default preset company profile for Office Passengers.
- **Session**: One half-day transport leg: Pickup (morning) or Drop (afternoon).
- **Attendance Record**: One stored marking of a Student's status (Present, Absent, or Holiday) for a given date and Session, with an optional note.
- **Trip**: One logged office transport run for an Office Passenger with start KM, end KM, charge in Rs., and payment status Paid or Pending.
- **Fuel Log**: One recorded CNG or Petrol refill with amount in Rs., quantity in kg or litres, pump name, and odometer reading.
- **Ledger Entry**: One income or expense record in Rs. with a date, category, and optional party.
- **Khata**: The pending payments list showing by exact name who owes money for student fees or office trips.
- **Month Key**: A calendar month identifier in `YYYY-MM` form used to scope summaries, filters, and reports.
- **Odometer Log**: One day's recorded start KM and end KM for the van.
- **Vehicle Document**: A tracked document or service due date: Insurance, PUC, CNG Cylinder Hydro-Test, Fitness/Permit, or Next Engine Oil Service.
- **Monthly Report**: The offline-generated PDF for a chosen Month Key containing financial summary, student attendance and fee status, office trip summary, fuel log and mileage, and expense list.
- **Backup Envelope**: The single-versioned JSON file containing every stored record, used for backup and restore.
- **Service Worker**: The browser-level cache layer that lets the App install to the home screen and open with no network.

## Requirements

### Requirement 1: Home Dashboard

**User Story:** As the Driver, I want a one-glance today view on opening the App, so that I can see today's kids count, money in, fuel spend, month profit, and pending fees without navigating anywhere.

#### Acceptance Criteria

1.1 WHEN the Driver opens the Home Dashboard, THE App SHALL display summary cards for today's Present and Absent kids count, today's income in Rs., today's CNG and expense total in Rs., this month's net profit, and the pending fees count, each computed from locally stored records.

1.2 WHEN the Driver taps any quick-action button ("Mark Attendance", "Add CNG", "Add Office Trip", "Add Expense", "Generate Monthly PDF"), THE App SHALL navigate to the corresponding screen.

### Requirement 2: Student Directory and Daily Attendance

**User Story:** As the Driver, I want to save every school kid's details and mark daily pickup and drop attendance, so that month-end attendance and fee tracking are automatic.

#### Acceptance Criteria

2.1 THE App SHALL provide a searchable student directory supporting add, edit, and delete of Students with required full name and optional class/section, parent name and phone, pickup/drop stop or address, school name, monthly fee in Rs., join date, and active/inactive status; WHEN the Driver taps the parent phone number, THE App SHALL initiate a phone call.

2.2 WHEN the Driver opens the daily attendance screen for a date, THE App SHALL list all active Students by exact name, each with independent Pickup and Drop toggles for Present, Absent, and Holiday, an optional note field, and immediately persisted marking.

2.3 WHEN the Driver views the monthly attendance summary for a Month Key, THE App SHALL show per Student the exact name and total days present and absent for that month.

### Requirement 3: Office Passengers and Trip Log

**User Story:** As the Driver, I want to save office passengers including Fusion Company madams and log every trip, so that each company trip's KM and payment is accounted by exact name.

#### Acceptance Criteria

3.1 THE App SHALL provide an Office Passenger directory supporting add, edit, and delete of passengers with editable madam/staff name, company name defaulting to the Fusion Company preset with other companies addable, phone with tap-to-call, pickup and drop addresses, usual timing, and billing mode of either fixed monthly package in Rs. or per-trip rate in Rs.; the App SHALL create one editable default Fusion Company passenger on first launch.

3.2 WHEN the Driver saves a Trip with a selected passenger, date, trip type (Pickup, Drop, or Both), start KM, end KM, charge in Rs., and payment status (Paid or Pending), THE App SHALL store the Trip and display the computed total KM for the entry.

3.3 WHEN the Driver views the monthly trip summary for a Month Key, THE App SHALL show per Office Passenger and company the exact name, total trips, total KM driven, total amount earned, and total amount pending.

### Requirement 4: CNG and Fuel Tracker

**User Story:** As the Driver, I want to log every CNG or petrol refill and see monthly mileage, so that I know my running cost per KM.

#### Acceptance Criteria

4.1 THE App SHALL let the Driver record each fuel refill with date, fuel type (CNG or Petrol), amount paid in Rs., quantity in kg or litres, pump name, and odometer reading in KM, and list saved refills.

4.2 WHEN the Driver views the fuel summary for a Month Key, THE App SHALL display the month's total fuel spend in Rs., total CNG quantity filled in kg, average KM per kg, and cost per KM, derived from stored fuel logs and odometer logs.

### Requirement 5: Money Ledger and Khata

**User Story:** As the Driver, I want a complete paisa hisab with income, expenses, and a pending list by name, so that I always know my net profit and who owes me money.

#### Acceptance Criteria

5.1 THE App SHALL provide an Income tab that records student monthly fee payments selected by exact Student name, office trip payments selected by exact Office Passenger or company name, and extra booking income, each with payment status Paid, Partial, or Pending and payment mode Cash or UPI.

5.2 THE App SHALL provide an Expense tab that records categorized expense entries limited to the categories CNG/Fuel, Servicing/Repairs, Oil/Tyre, Toll/Parking, Challan, Driver/Helper, Cleaning, and Other.

5.3 WHEN the Driver opens the Khata list for a Month Key, THE App SHALL show by exact name each Student with pending fee amount and each Office Passenger with pending trip payment amount.

5.4 WHEN the Driver filters the Ledger by Month Key, THE App SHALL display total income, total expenses, and net profit for that month.

### Requirement 6: Vehicle Log and Document Reminders

**User Story:** As the Driver, I want to record daily KM and see document expiry warnings, so that I never miss a service or fine date.

#### Acceptance Criteria

6.1 THE App SHALL let the Driver record a daily Odometer Log with start KM and end KM, and SHALL show the month's total KM driven for the selected Month Key.

6.2 WHILE a Vehicle Document due date is within 15 days or already past, THE App SHALL display that document's card with a warning badge distinguishing due-soon and overdue states.

### Requirement 7: Monthly PDF Report and Backup

**User Story:** As the Driver, I want a one-tap monthly PDF report and a backup file, so that I can share my month's business and keep my data safe.

#### Acceptance Criteria

7.1 WHEN the Driver selects a Month Key and taps "Download PDF Report", THE App SHALL generate offline a PDF containing the monthly financial summary, per-Student attendance counts and fee status by exact name, per-Office-Passenger trip summary by exact name, the CNG/fuel refill log with average mileage, and the full expense list.

7.2 THE App SHALL provide backup export of all stored records as a single JSON Backup Envelope file and restore from such a file, replacing all stored data only after a successful parse; IF a restore file is invalid or schema-mismatched, THEN the App SHALL abort the restore and leave current data unchanged.

### Requirement 8: PWA Install and Offline Operation

**User Story:** As the Driver, I want the App installed on my home screen and working without internet, so that I can use it anywhere including on the road.

#### Acceptance Criteria

8.1 THE App SHALL provide a web manifest and Service Worker such that the Driver can install it to an Android home screen and open it with zero network connectivity, with all features functional offline.

### Requirement 9: Theme and One-Handed Usability

**User Story:** As the Driver, I want a high-contrast readable theme and big buttons, so that I can use the App one-handed in sunlight.

#### Acceptance Criteria

9.1 THE App SHALL provide a dark/light theme toggle defaulting to a warm slate and emerald light theme, persist the choice across refreshes, and render all primary tap targets at 44px minimum; labels SHALL use clear English with simple Indian terms such as Rs., KM, and CNG.

### Requirement 10: Local Data Persistence

**User Story:** As the Driver, I want my saved names and records never lost, so that I never re-enter data.

#### Acceptance Criteria

10.1 THE App SHALL persist all Students, Office Passengers, Attendance Records, Trips, Fuel Logs, Ledger Entries, Odometer Logs, Vehicle Documents, and settings in local browser storage such that a page refresh or offline relaunch preserves every record without any network access.
