// embed-wines.ts — run once (and again whenever wines change):  node embed-wines.ts
import { DatabaseSync } from "node:sqlite";
import { embedMany } from "./embedder.ts";

const DB_PATH = "cella.db";
const VEC1_PATH = "./vec1"; // path to your compiled vec1 extension (.so / .dylib added automatically)
const BATCH_SIZE = 16;

type Wine = {
  id: number;
  name: string;
  producer: string;
  type: string;
  grapes: string;
  appellation: string;
  region: string;
  country: string;
  description: string;
  tasting_notes: string;
  pairing: string; // body, sweetness and food matches
  ready_to_drink: number; // 0 or 1 — stored for filtering, not embedded
  price_gbp: number; // stored for filtering, not embedded
};

// Only the columns that describe what the wine is like.
// Facts like price and ready-to-drink are stored next to the vector as filters instead.
function wineToText(w: Wine): string {
  return [
    `${w.name} by ${w.producer}.`,
    `${w.type} wine from ${w.appellation}, ${w.region}, ${w.country}.`,
    `Grapes: ${w.grapes}.`,
    w.description,
    `Tasting notes: ${w.tasting_notes}`,
    `Style and food: ${w.pairing}`,
  ].join(" ");
}

const db = new DatabaseSync(DB_PATH, { allowExtension: true });
db.loadExtension(VEC1_PATH);
const wines = db
  .prepare(
    `SELECT id, name, producer, type, grapes, appellation, region, country,
            description, tasting_notes, pairing, ready_to_drink, price_gbp
     FROM wines ORDER BY id`
  )
  .all() as unknown as Wine[];

// 1. Make the vectors, a batch at a time.
const rows: Array<{ wine: Wine; vector: number[] }> = [];
for (let i = 0; i < wines.length; i += BATCH_SIZE) {
  const batch = wines.slice(i, i + BATCH_SIZE);
  const results = await embedMany(batch.map(wineToText));
  batch.forEach((wine, j) => rows.push({ wine, vector: results[j] }));
  console.log(`Embedded ${Math.min(i + BATCH_SIZE, wines.length)}/${wines.length}`);
}

// 2. Save them all in one transaction (wine.id becomes the vec1 rowid).
//    The table is rebuilt each run. type, ready_to_drink and price_gbp are metadata
//    columns, so searches can filter on them before vec1 picks the closest matches.
//    If anything fails, the rollback keeps the previous vectors.
db.exec("BEGIN");
try {
  db.exec(`DROP TABLE IF EXISTS wine_vectors`);
  db.exec(
    `CREATE VIRTUAL TABLE wine_vectors USING vec1(embedding, type, ready_to_drink, price_gbp)`
  );
  const insert = db.prepare(
    `INSERT INTO wine_vectors(rowid, embedding, type, ready_to_drink, price_gbp)
     VALUES (?, vec1_from_json(?), ?, ?, ?)`
  );
  for (const { wine, vector } of rows) {
    insert.run(wine.id, JSON.stringify(vector), wine.type, wine.ready_to_drink, wine.price_gbp);
  }
  db.exec("COMMIT");
} catch (err) {
  db.exec("ROLLBACK");
  throw err;
}

console.log(`Saved ${rows.length} vectors, ${rows[0]?.vector.length} numbers each.`);
db.close();
