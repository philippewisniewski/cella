// search-wines.ts — try it:
//   node search-wines.ts "something bold for steak"
//   node search-wines.ts "fruity and easy" --type red --ready --max-price 100
// Options (all optional):
//   --type <t>         red, white, rosé, sparkling, fortified or dessert
//   --ready            only wines that are ready to drink
//   --max-price <£>    only wines at or under this price per bottle
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { parseArgs } from "node:util";
import { embedQuery } from "./embedder.ts";

const DB_PATH = "cella.db";
const VEC1_PATH = "./vec1";

const db = new DatabaseSync(DB_PATH, { readOnly: true, allowExtension: true });
db.loadExtension(VEC1_PATH);

type Filters = { type?: string; ready?: boolean; maxPrice?: number };

async function searchWines(query: string, filters: Filters = {}, k = 5) {
  const vector = await embedQuery(query);

  // Filters on vec1's metadata columns, joined with AND, are applied by vec1
  // before it picks the top K, so a filtered search still returns K matches.
  const where: string[] = [];
  const params: SQLInputValue[] = [JSON.stringify(vector), k];
  if (filters.type) {
    where.push("v.type = ?");
    params.push(filters.type);
  }
  if (filters.ready) where.push("v.ready_to_drink = 1");
  if (filters.maxPrice !== undefined) {
    where.push("v.price_gbp <= ?");
    params.push(filters.maxPrice);
  }

  // In a join vec1 needs K passed explicitly (the second argument).
  return db
    .prepare(
      `SELECT w.id, w.name, w.producer, w.type, w.year, w.price_gbp, w.ready_to_drink, v.distance
       FROM wine_vectors(vec1_from_json(?), ?) AS v
       JOIN wines AS w ON w.id = v.rowid
       ${where.length ? "WHERE " + where.join(" AND ") : ""}
       ORDER BY v.distance`
    )
    .all(...params);
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    type: { type: "string" },
    ready: { type: "boolean" },
    "max-price": { type: "string" },
  },
});

const query = positionals[0] ?? "something bold for steak";
const maxPrice = values["max-price"] === undefined ? undefined : Number(values["max-price"]);
if (maxPrice !== undefined && Number.isNaN(maxPrice)) {
  throw new Error(`--max-price must be a number, got "${values["max-price"]}"`);
}

console.table(await searchWines(query, { type: values.type, ready: values.ready, maxPrice }));
