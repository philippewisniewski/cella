// embedder.ts — loads the embedding model once and turns text into vectors.
import { pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";

// Start with MiniLM. To switch to Voyage nano later:
//   1. change MODEL to "onnx-community/voyage-4-nano-ONNX"
//   2. set QUERY_PREFIX to "Represent the query for retrieving supporting documents: "
//   3. drop and recreate the wine_vectors table, then run embed-wines.ts again
export const MODEL = "onnx-community/all-MiniLM-L6-v2-ONNX";
export const QUERY_PREFIX = "";

let extractor: Promise<FeatureExtractionPipeline> | undefined;

function getExtractor() {
  // Only load the model the first time it's needed, then reuse it.
  extractor ??= pipeline("feature-extraction", MODEL) as Promise<FeatureExtractionPipeline>;
  return extractor;
}

// Turn several texts into vectors in one go (one vector per text).
export async function embedMany(texts: string[]): Promise<number[][]> {
  const embed = await getExtractor();
  const out = await embed(texts, { pooling: "mean", normalize: true });
  return out.tolist() as number[][];
}

// Turn what the user typed into a single vector for searching.
export async function embedQuery(query: string): Promise<number[]> {
  const [vector] = await embedMany([QUERY_PREFIX + query]);
  return vector;
}
