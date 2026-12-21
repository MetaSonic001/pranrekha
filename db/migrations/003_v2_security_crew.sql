-- v2: authentication, crew workflow, police/fire coordination, family tracking, vitals

ALTER TABLE users ADD COLUMN IF NOT EXISTS pin_hash TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS ambulance_id TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;

-- Unguessable capability token for the public status page (never the incident id)
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS track_token TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS incidents_track_token ON incidents(track_token) WHERE track_token IS NOT NULL;
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS crew_status TEXT;

-- Real OSM police & fire stations (ODbL) used by the police/fire agent
CREATE TABLE IF NOT EXISTS stations (
  id TEXT PRIMARY KEY,
  osm_id TEXT,
  kind TEXT NOT NULL CHECK (kind IN ('police','fire')),
  name TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  source TEXT NOT NULL DEFAULT 'OpenStreetMap'
);

-- Outbound notifications to agencies and family (all SIMULATED channels in the PoC)
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  incident_id TEXT NOT NULL REFERENCES incidents(id),
  kind TEXT NOT NULL CHECK (kind IN ('police','fire','family','nhai_1033')),
  target_id TEXT,
  target_name TEXT NOT NULL,
  eta_min DOUBLE PRECISION,
  channel TEXT NOT NULL DEFAULT 'sim',
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent','acknowledged','failed')),
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  acknowledged_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS notifications_incident ON notifications(incident_id);

-- Crew-recorded vitals; the latest set flows to the receiving hospital as a pre-arrival update
CREATE TABLE IF NOT EXISTS vitals (
  id BIGSERIAL PRIMARY KEY,
  incident_id TEXT NOT NULL REFERENCES incidents(id),
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  recorded_by TEXT NOT NULL,
  gcs INT CHECK (gcs BETWEEN 3 AND 15),
  sbp INT CHECK (sbp BETWEEN 30 AND 300),
  dbp INT CHECK (dbp BETWEEN 10 AND 200),
  pulse INT CHECK (pulse BETWEEN 0 AND 250),
  spo2 INT CHECK (spo2 BETWEEN 30 AND 100),
  rr INT CHECK (rr BETWEEN 0 AND 80),
  notes TEXT
);
CREATE INDEX IF NOT EXISTS vitals_incident ON vitals(incident_id, at);

-- Security audit of authentication and privileged actions
CREATE TABLE IF NOT EXISTS auth_audit (
  id BIGSERIAL PRIMARY KEY,
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  user_id TEXT,
  action TEXT NOT NULL,
  ok BOOLEAN NOT NULL,
  ip TEXT
);

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('rider','bystander','operator','hospital','planner','ambulance_crew','admin'));
