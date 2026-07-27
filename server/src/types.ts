export type Language = "en" | "ms" | "zh" | "ta";

export type RiskLevel = "safe" | "caution" | "scam";

export interface TaxonomyCategory {
  id: string;
  name: Record<Language, string>;
  description: Record<Language, string>;
  redFlags: Record<Language, string[]>;
  recommendedAction: Record<Language, string>;
}

export interface Taxonomy {
  version: string;
  sources: string[];
  reportLinks: { nsrcPhone: string; semakMule: string };
  categories: TaxonomyCategory[];
}

export interface MatchedRedFlag {
  phrase: string;
  language: Language;
}

export interface GenericSignalResult {
  groupsMatched: string[];
  matches: MatchedRedFlag[];
}

export interface RuleBasedResult {
  language: Language;
  bestCategory: TaxonomyCategory | null;
  score: number;
  matchedRedFlags: MatchedRedFlag[];
  allScores: { categoryId: string; score: number }[];
  genericSignals: GenericSignalResult;
}

export interface Verdict {
  riskLevel: RiskLevel;
  language: Language;
  category: { id: string; name: string } | null;
  explanation: string;
  redFlags: string[];
  recommendedAction: string;
  reportLinks: { nsrcPhone: string; semakMule: string };
  source: "rule-based" | "llm-enriched";
}
