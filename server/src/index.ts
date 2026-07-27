import express from "express";
import multer from "multer";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { classifyRuleBased } from "./classifier/ruleBased.js";
import { buildVerdictFromRuleBased } from "./classifier/verdict.js";
import { enrichVerdict } from "./classifier/llmClassifier.js";
import { loadTaxonomy } from "./taxonomy.js";
import type { ImageInput } from "./classifier/llmClassifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.join(__dirname, "..", "..", "..", "client");

const taxonomy = loadTaxonomy();
const llmEnabled = Boolean(process.env.ANTHROPIC_API_KEY);

const app = express();
app.use(express.json({ limit: "256kb" }));
app.use(express.static(clientDir));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.mimetype)) {
      cb(new Error("Only PNG, JPEG, WEBP, or GIF images are supported."));
      return;
    }
    cb(null, true);
  },
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", llmEnabled, categories: taxonomy.categories.length });
});

app.post("/api/check", async (req, res) => {
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!text) {
    res.status(400).json({ error: "Provide a non-empty 'text' field." });
    return;
  }
  if (text.length > 4000) {
    res.status(400).json({ error: "Message is too long (max 4000 characters)." });
    return;
  }

  const ruleBased = classifyRuleBased(text, taxonomy);
  const fallback = buildVerdictFromRuleBased(ruleBased, taxonomy);

  let verdict = fallback;
  if (llmEnabled) {
    const enriched = await enrichVerdict(text, null, ruleBased, taxonomy);
    if (enriched) verdict = enriched;
  }

  console.log(`[check] category=${verdict.category?.id ?? "none"} risk=${verdict.riskLevel} source=${verdict.source}`);
  res.json(verdict);
});

app.post("/api/check-image", upload.single("image"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "Provide an image file under the 'image' field." });
    return;
  }

  if (!llmEnabled) {
    res.status(200).json({
      riskLevel: "safe",
      language: "en",
      category: null,
      explanation:
        "Screenshot analysis needs an ANTHROPIC_API_KEY configured on this server. Please paste the message text instead for now.",
      redFlags: [],
      recommendedAction:
        "Screenshot analysis needs an ANTHROPIC_API_KEY configured on this server. Please paste the message text instead for now.",
      reportLinks: taxonomy.reportLinks,
      source: "rule-based",
    });
    return;
  }

  const image: ImageInput = {
    mediaType: req.file.mimetype as ImageInput["mediaType"],
    base64: req.file.buffer.toString("base64"),
  };

  const placeholderRuleBased = classifyRuleBased("", taxonomy);
  const verdict = await enrichVerdict(null, image, placeholderRuleBased, taxonomy);

  if (!verdict) {
    res.status(502).json({ error: "Could not analyze the image right now. Please try pasting the text instead." });
    return;
  }

  console.log(`[check-image] category=${verdict.category?.id ?? "none"} risk=${verdict.riskLevel}`);
  res.json(verdict);
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.message);
  res.status(400).json({ error: err.message });
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`Malaysia Scam Shield listening on http://localhost:${port} (LLM enrichment: ${llmEnabled ? "on" : "off"})`);
});
