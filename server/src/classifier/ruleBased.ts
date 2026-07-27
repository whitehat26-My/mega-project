import type { Language, MatchedRedFlag, RuleBasedResult, Taxonomy } from "../types.js";
import { matchGenericSignals } from "./genericSignals.js";

const BM_MARKERS = [
  "anda", "saya", "sila", "jangan", "akaun", "pautan", "bayar", "wang",
  "tolong", "klik", "segera", "sekarang", "kena", "duit", "lah", "boleh",
];

export function detectLanguage(text: string): Language {
  if (/[一-鿿]/.test(text)) return "zh";
  if (/[஀-௿]/.test(text)) return "ta";
  const lower = text.toLowerCase();
  const bmHits = BM_MARKERS.filter((word) => lower.includes(word)).length;
  if (bmHits >= 1) return "ms";
  return "en";
}

const ALL_LANGUAGES: Language[] = ["en", "ms", "zh", "ta"];

export function classifyRuleBased(text: string, taxonomy: Taxonomy): RuleBasedResult {
  const language = detectLanguage(text);
  const normalized = text.toLowerCase();

  const allScores: { categoryId: string; score: number }[] = [];
  let bestCategory: Taxonomy["categories"][number] | null = null;
  let bestScore = 0;
  let bestMatches: MatchedRedFlag[] = [];

  for (const category of taxonomy.categories) {
    const matches: MatchedRedFlag[] = [];
    for (const lang of ALL_LANGUAGES) {
      const phrases = category.redFlags[lang] ?? [];
      for (const phrase of phrases) {
        const haystack = lang === "zh" || lang === "ta" ? text : normalized;
        if (haystack.includes(phrase)) {
          matches.push({ phrase, language: lang });
        }
      }
    }
    allScores.push({ categoryId: category.id, score: matches.length });
    if (matches.length > bestScore) {
      bestScore = matches.length;
      bestCategory = category;
      bestMatches = matches;
    }
  }

  return {
    language,
    bestCategory,
    score: bestScore,
    matchedRedFlags: bestMatches,
    allScores,
    genericSignals: matchGenericSignals(text),
  };
}
