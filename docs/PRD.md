# Product Requirements Document (PRD)
# Medical Report Management System

**Document Version:** 1.0  
**Status:** Draft – Requirements and Architecture Baseline  
**Product Type:** Web-Based Medical Report Management System  
**Primary Architecture:** Modular Monolithic Application  
**Backend:** Node.js + Express.js  
**Database:** MySQL  
**Deployment Model:** Single Application / Single Deployment  
**Primary Source:** Bengali system demonstration video transcript  
**Prepared for:** Product Owner, UI/UX Designer, Backend Developer, Frontend Developer, QA and Deployment Team

> Implementation assumptions for open questions are recorded in `docs/ASSUMPTIONS.md`.

---

# 1. Executive Summary

## 1.1 Product Overview

The Medical Report Management System is a centralized web application designed to manage hospital registration records, worker passport information, medical report PDF uploads, and agency report monitoring.

The system will connect three primary operational parties:

1. **Super Admin** – Creates and manages hospital accounts.
2. **Hospital** – Creates agent accounts, registers workers, and uploads medical report PDFs.
3. **Agency** – Monitors its workers' registration and medical report information through a read-only dashboard.

The application will also provide a public landing page with a Find Report feature and a login facility for authorized users.

Hospitals obtain medical report PDFs from external/manual FWCMs software and upload those PDF files into this system against the relevant worker's passport number.

Agencies can then search and monitor their workers' report information without being able to register workers or upload or modify reports.

## 1.2 Main Product Goals

- Centralize hospital and agency medical report information.
- Allow the Super Admin to create multiple hospital accounts.
- Allow hospitals to create agent accounts.
- Allow hospitals to register workers using their information, including name and passport number.
- Allow hospitals to upload PDF medical reports against registered workers.
- Allow agencies to monitor their workers' report status.
- Provide a dashboard showing total, Fit, Unfit, Failed Up, and daily report information.
- Provide secure authentication and account management.
- Make the application simple to operate for hospital and agency users.

## 1.3 Product Scope

The first release will focus on the workflows explicitly demonstrated or described in the source video.

The following are not part of the confirmed first-release scope until the product owner approves them:

- Direct integration with FWCMs software.
- Automatic medical report generation.
- Automated medical diagnosis or interpretation.
- Payment processing.
- Appointment scheduling.
- Laboratory management.
- Medical test management.
- Native mobile applications.
- Automated notification delivery through SMS, WhatsApp, or email.
- Advanced agent management workflows.

---

# 2. Product Vision and Objectives

## 2.1 Vision

Create one centralized platform where hospitals can register workers and upload their medical reports, while agencies can independently monitor the progress and results of their workers.

## 2.2 Business Objectives

| Objective | Expected Outcome |
|---|---|
| Centralized records | Hospital and agency information is available in one system |
| Faster report handling | Hospitals can upload PDF reports directly against worker records |
| Agency visibility | Agencies can monitor report progress without contacting hospitals manually |
| Multi-hospital support | One Super Admin can create multiple hospitals |
| Controlled access | Each role has access only to its permitted functions |
| Report availability | Authorized users can view the relevant uploaded report |

## 2.3 Success Criteria

The first release should be considered successful when:

1. The Super Admin can create multiple hospital accounts.
2. Each hospital can log in independently.
3. A hospital can create agent accounts.
4. A hospital can register a worker with the required information.
5. A hospital can search for a registered worker.
6. A hospital can upload a PDF report against that worker.
7. The system confirms successful report upload.
8. An authorized agency user can search and view its permitted worker/report information.
9. Agency users cannot register workers or upload, edit, or delete reports.
10. Unauthorized users cannot access another hospital's or agency's restricted records.

---

# 3. User Roles and Permissions

## 3.1 Role Overview

| Role | Main Responsibility | Access Type |
|---|---|---|
| Public Visitor | Access landing page and Find Report entry point | Public, restricted |
| Super Admin | Create hospital accounts | Administrative |
| Hospital | Create agent accounts, register workers, upload reports | Operational |
| Agency | Search and monitor worker reports | Read-only |
| Agent | Account created by a hospital | Reserved in v1 |

## 3.2–3.6 Role Details

See full functional requirements in Sections 6–7. Agent permissions are reserved until product-owner approval (see `ASSUMPTIONS.md`).

---

# 4. Application Navigation and User Experience

## 4.1 Public Landing Page

- Application logo or name, branding
- Find Report button
- Login button

## 4.2 Login Page

- User ID or username, password, login button
- Role-based redirect after authentication
- Logout and change password for authenticated users

## 4.3 Role-Based Navigation

| Role | Navigation |
|---|---|
| Super Admin | Home, Agency, Medical Center, Hospital Management |
| Hospital | Dashboard, Agents, Customer/Worker, Reports, Account |
| Agency | Dashboard, Reports, Account |
| Agent | Pending definition |

---

# 5. Core User Workflows

1. Super Admin creates a hospital
2. Hospital creates an agent
3. Hospital registers a worker
4. Hospital uploads a report
5. Agency monitors reports
6. Public Find Report (passport + additional verification)

---

# 6. Functional Requirements

Priority: **P0** required for first release; **P1** important; **Pending** needs PO approval.

### Authentication (P0)
FR-AUTH-001..008: login, logout, change password, role redirect, protected pages, hashed passwords, session expiration.

### Super Admin (P0)
FR-ADM-001..008: admin dashboard, create hospitals with username/password/email/mobile, validation, uniqueness, isolation.

### Hospital (P0)
FR-HOS-001..014: login, create agents, register/search workers, upload PDF with optional details, view reports.

### Agency (P0)
FR-AGY-001..014: dashboard (Total/Fit/Unfit/Failed Up), daily stats, search/view permitted reports, read-only, isolation.

### Public Find Report (P0)
FR-PUB-001..006: passport search, additional verification, limited public fields, anti-enumeration.

### Report Management (P0)
FR-REP-001..007: linked to workers, PDF only, optional details, uploader/time recorded, private storage, authorized download.

---

# 7. Business Rules

- Unique usernames; hashed passwords; role cannot self-escalate
- Hospital data isolation; agency read-only isolation
- Worker requires name + passport + hospital; agency association required (assumption)
- Reports: PDF only, private storage, status not inferred from filename
- Status source: manual hospital entry (assumption): PENDING, FIT, UNFIT, FAILED_UP

---

# 8. Data Model and Database Requirements

**Database:** MySQL 8.x

Proposed entities: `users`, `hospitals`, `agencies`, `workers`, `medical_reports`, `report_status_history`, `audit_logs`, `user_sessions`, `public_report_access_tokens`.

Passport: AES-256-GCM encryption + keyed HMAC lookup hash.

---

# 9. Technical Architecture

- Modular Monolith: one Node.js + Express app, one MySQL DB, one deployment
- Frontend: React + Tailwind integrated into same deployment
- Primary dirs: `config/` and `modules/` — **no `src/` directory**
- Shared auth; modules do not create independent servers

See project structure in the original PRD baseline (Section 9.4).

---

# 10. Proposed API Design

Base: `/api/v1`

- Auth: login, logout, me, change-password
- Admin: hospitals CRUD-lite, agencies
- Hospital: agents, workers, reports upload
- Agency: dashboard, reports, workers (read-only)
- Public: report search, verify, token view

---

# 11. Security and Privacy Requirements

- Argon2id password hashing
- Session cookies HttpOnly/Secure/SameSite; CSRF; rate limiting
- Backend RBAC + ownership checks
- Passport encryption; no plaintext in logs
- PDF: type validation, size limit, private storage, authorized download
- Audit logging without secrets/passports/report contents
- Public Find Report requires verification + rate limits

---

# 12. Dashboard and Reporting Requirements

Agency dashboard: Total, Fit, Unfit, Failed Up, today's activity, live report search.
Calculation rules follow `ASSUMPTIONS.md` until PO overrides.

---

# 13. Non-Functional Requirements

- Page/API under ~2s; dashboard under ~3s; paginated lists
- Recover after restart; transactional uploads; backups
- Indexed queries; single modular monolith scale-out via resources
- Chrome, Edge, Firefox, Safari; responsive

---

# 14. UI/UX Requirements

Required screens: landing, Find Report, login, admin/hospital/agency dashboards, hospital creation, agent creation, worker registration/search/details, add report, change password.

---

# 15. Error Handling

Safe login errors; validation messages; duplicate username; PDF rejection; unauthorized; expired session; safe 500s.

---

# 16. Testing and Quality Assurance

Unit, integration, security, and UAT covering all P0 workflows and isolation rules.

---

# 17. Acceptance Criteria

See original PRD Sections 17.1–17.5 checklists for Super Admin, Hospital, Agency, Security, and Public Access.

---

# 18. Development Phases

1. Foundation and Architecture
2. Authentication and Super Admin
3. Hospital Operations
4. Medical Report Management
5. Agency Dashboard
6. Public Find Report
7. Testing and Release

---

# 19. Deployment and Operations

Single Node/Express + MySQL + integrated frontend + private report storage.
Secrets via environment variables. Regular DB and report-file backups.

---

# 20. Risks and Mitigation

Passport-only public lookup, agency association errors, duplicate passports, incorrect status, unauthorized PDF access, unclear agent permissions — mitigated per Section 11 and `ASSUMPTIONS.md`.

---

# 21. Open Questions Requiring Product Owner Approval

Q-001 through Q-022 as listed in the source PRD. Working answers are in `docs/ASSUMPTIONS.md`.

---

# 22. Out of Scope for Version 1.0

FWCMs integration, OCR/AI classification, billing, appointments, SMS/WhatsApp, lab workflows, native mobile apps, microservices, separate FE/BE deployments.

---

# 23. Final Architecture and Product Decisions

Modular monolith; Node + Express; MySQL; React + Tailwind; `config/` + `modules/`; Super Admin creates hospitals; Hospital creates agents/registers workers/uploads PDFs; Agency read-only; public passport search with verification.

---

# 24. Definition of Done – Version 1.0

Modular monolith implemented; P0 workflows complete; private report storage; agency read-only enforced; verification for public Find Report; isolation tests pass; audit logging; backups configured; PO acceptance recorded.

---

# 25. Document Status and Change Control

This file is the Version 1.0 PRD baseline retained in-repo. A condensed operational copy is kept here for day-to-day reference; full narrative detail from the source PRD conversation remains the authoritative requirements text. Changes to workflows, permissions, status definitions, or data ownership must be reviewed before implementation.

**End of PRD – Version 1.0**
