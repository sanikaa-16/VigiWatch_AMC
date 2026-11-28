-- ============================================================================
-- VigiWatch development seed data (Step 5)
-- ============================================================================
-- DEMO / DEVELOPMENT DATA ONLY. Do not run against a production project.
--
-- Uses the existing Supabase schema as-is: no tables or columns are created
-- or altered. All rows use fixed, deterministic UUIDs so relationships are
-- predictable and the script is safe to re-run (INSERTs use
-- ON CONFLICT (id) DO NOTHING, so re-running never duplicates rows).
--
-- Fictional development organisation: "Acme Security Services"
-- ----------------------------------------------------------------------------
-- This script intentionally does NOT create the organisation or the
-- authenticated client's membership row: those already exist from the app's
-- own signup -> onboarding flow (the real Supabase Auth user + their
-- client_users row are left completely untouched). Per the task's stated
-- priority ("use the organisation the current dev client belongs to if it
-- can be determined"), this script instead renames that existing
-- organisation in place (same id, same code, same client_users linkage) to
-- "Acme Security Services" so the demo data reads as a realistic customer
-- rather than internal scaffolding.
--
-- It also retires the single-site test rig created by the edge-agent
-- walkthrough seed (supabase/seed/ ad-hoc script from the Step 3 write-up,
-- named "Dev Test Site" / "Simulated NVR") and replaces it with the 3-site
-- realistic dataset below, so the organisation's data stays small and clean
-- rather than accumulating throwaway test sites alongside real demo sites.
-- The DELETEs below target only those specific, known, pre-existing IDs from
-- that walkthrough (never production data), and are no-ops if already gone.
--
-- Does NOT create any Supabase Auth users. Does NOT create technicians or
-- work orders in this pass: technicians.auth_user_id is NOT NULL, so a
-- technician row cannot exist without a real Auth user behind it, and this
-- script must not create one (see Step 5 conversation for the tradeoff).
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 0. Retire the old single-site test rig from the edge-agent walkthrough.
--    Safe no-op if these specific IDs don't exist (e.g. first run).
-- ----------------------------------------------------------------------------
DELETE FROM incident_events WHERE incident_id IN (
  SELECT id FROM incidents WHERE camera_id IN (
    '35187496-cf93-4950-b179-b6ad580ae4bf',
    '6c8573ec-f777-44f3-ac49-6b3a31ab0956',
    '16ed3fe4-5d3d-41a5-b935-3ee8da1e0646',
    '6a65e651-0348-4dd0-9678-0553e80ca8de',
    '29fa9efb-56d0-482c-a369-eef8820b686e'
  )
);
DELETE FROM incidents WHERE camera_id IN (
  '35187496-cf93-4950-b179-b6ad580ae4bf',
  '6c8573ec-f777-44f3-ac49-6b3a31ab0956',
  '16ed3fe4-5d3d-41a5-b935-3ee8da1e0646',
  '6a65e651-0348-4dd0-9678-0553e80ca8de',
  '29fa9efb-56d0-482c-a369-eef8820b686e'
);
DELETE FROM health_checks WHERE camera_id IN (
  '35187496-cf93-4950-b179-b6ad580ae4bf',
  '6c8573ec-f777-44f3-ac49-6b3a31ab0956',
  '16ed3fe4-5d3d-41a5-b935-3ee8da1e0646',
  '6a65e651-0348-4dd0-9678-0553e80ca8de',
  '29fa9efb-56d0-482c-a369-eef8820b686e'
);
DELETE FROM cameras WHERE id IN (
  '35187496-cf93-4950-b179-b6ad580ae4bf',
  '6c8573ec-f777-44f3-ac49-6b3a31ab0956',
  '16ed3fe4-5d3d-41a5-b935-3ee8da1e0646',
  '6a65e651-0348-4dd0-9678-0553e80ca8de',
  '29fa9efb-56d0-482c-a369-eef8820b686e'
);
DELETE FROM recorders WHERE id = '8c66cd8f-5e59-4e33-a975-895090b3d8e4';
DELETE FROM edge_devices WHERE id = '9631d582-7a50-49b1-999e-56ada2c15cff';
DELETE FROM sites WHERE id = '90a32322-08b8-4528-b91b-ce7a15c2a1fe';

-- ----------------------------------------------------------------------------
-- 1. Rename the existing development organisation in place.
--    (Same id/code as created by the earlier onboarding walkthrough — the
--    real client_users row pointing at it is untouched.)
-- ----------------------------------------------------------------------------
UPDATE organizations
SET name = 'Acme Security Services', industry = 'Security & Facilities Management'
WHERE id = 'e92ddce1-cf5e-447c-9c0f-f2c08bdb8bd9';

-- ----------------------------------------------------------------------------
-- 2. Sites (3)
-- ----------------------------------------------------------------------------
INSERT INTO sites (id, organization_id, name, code, address_line_1, address_line_2, city, state, postal_code, country, timezone, status) VALUES
  ('10000000-0000-4000-8000-000000000001', 'e92ddce1-cf5e-447c-9c0f-f2c08bdb8bd9', 'Bangalore Corporate Office', 'ACME-BLR-HQ', '14th Floor, Prestige Tech Park', 'Kadubeesanahalli', 'Bengaluru', 'Karnataka', '560103', 'India', 'Asia/Kolkata', 'ACTIVE'),
  ('10000000-0000-4000-8000-000000000002', 'e92ddce1-cf5e-447c-9c0f-f2c08bdb8bd9', 'Bangalore Warehouse', 'ACME-BLR-WH', 'Plot 42, Bommasandra Industrial Area', NULL, 'Bengaluru', 'Karnataka', '560099', 'India', 'Asia/Kolkata', 'ACTIVE'),
  ('10000000-0000-4000-8000-000000000003', 'e92ddce1-cf5e-447c-9c0f-f2c08bdb8bd9', 'Bangalore Retail Facility', 'ACME-BLR-RT', 'Shop 7, Indiranagar 100 Feet Road', NULL, 'Bengaluru', 'Karnataka', '560038', 'India', 'Asia/Kolkata', 'ACTIVE')
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. Edge devices (1 per site, all appear healthy/online)
-- ----------------------------------------------------------------------------
INSERT INTO edge_devices (id, site_id, device_name, device_identifier, status, ip_address, agent_version, check_interval_minutes, last_seen_at, claimed_at) VALUES
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Corporate Office Edge Device', 'VW-EDGE-BO-001', 'ACTIVE', '192.168.10.5', '0.1.0', 15, '2026-09-15T09:55:01.200000+00:00', '2026-08-16T10:00:00+00:00'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'Warehouse Edge Device', 'VW-EDGE-WH-001', 'ACTIVE', '192.168.20.5', '0.1.0', 15, '2026-09-15T09:54:00+00:00', '2026-08-16T10:00:00+00:00'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', 'Retail Facility Edge Device', 'VW-EDGE-RT-001', 'ACTIVE', '192.168.30.5', '0.1.0', 15, '2026-09-15T09:57:00+00:00', '2026-08-16T10:00:00+00:00')
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 4. Recorders (1 per site, simulator driver)
-- ----------------------------------------------------------------------------
INSERT INTO recorders (id, site_id, edge_device_id, name, type, manufacturer, model, driver_type, api_version, ip_address, port, status, capabilities, last_seen_at) VALUES
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'Corporate Office NVR', 'NVR', 'Hikvision', 'DS-7616NI-K2', 'simulator', '4.1', '192.168.10.20', 80, 'ONLINE', '{"channels": 6, "ptz": false, "hdd_slots": 2}'::jsonb, '2026-09-15T09:55:01.200000+00:00'),
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 'Warehouse NVR', 'NVR', 'Dahua', 'NVR4208-8P-4KS2', 'simulator', '3.2', '192.168.20.20', 80, 'ONLINE', '{"channels": 8, "ptz": false, "hdd_slots": 2}'::jsonb, '2026-09-15T09:54:00+00:00'),
  ('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000003', 'Retail Facility NVR', 'NVR', 'Uniview', 'NVR301-04S2', 'simulator', '2.0', '192.168.30.20', 80, 'ONLINE', '{"channels": 4, "ptz": false, "hdd_slots": 1}'::jsonb, '2026-09-15T09:57:00+00:00')
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 5. Cameras (realistic inventory per site)
--    Health mix: Corporate Office all healthy; Warehouse "Loading Bay"
--    OFFLINE; Retail "Stock Room" low retention (5 days). Everything else
--    healthy, by design — the point is exceptions, not noise.
-- ----------------------------------------------------------------------------
INSERT INTO cameras (id, site_id, recorder_id, channel_number, name, camera_type, location, connectivity_status, recording_status, retention_days, last_seen_at) VALUES
  ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 1, 'Main Entrance', 'IP', 'Ground floor main entrance', 'ONLINE', 'ENABLED', 30, '2026-09-15T09:55:12+00:00'),
  ('40000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 2, 'Reception', 'IP', 'Ground floor reception', 'ONLINE', 'ENABLED', 30, '2026-09-15T09:55:12+00:00'),
  ('40000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 3, 'Server Room', 'IP', '14th floor server room', 'ONLINE', 'ENABLED', 30, '2026-09-15T09:55:12+00:00'),
  ('40000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 4, 'Parking', 'IP', 'Basement parking', 'ONLINE', 'ENABLED', 30, '2026-09-15T09:55:12+00:00'),
  ('40000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 5, 'Loading Area', 'IP', 'Ground floor loading area', 'ONLINE', 'ENABLED', 30, '2026-09-15T09:55:12+00:00'),
  ('40000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 6, 'Floor 1 Corridor', 'IP', '1st floor corridor', 'ONLINE', 'ENABLED', 30, '2026-09-15T09:55:12+00:00'),
  ('40000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', 1, 'Main Gate', 'IP', 'Site perimeter main gate', 'ONLINE', 'ENABLED', 30, '2026-09-15T09:54:00+00:00'),
  ('40000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', 2, 'Loading Bay', 'IP', 'Loading bay 1', 'OFFLINE', 'ENABLED', 30, '2026-09-14T10:00:00+00:00'),
  ('40000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', 3, 'Warehouse Floor', 'IP', 'Main warehouse floor', 'ONLINE', 'ENABLED', 30, '2026-09-15T09:54:00+00:00'),
  ('40000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', 4, 'Dispatch Area', 'IP', 'Dispatch and packing area', 'ONLINE', 'ENABLED', 30, '2026-09-15T09:54:00+00:00'),
  ('40000000-0000-4000-8000-00000000000b', '10000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', 5, 'Rear Gate', 'IP', 'Site perimeter rear gate', 'ONLINE', 'ENABLED', 30, '2026-09-15T09:54:00+00:00'),
  ('40000000-0000-4000-8000-00000000000c', '10000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000003', 1, 'Store Entrance', 'IP', 'Main store entrance', 'ONLINE', 'ENABLED', 30, '2026-09-15T09:57:00+00:00'),
  ('40000000-0000-4000-8000-00000000000d', '10000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000003', 2, 'Checkout', 'IP', 'Checkout counter', 'ONLINE', 'ENABLED', 30, '2026-09-15T09:57:00+00:00'),
  ('40000000-0000-4000-8000-00000000000e', '10000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000003', 3, 'Back Office', 'IP', 'Back office', 'ONLINE', 'ENABLED', 30, '2026-09-15T09:57:00+00:00'),
  ('40000000-0000-4000-8000-00000000000f', '10000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000003', 4, 'Stock Room', 'IP', 'Stock room', 'ONLINE', 'ENABLED', 5, '2026-09-15T09:57:00+00:00')
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 6. Health checks (small history: healthy -> becoming unhealthy -> ongoing)
-- ----------------------------------------------------------------------------
INSERT INTO health_checks (id, camera_id, edge_device_id, checked_at, connectivity_status, recording_status, retention_days, response_time_ms, result, failure_reason, raw_data) VALUES
  ('50000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '2026-09-15T09:00:00+00:00', 'ONLINE', 'ENABLED', 30, 41, 'PASS', NULL, '{"seed": true}'::jsonb),
  ('50000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000001', '2026-09-15T09:00:00+00:00', 'ONLINE', 'ENABLED', 30, 39, 'PASS', NULL, '{"seed": true}'::jsonb),
  ('50000000-0000-4000-8000-000000000003', '40000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000002', '2026-09-15T09:00:00+00:00', 'ONLINE', 'ENABLED', 30, 44, 'PASS', NULL, '{"seed": true}'::jsonb),
  ('50000000-0000-4000-8000-000000000004', '40000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000002', '2026-09-13T10:00:00+00:00', 'ONLINE', 'ENABLED', 30, 47, 'PASS', NULL, '{"seed": true}'::jsonb),
  ('50000000-0000-4000-8000-000000000005', '40000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000002', '2026-09-14T10:00:00+00:00', 'OFFLINE', 'ENABLED', 30, 0, 'FAIL', 'Camera is not reachable on the network.', '{"seed": true}'::jsonb),
  ('50000000-0000-4000-8000-000000000006', '40000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000002', '2026-09-15T09:00:00+00:00', 'OFFLINE', 'ENABLED', 30, 0, 'FAIL', 'Camera is not reachable on the network.', '{"seed": true}'::jsonb),
  ('50000000-0000-4000-8000-000000000007', '40000000-0000-4000-8000-00000000000c', '20000000-0000-4000-8000-000000000003', '2026-09-15T09:00:00+00:00', 'ONLINE', 'ENABLED', 30, 36, 'PASS', NULL, '{"seed": true}'::jsonb),
  ('50000000-0000-4000-8000-000000000008', '40000000-0000-4000-8000-00000000000f', '20000000-0000-4000-8000-000000000003', '2026-09-12T10:00:00+00:00', 'ONLINE', 'ENABLED', 30, 40, 'PASS', NULL, '{"seed": true}'::jsonb),
  ('50000000-0000-4000-8000-000000000009', '40000000-0000-4000-8000-00000000000f', '20000000-0000-4000-8000-000000000003', '2026-09-15T09:00:00+00:00', 'ONLINE', 'ENABLED', 5, 38, 'WARNING', 'Retention is 5 day(s), below the 7-day minimum.', '{"seed": true}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 7. Incidents (one open incident per ongoing problem, not per health check)
-- ----------------------------------------------------------------------------
INSERT INTO incidents (id, site_id, camera_id, recorder_id, edge_device_id, type, severity, status, title, description, started_at, acknowledged_at, resolved_at, sla_due_at, resolution) VALUES
  ('60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000008', '30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 'CAMERA_OFFLINE', 'HIGH', 'OPEN', 'Camera "Loading Bay" is offline', 'Camera is not reachable on the network.', '2026-09-14T10:00:00+00:00', NULL, NULL, '2026-09-14T18:00:00+00:00', NULL),
  ('60000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000003', '40000000-0000-4000-8000-00000000000f', '30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000003', 'LOW_RETENTION', 'LOW', 'OPEN', 'Camera "Stock Room" has low storage retention', 'Retention is 5 day(s), below the 7-day minimum.', '2026-09-15T09:00:00+00:00', NULL, NULL, '2026-09-18T09:00:00+00:00', NULL)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 8. Incident events (lifecycle: CREATED, then OBSERVED_AGAIN for the
--    still-ongoing Warehouse incident)
-- ----------------------------------------------------------------------------
INSERT INTO incident_events (id, incident_id, event_type, actor_auth_user_id, timestamp, metadata) VALUES
  ('70000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001', 'CREATED', NULL, '2026-09-14T10:00:00+00:00', '{"failure_reason": "Camera is not reachable on the network."}'::jsonb),
  ('70000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000001', 'OBSERVED_AGAIN', NULL, '2026-09-15T09:00:00+00:00', '{"failure_reason": "Camera is not reachable on the network."}'::jsonb),
  ('70000000-0000-4000-8000-000000000003', '60000000-0000-4000-8000-000000000002', 'CREATED', NULL, '2026-09-15T09:00:00+00:00', '{"failure_reason": "Retention is 5 day(s), below the 7-day minimum."}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 9. Service requests (client-readable, tied to the open incidents)
-- ----------------------------------------------------------------------------
INSERT INTO service_requests (id, site_id, requested_by_client_user_id, incident_id, description, preferred_date, preferred_time_start, preferred_time_end, status, created_at) VALUES
  ('80000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', '1766c34f-a624-4d8b-95dc-690dc682adf0', '60000000-0000-4000-8000-000000000001', 'Please check the offline camera at the loading bay.', NULL, NULL, NULL, 'REQUESTED', '2026-09-14T14:00:00+00:00'),
  ('80000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000003', '1766c34f-a624-4d8b-95dc-690dc682adf0', '60000000-0000-4000-8000-000000000002', 'Please restore required recording retention.', NULL, NULL, NULL, 'REQUESTED', '2026-09-15T09:30:00+00:00')
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 10. AMC contract + SLA policies + contract/site links
-- ----------------------------------------------------------------------------
INSERT INTO amc_contracts (id, organization_id, contract_number, start_date, end_date, status, description) VALUES
  ('90000000-0000-4000-8000-000000000001', 'e92ddce1-cf5e-447c-9c0f-f2c08bdb8bd9', 'AMC-2026-ACME-001', '2026-01-01', '2026-12-31', 'ACTIVE', 'Annual CCTV infrastructure assurance and maintenance contract covering all Bengaluru sites.')
ON CONFLICT (id) DO NOTHING;
INSERT INTO contract_sites (contract_id, site_id) VALUES
  ('90000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001'),
  ('90000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002'),
  ('90000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000003')
ON CONFLICT (contract_id, site_id) DO NOTHING;
INSERT INTO sla_policies (id, contract_id, severity, response_minutes, resolution_minutes) VALUES
  ('a0000000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000001', 'CRITICAL', 30, 240),
  ('a0000000-0000-4000-8000-000000000002', '90000000-0000-4000-8000-000000000001', 'HIGH', 60, 480),
  ('a0000000-0000-4000-8000-000000000003', '90000000-0000-4000-8000-000000000001', 'MEDIUM', 240, 1440),
  ('a0000000-0000-4000-8000-000000000004', '90000000-0000-4000-8000-000000000001', 'LOW', 1440, 4320)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 11. Certificate (one, for a previous completed audit period; no PDF)
-- ----------------------------------------------------------------------------
INSERT INTO certificates (id, contract_id, site_id, certificate_number, period_start, period_end, compliance_score, camera_availability, recording_compliance, retention_compliance, sla_compliance, health_check_count, status, generated_at, verification_token, pdf_path) VALUES
  ('b0000000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'CERT-ACME-BLR-HQ-2026-Q2', '2026-04-01', '2026-06-30', 98.5, 99.2, 98.0, 100.0, 97.5, 540, 'ISSUED', '2026-07-05T09:00:00+00:00', 'vw-cert-b0000000000040008000000000000001', NULL)
ON CONFLICT (id) DO NOTHING;

COMMIT;
