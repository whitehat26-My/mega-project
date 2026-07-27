import type { Language, RiskLevel, RuleBasedResult, Taxonomy, Verdict } from "../types.js";
import { matchGenericSignals } from "./genericSignals.js";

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

const GENERIC_CAUTION_EXPLANATION: Record<Language, string> = {
  en: "This doesn't match a specific known scam script, but it combines common scam warning signs (urgency, a money/banking request, and pressure to act via a link or in secret) — the same pattern almost every scam uses, regardless of the story.",
  ms: "Ini tidak sepadan dengan skrip scam tertentu yang diketahui, tetapi ia menggabungkan tanda amaran scam yang biasa (segera, permintaan wang/bank, dan tekanan untuk bertindak melalui pautan atau secara rahsia) — corak yang sama digunakan oleh hampir semua scam, tidak kira ceritanya.",
  zh: "这不完全匹配某个已知的诈骗剧本，但它同时具备常见的诈骗警讯（紧迫感、金钱/银行要求，以及透过链接或秘密方式施压）——几乎所有诈骗都遵循这种模式，无论编造什么故事。",
  ta: "இது ஒரு குறிப்பிட்ட அறியப்பட்ட மோசடி காட்சிக்கு பொருந்தவில்லை, ஆனால் இது பொதுவான மோசடி எச்சரிக்கை அறிகுறிகளை (அவசரம், பணம்/வங்கி கோரிக்கை, மற்றும் இணைப்பு அல்லது ரகசியமாக செயல்பட அழுத்தம்) இணைக்கிறது — கதை எதுவாக இருந்தாலும் கிட்டத்தட்ட எல்லா மோசடிகளும் இதே முறையைப் பயன்படுத்துகின்றன."
};

const GENERIC_CAUTION_ACTION: Record<Language, string> = {
  en: "Don't click any link, don't transfer money, and don't share an OTP or password based on this message. Verify independently through the organisation's official app or hotline before doing anything.",
  ms: "Jangan klik sebarang pautan, jangan pindah wang, dan jangan kongsi OTP atau kata laluan berdasarkan mesej ini. Sahkan secara bebas melalui aplikasi atau talian rasmi organisasi berkenaan sebelum bertindak.",
  zh: "不要点击任何链接，不要转账，也不要根据这条消息分享验证码或密码。请先通过该机构的官方应用程序或热线独立核实，再采取任何行动。",
  ta: "இந்த செய்தியின் அடிப்படையில் எந்த இணைப்பையும் கிளிக் செய்யாதீர்கள், பணம் அனுப்பாதீர்கள், OTP அல்லது கடவுச்சொல்லைப் பகிராதீர்கள். எதுவும் செய்யும் முன் நிறுவனத்தின் அதிகாரப்பூர்வ ஆப் அல்லது ஹாட்லைன் மூலம் சுயாதீனமாக சரிபார்க்கவும்."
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
    if (result.genericSignals.groupsMatched.length >= 2) {
      return {
        riskLevel: "caution",
        language,
        category: null,
        explanation: GENERIC_CAUTION_EXPLANATION[language],
        redFlags: result.genericSignals.matches.map((m) => m.phrase),
        recommendedAction: GENERIC_CAUTION_ACTION[language],
        reportLinks: taxonomy.reportLinks,
        source: "rule-based",
      };
    }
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
