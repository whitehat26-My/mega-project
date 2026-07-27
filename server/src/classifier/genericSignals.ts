import type { GenericSignalResult, Language, MatchedRedFlag } from "../types.js";

/**
 * Broadens detection beyond the named taxonomy categories: a message that
 * doesn't match any specific known scam script can still be caught if it
 * combines signals from at least two of these groups (urgency + a money/
 * banking ask + pressure to act via a link or in secret is how almost every
 * scam works, regardless of the specific story being told).
 */
export const GENERIC_SIGNAL_GROUPS: Record<string, Record<Language, string[]>> = {
  urgency: {
    en: ["act now", "immediately", "urgent action required", "last warning", "expire today", "within 24 hours", "before you get blacklisted", "final notice"],
    ms: ["bertindak sekarang", "segera bertindak", "amaran terakhir", "tamat tempoh hari ini", "dalam masa 24 jam", "sebelum disenaraihitamkan", "notis akhir"],
    zh: ["立即行动", "最后警告", "今天到期", "24小时内", "最终通知"],
    ta: ["இப்போதே செயல்படு", "இறுதி எச்சரிக்கை", "இன்று காலாவதி", "24 மணி நேரத்திற்குள்"],
  },
  money: {
    en: ["bank account", "transfer money", "pay now", "processing fee", "claim your prize", "deposit required", "credit card number"],
    ms: ["akaun bank", "pindahkan wang", "bayar sekarang", "yuran pemprosesan", "tuntut hadiah anda", "deposit diperlukan", "nombor kad kredit"],
    zh: ["银行账户", "转账", "立即付款", "手续费", "领取奖品", "需要押金", "信用卡号"],
    ta: ["வங்கிக் கணக்கு", "பணம் அனுப்பு", "இப்போது செலுத்து", "செயலாக்க கட்டணம்", "பரிசு பெறவும்", "டெபாசிட் தேவை"],
  },
  pressure: {
    en: ["click this link", "click here now", "do not tell anyone", "keep this confidential", "verify immediately", "confirm your details now", "this is not a scam"],
    ms: ["klik pautan ini", "klik sekarang", "jangan beritahu sesiapa", "rahsiakan ini", "sahkan segera", "sahkan butiran anda sekarang", "ini bukan scam"],
    zh: ["点击此链接", "立即点击", "不要告诉任何人", "请保密", "立即验证", "这不是骗局"],
    ta: ["இந்த இணைப்பைக் கிளிக் செய்யவும்", "இப்போது கிளிக் செய்யவும்", "யாரிடமும் சொல்ல வேண்டாம்", "இது மோசடி அல்ல"],
  },
};

export function matchGenericSignals(text: string): GenericSignalResult {
  const normalized = text.toLowerCase();
  const groupsMatched: string[] = [];
  const matches: MatchedRedFlag[] = [];

  for (const [group, byLanguage] of Object.entries(GENERIC_SIGNAL_GROUPS)) {
    let hitInGroup = false;
    for (const [lang, phrases] of Object.entries(byLanguage) as [Language, string[]][]) {
      const haystack = lang === "zh" || lang === "ta" ? text : normalized;
      for (const phrase of phrases) {
        if (haystack.includes(phrase)) {
          matches.push({ phrase, language: lang });
          hitInGroup = true;
        }
      }
    }
    if (hitInGroup) groupsMatched.push(group);
  }

  return { groupsMatched, matches };
}
