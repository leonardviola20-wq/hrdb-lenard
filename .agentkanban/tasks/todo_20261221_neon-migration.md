# Iteration 1 — Neon migration cutover (audit item #1)

- [x] Consolidate to one database, drop split DBs, rename local + Neon to `hrdb_lenard_main`
- [x] Verify backups (`backups/` dumps readable via `pg_restore --list`)
- [x] Load local `hrdb_lenard_main` data into Neon `hrdb_lenard_main`
  - [x] Fresh dump `hrdb_lenard_main_pre_neon_load_20261221_122518.dump`
  - [x] Cleared Neon lookup rows
  - [x] Dropped/recreated Neon DB empty after partial-restore failure
  - [x] Full restore (schema + data) exit 0
- [x] Verify per-table counts local vs Neon — 21,057 rows each, 0 diffs; sequences in sync
- [ ] Update Vercel `DATABASE_URL` to the Neon `hrdb_lenard_main` connection string (user action)
- [ ] Verify login + report save on the Neon-backed deployment
- [ ] Restart the local dev server (stopped for the dump)
