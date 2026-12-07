// search-wines.ts — try it:  node search-wines.ts "something bold for steak"
import { DatabaseSync } from "node:sqlite";
import { embedQuery } from "./embedder.ts";

const DB_PATH = "cella.db";
const VEC1_PATH = "./vec1";

const db = new DatabaseSync(DB_PATH, { readOnly: true, allowExtension: true });
db.loadExtension(VEC1_PATH);

async function searchWines(query: string, k = 5) {
  const vector = await embedQuery(query);
  // In a join vec1 needs K passed explicitly (the second argument).
  return db
    .prepare(
      `SELECT w.id, w.name, w.producer, w.year, w.quantity, v.distance
       FROM wine_vectors(vec1_from_json(?), ?) AS v
       JOIN wines AS w ON w.id = v.rowid
       ORDER BY v.distance`
    )
    .all(JSON.stringify(vector), k);
}

const query = process.argv[2] ?? "something bold for steak";
console.table(await searchWines(query));
