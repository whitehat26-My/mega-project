import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyRuleBased, detectLanguage } from "../src/classifier/ruleBased.js";
import { buildVerdictFromRuleBased } from "../src/classifier/verdict.js";
import { loadTaxonomy } from "../src/taxonomy.js";

const taxonomy = loadTaxonomy();

const CASES: { text: string; expectedCategory: string; expectedLanguage: string }[] = [
  {
    text: "Saya pegawai Bank Negara. Anda terlibat jenayah pengubahan wang haram. Sila pindahkan wang ke akaun selamat dan jangan beritahu sesiapa, atau kami keluarkan waran tangkap.",
    expectedCategory: "macau_scam",
    expectedLanguage: "ms",
  },
  {
    text: "Your parcel could not be delivered due to outstanding customs duty. Please pay a small fee to release your parcel: bit.ly/fake-link",
    expectedCategory: "courier_parcel_scam",
    expectedLanguage: "en",
  },
  {
    text: "Maybank Alert: Suspicious login attempt detected on your account. Your account will be suspended. Click here to secure your account and enter your OTP.",
    expectedCategory: "bank_phishing",
    expectedLanguage: "en",
  },
  {
    text: "为继续使用我们的服务，请下载此应用程序以继续，并允许未知来源安装此更新 app.apk",
    expectedCategory: "fake_apk",
    expectedLanguage: "zh",
  },
  {
    text: "Kerja sambilan whatsapp, tugasan mudah komisen tinggi, gaji rm300 sehari. Bayar deposit untuk buka kunci akaun anda.",
    expectedCategory: "job_scam",
    expectedLanguage: "ms",
  },
  {
    text: "எனக்கு அவசர பணம் தேவை, உத்தரவாதமான வருமானம் தரும் முதலீட்டு தளம் இணைப்பு இதோ, பணத்தை இரட்டிப்பாக்குங்கள்.",
    expectedCategory: "investment_romance_scam",
    expectedLanguage: "ta",
  },
  {
    text: "Anda mempunyai saman belum dijelaskan. Selesaikan saman anda segera untuk elak waran tangkap kerana saman dan sebelum disenaraihitamkan.",
    expectedCategory: "jpj_saman_scam",
    expectedLanguage: "ms",
  },
  {
    text: "Anda pemenang cabutan bertuah Shopee. Bayar yuran pemprosesan yang kecil untuk tuntut hadiah anda sekarang.",
    expectedCategory: "prize_lottery_scam",
    expectedLanguage: "ms",
  },
];

test("detects the correct scam category and language for known scam messages", () => {
  for (const c of CASES) {
    const result = classifyRuleBased(c.text, taxonomy);
    assert.equal(result.language, c.expectedLanguage, `language mismatch for: ${c.text}`);
    assert.ok(result.bestCategory, `expected a category match for: ${c.text}`);
    assert.equal(result.bestCategory!.id, c.expectedCategory, `category mismatch for: ${c.text}`);
    assert.ok(result.score >= 2, `expected strong match (score>=2) for: ${c.text}, got ${result.score}`);
  }
});

test("does not flag benign, everyday messages as scams", () => {
  const benign = [
    "Hi mum, I'll be home for dinner at 7pm today, don't need to cook for me.",
    "Boss, meeting esok pukul 10 pagi di pejabat, jangan lupa bawa laptop.",
    "今天晚上一起吃饭吗？我六点下班。",
    "நாளை காலை 9 மணிக்கு பள்ளிக்கு வருகிறேன்.",
  ];
  for (const text of benign) {
    const result = classifyRuleBased(text, taxonomy);
    const verdict = buildVerdictFromRuleBased(result, taxonomy);
    assert.equal(verdict.riskLevel, "safe", `expected "safe" for benign message: ${text}`);
  }
});

test("buildVerdictFromRuleBased produces a scam verdict with matched red flags and action text", () => {
  const text = "Your account will be suspended, click here to secure your account, enter your otp, unusual activity detected on your account.";
  const result = classifyRuleBased(text, taxonomy);
  const verdict = buildVerdictFromRuleBased(result, taxonomy);
  assert.equal(verdict.riskLevel, "scam");
  assert.equal(verdict.category?.id, "bank_phishing");
  assert.ok(verdict.redFlags.length >= 2);
  assert.ok(verdict.recommendedAction.length > 0);
  assert.equal(verdict.reportLinks.nsrcPhone, "997");
});

test("falls back to a generic caution when a message hits multiple scam signal groups but no named category", () => {
  const text = "URGENT: verify immediately, click this link and provide your bank account details within 24 hours or your service will be terminated.";
  const result = classifyRuleBased(text, taxonomy);
  assert.equal(result.bestCategory, null, "should not match any specific named category");
  const verdict = buildVerdictFromRuleBased(result, taxonomy);
  assert.equal(verdict.riskLevel, "caution");
  assert.equal(verdict.category, null);
  assert.ok(verdict.redFlags.length >= 2);
});

test("does not raise a generic caution for messages hitting only one signal group", () => {
  const text = "Please transfer money to me later, I'll explain when we meet.";
  const result = classifyRuleBased(text, taxonomy);
  const verdict = buildVerdictFromRuleBased(result, taxonomy);
  assert.equal(verdict.riskLevel, "safe");
});

test("detectLanguage recognizes en/ms/zh/ta", () => {
  assert.equal(detectLanguage("Hello, how are you today?"), "en");
  assert.equal(detectLanguage("Selamat pagi, anda sihat?"), "ms");
  assert.equal(detectLanguage("你好，你今天怎么样？"), "zh");
  assert.equal(detectLanguage("வணக்கம், நீங்கள் எப்படி இருக்கிறீர்கள்?"), "ta");
});
