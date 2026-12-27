-- Google place ids may be stored indefinitely; nothing else from Google is kept.
CREATE TABLE IF NOT EXISTS google_places (
  osm TEXT PRIMARY KEY, place TEXT NOT NULL, checked INTEGER NOT NULL
);
