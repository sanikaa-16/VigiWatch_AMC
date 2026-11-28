-- ============================================================================
-- VigiWatch development seed data (Step 5.1)
-- ============================================================================
-- DEMO / DEVELOPMENT DATA ONLY. Do not run against a production project.
--
-- Adds one development technician and the first realistic work order on top
-- of supabase/seed/001_demo_data.sql. Uses the existing schema as-is: no
-- tables or columns are created or altered. Safe to re-run — INSERTs use
-- ON CONFLICT (id) DO NOTHING (or the composite key for technician_sites),
-- so re-running never duplicates rows.
--
-- Auth user (NOT created by this file):
-- ----------------------------------------------------------------------------
-- technicians.auth_user_id is NOT NULL, so a technician row cannot exist
-- without a real Supabase Auth user behind it. That account was created
-- separately via the Supabase Auth Admin API (not SQL, and not by this
-- file) with a randomly generated password that was never printed, logged,
-- or written to any file — including this one. The UUID below is not a
-- credential (it is the account's public primary key, the same as any other
-- foreign key in this schema); the password cannot be recovered from it.
--
--   Email:            technician@vigiwatch.dev
--   Auth user UUID:   98cf6c9a-6634-472f-99c5-56b2644db827
--
-- If this project's auth.users table does not already contain that account
-- (e.g. a fresh Supabase project), the INSERT into technicians below will
-- fail its foreign-key check. Create the account first — via Supabase
-- Dashboard -> Authentication -> Users -> Add user (email
-- technician@vigiwatch.dev, set any password, confirm the email) — using
-- that account's generated UUID in place of the one above, then re-run this
-- file with the UUID substituted.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Technician
-- ----------------------------------------------------------------------------
INSERT INTO technicians (id, auth_user_id, name, employee_code, phone, specialization, status) VALUES
  ('d0000000-0000-4000-8000-000000000001', '98cf6c9a-6634-472f-99c5-56b2644db827', 'Rahul Sharma', 'TECH-001', NULL, 'CCTV & Network Infrastructure', 'ACTIVE')
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. Site assignments (all 3 Acme Security Services sites, no other org)
-- ----------------------------------------------------------------------------
INSERT INTO technician_sites (technician_id, site_id, status) VALUES
  ('d0000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'ACTIVE'),
  ('d0000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'ACTIVE'),
  ('d0000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000003', 'ACTIVE')
ON CONFLICT (technician_id, site_id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. Work order — Bangalore Warehouse, Loading Bay camera offline.
--    References the existing CAMERA_OFFLINE incident and service request
--    from 001_demo_data.sql; does not create new ones. No service visit yet.
-- ----------------------------------------------------------------------------
INSERT INTO work_orders (id, service_request_id, incident_id, site_id, assigned_technician_id, priority, status, instructions) VALUES
  ('e0000000-0000-4000-8000-000000000001', '80000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000001', 'HIGH', 'ASSIGNED', 'Investigate and restore connectivity for the Loading Bay camera (channel 2) at Bangalore Warehouse. Camera has been offline since it was first detected; check power, network cabling, and PoE switch port before considering hardware replacement.')
ON CONFLICT (id) DO NOTHING;

COMMIT;
