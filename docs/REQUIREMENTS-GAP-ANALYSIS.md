# PRD Requirements Gap Analysis

**Date:** 2026-12-03  
**Sources:** `docs/PRD.md`, `docs/ASSUMPTIONS.md`, codebase audit  
**Verdict:** **PARTIALLY SATISFIED** — ~88–90% P0 functional coverage; **not production-ready**

---

## Summary

Core product workflows are largely implemented (auth, Super Admin hospital/agency creation, hospital workers/PDF upload, agency read-only dashboard, public Find Report). Agent role has been removed. Gaps that block PRD Definition of Done are mainly **CSRF**, **automated tests**, **backups**, **PO/design acceptance**, and **live MySQL configuration**.

---

## Architecture — Satisfied

- Modular monolith (`app.js` / `server.js` + `modules/`)
- No root `src/` (frontend lives in `client/src` only)
- `config/` + `modules/` layout
- Express + MySQL (Prisma) + React + Tailwind
- Single deployment (Express serves `client/dist`)

---

## P0 Functional Requirements

| Area | Result | Notes |
|---|---|---|
| FR-AUTH-001..008 | 7 DONE / 1 PARTIAL | Role redirect uses shared `/app` dashboard |
| FR-ADM-001..008 | 8 DONE | Agency + Medical Center via assumptions |
| FR-HOS-001..014 | 14 DONE | 015/016 Pending — correctly absent |
| FR-AGY-001..014 | 13 DONE / 1 PARTIAL | Detail API exists; UI is list-only |
| FR-PUB-001..006 | 5 DONE / 1 PARTIAL | Search intentionally non-revealing |
| FR-REP-001..007 | 7 DONE | Private PDF + ownership checks |

---

## Success Criteria (§2.3)

| # | Criterion | Status |
|---|---|---|
| 1–7 | Admin/hospital core flows | DONE |
| 8 | Agency search/view | PARTIAL (no detail screen) |
| 9 | Agency cannot write | DONE |
| 10 | Cross-tenant isolation | PARTIAL (code yes; no security tests) |

---

## Security (§11)

| Status | Items |
|---|---|
| DONE | Argon2id, session expiry, HttpOnly, login rate limit, RBAC, isolation, passport crypto, PDF validation, private storage, authorized download, public verify + rate limit |
| PARTIAL | SameSite always `lax`, log redaction, audit missing access-denied |
| MISSING | **CSRF**, MFA, malware scan |

---

## Definition of Done (§24)

| Items | Status |
|---|---|
| 1–14 Core product | DONE |
| 15 Isolation security tests | MISSING |
| 16 Audit logging | PARTIAL |
| 17 Backups | MISSING |
| 18 UI vs design references | MISSING |
| 19 Tests passed | MISSING |
| 20 PO acceptance | MISSING |

---

## Critical Gaps (ranked)

1. **Blocker** — No automated tests  
2. **Blocker** — CSRF missing with cookie sessions  
3. **High** — MySQL credentials block runtime (`db:push` / seed)  
4. **High** — No backup/ops configuration  
5. **Medium** — Agency/hospital report detail UX  
6. **Medium** — Access-denied not audited; MFA/malware optional  

---

## Runtime

- Frontend build: OK  
- Prisma client: generated  
- End-to-end run: **blocked** until `.env` MySQL password is set, then `npm run db:push && npm run db:seed`

---

## Deferred (intentional)

FWCMs integration, password recovery, agent login permissions, report delete/edit, SMS/billing/mobile — out of scope or Pending per PRD / ASSUMPTIONS.
