// embedder.ts — loads the embedding model once and turns text into vectors.
import { pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";

// voyage-4-nano, run locally. The q8 file is ~420 MB and is downloaded on first use.
// If you change MODEL or DIMENSIONS, run embed-wines.ts again so all vectors match.
export const MODEL = "onnx-community/voyage-4-nano-ONNX";
export const DIMENSIONS = 512; // voyage-4-nano supports 2048, 1024, 512 or 256

// Voyage expects different prompts for what's stored and what's searched for.
const DOCUMENT_PREFIX = "Represent the document for retrieval: ";
const QUERY_PREFIX = "Represent the query for retrieving supporting documents: ";

let extractor: Promise<FeatureExtractionPipeline> | undefined;

function getExtractor() {
  // Only load the model the first time it's needed, then reuse it.
  extractor ??= pipeline("feature-extraction", MODEL, { dtype: "q8" }) as Promise<FeatureExtractionPipeline>;
  return extractor;
}

// Keep the first DIMENSIONS numbers and rescale them back to length 1.
function shorten(vector: number[]): number[] {
  const short = vector.slice(0, DIMENSIONS);
  const length = Math.hypot(...short);
  return short.map((x) => x / length);
}

async function embed(texts: string[]): Promise<number[][]> {
  const run = await getExtractor();
  const out = await run(texts, { pooling: "mean", normalize: true });
  return (out.tolist() as number[][]).map(shorten);
}

// Turn several wine descriptions into vectors in one go (one vector per text).
export function embedMany(texts: string[]): Promise<number[][]> {
  return embed(texts.map((t) => DOCUMENT_PREFIX + t));
}

// Turn what the user typed into a single vector for searching.
export async function embedQuery(query: string): Promise<number[]> {
  const [vector] = await embed([QUERY_PREFIX + query]);
  return vector;
}
