import type { Language, RiskLevel, RuleBasedResult, Taxonomy, Verdict } from "../types.js";

const SAFE_MESSAGE: Record<Language, string> = {
  en: "No known scam pattern was detected in this message. Still, always be cautious with links, OTPs, and requests for money.",
  ms: "Tiada corak scam yang diketahui dikesan dalam mesej ini. Namun, sentiasa berhati-hati dengan pautan, OTP, dan permintaan wang.",
  zh: "此消息中未检测到已知的诈骗模式。但仍需对链接、验证码和金钱要求保持警惕。",
  ta: "இந்த செய்தியில் அறியப்பட்ட மோசடி முறை எதுவும் கண்டறியப்படவில்லை. இருப்பினும் இணைப்புகள், OTP, பண கோரிக்கைகள் குறித்து எப்போதும் எச்சரிக்கையாக இருங்கள்."
};

const CAUTION_PREFIX: Record<Language, string> = {
  en: "This message shares some traits with a known scam pattern, but the match isn't strong. Possibly related to: ",
  ms: "Mesej ini mempunyai persamaan dengan corak scam yang diketahui, tetapi padanannya tidak kuat. Mungkin berkaitan dengan: ",
  zh: "此消息与已知的诈骗模式有一些相似之处，但匹配度不高。可能与以下类型有关：",
  ta: "இந்த செய்தி அறியப்பட்ட மோசடி முறையுடன் சில ஒற்றுமைகளைக் கொண்டுள்ளது, ஆனால் பொருத்தம் வலுவாக இல்லை. இது தொடர்பாக இருக்கலாம்: "
};

const SCAM_PREFIX: Record<Language, string> = {
  en: "This message strongly matches a known scam pattern: ",
  ms: "Mesej ini sangat sepadan dengan corak scam yang diketahui: ",
  zh: "此消息与已知的诈骗模式高度吻合：",
  ta: "இந்த செய்தி அறியப்பட்ட மோசடி முறையுடன் அதிகமாக பொருந்துகிறது: "
};

function riskLevelFromScore(score: number): RiskLevel {
  if (score >= 2) return "scam";
  if (score === 1) return "caution";
  return "safe";
}

export function buildVerdictFromRuleBased(result: RuleBasedResult, taxonomy: Taxonomy): Verdict {
  const riskLevel = riskLevelFromScore(result.score);
  const { language } = result;

  if (riskLevel === "safe" || !result.bestCategory) {
    return {
      riskLevel: "safe",
      language,
      category: null,
      explanation: SAFE_MESSAGE[language],
      redFlags: [],
      recommendedAction: SAFE_MESSAGE[language],
      reportLinks: taxonomy.reportLinks,
      source: "rule-based",
    };
  }

  const category = result.bestCategory;
  const prefix = riskLevel === "scam" ? SCAM_PREFIX[language] : CAUTION_PREFIX[language];

  return {
    riskLevel,
    language,
    category: { id: category.id, name: category.name[language] },
    explanation: `${prefix}${category.name[language]}. ${category.description[language]}`,
    redFlags: result.matchedRedFlags.map((m) => m.phrase),
    recommendedAction: category.recommendedAction[language],
    reportLinks: taxonomy.reportLinks,
    source: "rule-based",
  };
}
