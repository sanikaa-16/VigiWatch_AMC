# supabase/seed

Seed data scripts for local Supabase development.

- `001_demo_data.sql` — a small, realistic demo dataset for the "Acme
  Security Services" development organisation (3 sites, cameras, a couple of
  open incidents, service requests, one AMC contract + SLA policies + one
  certificate). Safe to re-run — uses deterministic UUIDs with
  `ON CONFLICT (id) DO NOTHING`. Does not create Supabase Auth users.
- `002_technician_and_work_order.sql` — one development technician (Rahul
  Sharma) assigned to all 3 Acme sites, plus one work order for the open
  Warehouse `CAMERA_OFFLINE` incident. Requires a Supabase Auth user for the
  technician to already exist (see the file header) — the account itself and
  its password are never included here.
