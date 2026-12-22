ne working database---
title: Finish Neon migration — reporting databases + data cutover (audit item #1)
lane: todo
created: 2026-12-21T10:30:00+08:00
updated: 2026-12-21T10:30:00+08:00
description: Complete the paused Neon migration — create the SSS reporting databases, populate Neon from the local databases, and prepare production cutover.
---

## Conversation

### user

ok lets start fixing number 1

### agent

Confirmed the active state of the "Neon migration / database cutover" item (audit #1):

- `certifyingEmployer` drift is already fixed in code (`34b5fa1`, schema + `20261128090000_add_pagibig_certifying_employer`).
- Local `hrdb_main` (66/66), `hrdb_sss_contributions` (1/1) and `hrdb_sss_loans` (2/2) are all migrated.
- Neon `neondb` schema is migrated (66/66) but data is effectively empty (42 rows vs 20,978 local).
- Neon has only `neondb` + `postgres` — `hrdb_sss_contributions` and `hrdb_sss_loans` do not exist.
- Neon role `neondb_owner` has `CREATEDB`, so the reporting databases can be created.

Plan (needs confirmation before any destructive/write step):
1. Create `hrdb_sss_contributions` + `hrdb_sss_loans` on the Neon **direct** host.
2. Apply each reporting schema's migrations there.
3. Fresh dump of local `hrdb_main` (dev server stopped) and restore into `neondb` (after clearing the 40 lookup rows).
4. Move/Populate SSS data — **open question**: should SSS rows stay central or move to the reporting DBs? (TECHNICAL.md says contributions are in `hrdb_sss_contributions` and loans in `hrdb_sss_loans`; NEON doc says the data currently sits central. Do not guess.)
5. Set `SSS_CONTRIBUTIONS_DATABASE_URL` / `SSS_LOANS_DATABASE_URL` in Vercel; verify login.

Awaiting the user's answer on the SSS data question and confirmation to write to Neon.

### user