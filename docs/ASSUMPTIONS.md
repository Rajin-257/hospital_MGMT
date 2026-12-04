# Implementation Assumptions (Pending PO Approval)

These defaults are applied for Version 1.0 implementation until the product owner overrides them. They map to open questions in `docs/PRD.md` Section 21.

| ID | Decision |
|---|---|
| Q-001 | Hospital name is **required** during hospital creation. |
| Q-002 | **Hospital** creates agency accounts for its own use (also Super Admin may create). |
| Q-003 | Hospital Agencies menu lists/creates agencies; worker registration selects from that hospital’s agencies. Agency login sees only their workers’ reports. |
| Q-004 | Medical Center menu is an alias for hospital (medical center) management. |
| Q-005 / Q-006 | **Agent** role removed from the product. Hospitals work with **Agencies** only. |
| Q-007 | Worker registration requires selecting an **agency**. |
| Q-008 | Worker fields for v1: name, passport number, agency. |
| Q-009 | Passport numbers are unique **per hospital** (same passport may exist at another hospital). |
| Q-010 | **Failed Up / Held Up** means the medical process failed / incomplete (manual status). UI label on Reports: **Held Up**. |
| Q-011 / Q-021 | Hospital sets report status manually: `PENDING`, `FIT`, `UNFIT`, `FAILED_UP`. |
| Q-012 / Q-013 | Multiple reports allowed; latest report is “current”; hospitals cannot delete reports in v1 (history retained). |
| Q-014 | Agencies can view report metadata and download PDF for their workers (read-only). |
| Q-015 / Q-016 | Public Find Report: passport + exact worker name verification; shows name (masked passport), status, upload date — not free anonymous PDF download. |
| Q-017 | “Today’s reports” = reports **uploaded** today. |
| Q-018 | Total = count of workers for the agency that have at least one report (fallback: all agency workers if no reports yet — cards use current report status). |
| Q-019 | Agency dashboard uses clean summary cards + daily count + searchable report list (reference images not supplied). |
| Q-020 | Hospital cannot edit worker name/passport after registration in v1. |
| Q-022 | Max PDF size **10 MB**; retention indefinite pending ops policy. |

**End of assumptions**
