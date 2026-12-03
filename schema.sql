-- Cella wine cellar: schema
-- Build: rm -f cella.db && sqlite3 cella.db ".read build.sql"

PRAGMA foreign_keys = ON;

-- Location hierarchy: country -> region -> appellation
CREATE TABLE countries (
  id   INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE regions (
  id         INTEGER PRIMARY KEY,
  country_id INTEGER NOT NULL REFERENCES countries(id),
  name       TEXT NOT NULL,
  UNIQUE (country_id, name)
);

CREATE TABLE appellations (
  id        INTEGER PRIMARY KEY,
  region_id INTEGER NOT NULL REFERENCES regions(id),
  name      TEXT NOT NULL,
  UNIQUE (region_id, name)
);

CREATE TABLE producers (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE,
  country_id INTEGER NOT NULL REFERENCES countries(id),
  address    TEXT
);

CREATE TABLE grapes (
  id   INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE wines (
  id                 INTEGER PRIMARY KEY,          -- also the vec1 rowid later
  slug               TEXT NOT NULL UNIQUE,         -- old text id, e.g. fr-margaux-2015
  name               TEXT NOT NULL,
  producer_id        INTEGER NOT NULL REFERENCES producers(id),
  appellation_id     INTEGER NOT NULL REFERENCES appellations(id),
  type               TEXT NOT NULL
                     CHECK (type IN ('red','white','rosé','sparkling','fortified','dessert')),
  year               INTEGER NOT NULL,
  quantity           INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  description        TEXT NOT NULL DEFAULT '',
  tasting_notes      TEXT NOT NULL DEFAULT '',
  score              INTEGER CHECK (score BETWEEN 0 AND 100),
  price_pence        INTEGER NOT NULL CHECK (price_pence >= 0),   -- GBP per bottle x 100
  alcoholic_strength REAL NOT NULL,                               -- ABV %
  bottle_volume_ml   INTEGER NOT NULL DEFAULT 750,
  contains_sulphites INTEGER NOT NULL DEFAULT 1 CHECK (contains_sulphites IN (0,1)),
  ready_to_drink     INTEGER NOT NULL DEFAULT 0 CHECK (ready_to_drink IN (0,1)),
  created_at         TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at         TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Grapes in a wine; position keeps blend order (0 = dominant)
CREATE TABLE wine_grapes (
  wine_id  INTEGER NOT NULL REFERENCES wines(id) ON DELETE CASCADE,
  grape_id INTEGER NOT NULL REFERENCES grapes(id),
  position INTEGER NOT NULL,
  PRIMARY KEY (wine_id, grape_id)
);

CREATE INDEX wines_producer_idx    ON wines(producer_id);
CREATE INDEX wines_appellation_idx ON wines(appellation_id);
CREATE INDEX wines_type_idx        ON wines(type);
CREATE INDEX wine_grapes_grape_idx ON wine_grapes(grape_id);

-- One flat row per wine: the easiest thing to query from the console
CREATE VIEW wine_details AS
SELECT w.id, w.slug, w.name, p.name AS producer, w.type, w.year, w.quantity,
       w.score, w.price_pence / 100.0 AS price_gbp, w.alcoholic_strength,
       w.bottle_volume_ml, w.contains_sulphites, w.ready_to_drink,
       a.name AS appellation, r.name AS region, c.name AS country, p.address,
       (SELECT group_concat(name, ', ') FROM
          (SELECT g.name FROM wine_grapes wg JOIN grapes g ON g.id = wg.grape_id
           WHERE wg.wine_id = w.id ORDER BY wg.position)) AS grapes,
       w.description, w.tasting_notes
FROM wines w
JOIN producers p    ON p.id = w.producer_id
JOIN appellations a ON a.id = w.appellation_id
JOIN regions r      ON r.id = a.region_id
JOIN countries c    ON c.id = r.country_id;

-- Bookkeeping for the later vec1 embedding step
CREATE TABLE wine_embeddings_meta (
  wine_id     INTEGER PRIMARY KEY REFERENCES wines(id) ON DELETE CASCADE,
  model       TEXT NOT NULL,      -- e.g. 'voyage-4-nano'
  dims        INTEGER NOT NULL,   -- e.g. 512
  text_hash   TEXT NOT NULL,      -- hash of the embedded text; re-embed when it changes
  embedded_at TEXT NOT NULL DEFAULT (datetime('now'))
);
