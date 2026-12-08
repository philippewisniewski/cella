// search-wines.ts — try it:  node search-wines.ts "something bold for steak" [type]
//   type is optional: red, white, rosé, sparkling, fortified or dessert
import { DatabaseSync } from "node:sqlite";
import { embedQuery } from "./embedder.ts";

const DB_PATH = "cella.db";
const VEC1_PATH = "./vec1";

const db = new DatabaseSync(DB_PATH, { readOnly: true, allowExtension: true });
db.loadExtension(VEC1_PATH);

async function searchWines(query: string, type?: string, k = 5) {
  const vector = await embedQuery(query);
  // vec1 applies a WHERE on its metadata column (type) before picking the top K,
  // so filtering still returns K matches. Only add it when a type was given.
  const filter = type ? "WHERE v.type = ?" : "";
  const params = type ? [JSON.stringify(vector), k, type] : [JSON.stringify(vector), k];
  // In a join vec1 needs K passed explicitly (the second argument).
  return db
    .prepare(
      `SELECT w.id, w.name, w.producer, w.type, w.year, w.quantity, v.distance
       FROM wine_vectors(vec1_from_json(?), ?) AS v
       JOIN wines AS w ON w.id = v.rowid
       ${filter}
       ORDER BY v.distance`
    )
    .all(...params);
}

const query = process.argv[2] ?? "something bold for steak";
const type = process.argv[3];
console.table(await searchWines(query, type));
