# VigiWatch Edge Agent

A local process that runs inside a customer's network to talk to CCTV/DVR/NVR
hardware and report normalized, vendor-independent health data to the
VigiWatch cloud application. This codebase is intentionally separate from the
Next.js web app — it is deployed and run on-premise, not in the browser or in
the cloud app's server runtime.

## What it does

Each health-check cycle follows the production architecture end to end:

```
Customer LAN
    -> Edge Agent (reads the configured recorder + its cameras from Supabase)
    -> Health Engine (talks to the recorder via a vendor adapter)
    -> Normalized health result (PASS / FAIL / WARNING per camera)
    -> Supabase (health_checks row, camera state update, incident create/update/resolve)
```

Concretely, one cycle:

1. Looks up the `edge_devices` row matching `EDGE_DEVICE_ID`.
2. Looks up the `recorders` row configured for that edge device.
3. Resolves the recorder's adapter by its `driver_type` column (only
   `"simulator"` is implemented so far — see below).
4. Calls `testConnection()` / `getRecorderHealth()` / `getStorageHealth()` on
   the adapter and updates the `recorders` row's `status`.
5. Calls `getCameras()` and `getRetention()` on the adapter, and matches each
   discovered camera against the existing `cameras` rows for that recorder by
   `channel_number`. Cameras with no matching DB row are logged and skipped —
   the agent never creates recorder/camera/site rows itself.
6. For each matched camera, calls `getCameraHealth(channel)`, evaluates it
   (offline > no video signal > recording disabled > low retention, in that
   priority order), inserts a `health_checks` row, and updates the camera's
   `connectivity_status` / `recording_status` / `retention_days` /
   `last_seen_at`.
7. Reconciles `incidents`: creates one when a failure starts, updates
   (touches + logs an `incident_events` row) it if the same failure persists
   on the next cycle instead of creating a duplicate, and resolves it once the
   camera passes again.

No table/column outside the existing schema is touched, and no rows in
`sites` / `edge_devices` / `recorders` / `cameras` are ever created by this
agent — those must already exist (provisioned through VigiWatch, not by this
process).

## How the simulator works

`src/adapters/simulator/` is a `RecorderAdapter` implementation that returns
deterministic fixture data instead of calling real hardware — no Hikvision/
Dahua/Uniview/ONVIF APIs are implemented yet (those folders under
`src/adapters/` are still placeholders).

The fixture lives in `src/adapters/simulator/state.ts` as a plain array,
deliberately seeded so a fresh run exercises every supported incident type:

| Channel | Camera          | Scenario                        |
| ------- | --------------- | -------------------------------- |
| 1       | Front Entrance  | Healthy (PASS)                   |
| 2       | Loading Dock    | Recording disabled               |
| 3       | Warehouse Floor | Offline                          |
| 4       | Parking Lot     | Low retention (3 days)           |
| 5       | Server Room     | Online but no video signal       |

Edit that array directly to try other scenarios, or set
`SIMULATOR_FORCE_ALL_ONLINE=true` to make every camera report healthy on the
next run (useful for exercising the incident-resolution path without editing
code).

To point a recorder at the simulator, set its `driver_type` column to
`"simulator"` in Supabase.

## Required environment variables

Copy `.env.example` to `.env` and fill in:

| Variable                    | Description                                                              |
| ---------------------------- | -------------------------------------------------------------------------- |
| `SUPABASE_URL`               | Same Supabase project as the web app.                                    |
| `SUPABASE_SERVICE_ROLE_KEY`  | Service-role key — this agent is trusted infrastructure. Never expose it to browser/client code or commit it. |
| `EDGE_DEVICE_ID`             | Must match an existing `edge_devices.device_identifier` row.             |
| `CHECK_INTERVAL_MINUTES`     | Optional, defaults to `15`. Used by the continuous scheduler.            |

## Running it

```bash
npm install

# One health-check cycle, then exit (exit code 1 on failure):
npm run check

# Continuous monitoring — runs a cycle immediately, then every
# CHECK_INTERVAL_MINUTES:
npm run dev

# Type-check / production build / run compiled build:
npm run typecheck
npm run build
npm start
```

`npm run check` requires at least one `edge_devices` row (matching
`EDGE_DEVICE_ID`) with a linked `recorders` row (`driver_type = "simulator"`)
and at least one `cameras` row for that recorder already present in Supabase
— this agent reads that configuration, it does not create it.

## Logging

All logs are structured JSON lines on stdout/stderr (`agent.startup`,
`health_check.*`, `recorder_check.*`, `camera_check.*`, `incident.*`,
`supabase.*_failed`). Any log metadata key containing `key`, `token`,
`password`, `secret`, or `credential` is automatically redacted.

## Architecture rules

1. Vendor-specific CCTV/DVR/NVR API logic lives **only** here, never in the
   Next.js app.
2. The cloud application only ever receives normalized, vendor-independent
   health data from this agent — never raw vendor payloads.
3. Local recorder credentials and the Supabase service-role key must never be
   exposed to browser/client code.
4. This agent reads its configured recorder/cameras from Supabase and writes
   health results back — it never creates site/recorder/camera rows, and
   never invents columns outside the existing schema.
