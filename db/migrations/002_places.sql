-- Small local gazetteer for the Location agent (towns, chhaks, landmarks on the Ganjam corridors)
CREATE TABLE IF NOT EXISTS places (
  name TEXT PRIMARY KEY,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  kind TEXT NOT NULL DEFAULT 'place',
  source TEXT NOT NULL DEFAULT 'osm'
);
