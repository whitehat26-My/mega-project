import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import type { Taxonomy } from "./types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const taxonomyPath = path.join(__dirname, "..", "data", "scam-taxonomy.json");

export function loadTaxonomy(): Taxonomy {
  const raw = readFileSync(taxonomyPath, "utf-8");
  return JSON.parse(raw) as Taxonomy;
}
