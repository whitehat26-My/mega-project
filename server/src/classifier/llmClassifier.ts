import Anthropic from "@anthropic-ai/sdk";
import type { RiskLevel, RuleBasedResult, Taxonomy, Verdict } from "../types.js";

const VERDICT_TOOL = {
  name: "report_verdict",
  description: "Report the scam-detection verdict for a message a Malaysian user received.",
  input_schema: {
    type: "object" as const,
    properties: {
      riskLevel: { type: "string", enum: ["safe", "caution", "scam"] },
      categoryId: {
        type: "string",
        description: "id of the matched taxonomy category, or empty string if none matches",
      },
      explanation: {
        type: "string",
        description: "Plain-language explanation, written in the SAME language/script the input message was written in.",
      },
      redFlags: {
        type: "array",
        items: { type: "string" },
        description: "Specific red-flag phrases or traits found in the message, in the same language as the message.",
      },
      recommendedAction: {
        type: "string",
        description: "Plain-language recommended action for the user, in the same language as the message.",
      },
    },
    required: ["riskLevel", "categoryId", "explanation", "redFlags", "recommendedAction"],
  },
};

export interface ImageInput {
  mediaType: "image/png" | "image/jpeg" | "image/webp" | "image/gif";
  base64: string;
}

function isEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export async function enrichVerdict(
  text: string | null,
  image: ImageInput | null,
  ruleBased: RuleBasedResult,
  taxonomy: Taxonomy
): Promise<Verdict | null> {
  if (!isEnabled()) return null;

  try {
    const client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
      baseURL: process.env.ANTHROPIC_BASE_URL || undefined,
    });

    const taxonomySummary = taxonomy.categories
      .map((c) => `- ${c.id}: ${c.description.en}`)
      .join("\n");

    const content: Anthropic.MessageParam["content"] = [];
    if (image) {
      content.push({
        type: "image",
        source: { type: "base64", media_type: image.mediaType, data: image.base64 },
      });
    }
    content.push({
      type: "text",
      text:
        `A Malaysian user received this message${image ? " (shown in the screenshot above)" : ""}` +
        (text ? `:\n\n"""${text}"""` : ".") +
        `\n\nKnown Malaysian scam categories:\n${taxonomySummary}\n\n` +
        `An offline keyword scan suggested: ${ruleBased.bestCategory ? ruleBased.bestCategory.id : "no clear match"} ` +
        `(match strength ${ruleBased.score}). Form your own independent judgement rather than just trusting that hint. ` +
        `Call report_verdict with your verdict, responding in the same language/script the message was written in.`,
    });

    const response = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5",
      max_tokens: 1024,
      tools: [VERDICT_TOOL],
      tool_choice: { type: "tool", name: "report_verdict" },
      messages: [{ role: "user", content }],
    });

    const toolUse = response.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
    );
    if (!toolUse) return null;

    const input = toolUse.input as {
      riskLevel: RiskLevel;
      categoryId: string;
      explanation: string;
      redFlags: string[];
      recommendedAction: string;
    };

    const matchedCategory = taxonomy.categories.find((c) => c.id === input.categoryId) ?? null;

    return {
      riskLevel: input.riskLevel,
      language: ruleBased.language,
      category: matchedCategory
        ? { id: matchedCategory.id, name: matchedCategory.name[ruleBased.language] }
        : null,
      explanation: input.explanation,
      redFlags: input.redFlags,
      recommendedAction: input.recommendedAction,
      reportLinks: taxonomy.reportLinks,
      source: "llm-enriched",
    };
  } catch (err) {
    console.error("LLM enrichment failed, falling back to rule-based verdict:", err);
    return null;
  }
}
