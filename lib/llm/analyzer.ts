import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { z } from "zod";
import type { DiffFile } from "@/lib/github/client";

const findingSchema = z.object({
  type: z.enum(["BUG", "SECURITY", "CODE_QUALITY", "PERFORMANCE"]),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  filePath: z.string().min(1),
  lineNumber: z.number().int().positive(),
  title: z.string().min(1),
  explanation: z.string().min(1),
  suggestedFix: z.string().optional()
});

const analysisSchema = z.object({
  findings: z.array(findingSchema)
});

export type AnalysisFinding = z.infer<typeof findingSchema>;

function buildPrompt(diffFiles: DiffFile[]) {
  const diffText = diffFiles
    .map((f) => `### ${f.filename}\n\n${f.patch}`)
    .join("\n\n");

  return `You are an elite staff engineer and security reviewer. Analyze this pull request diff.
Return strict JSON with this schema:
{
  "findings": [
    {
      "type": "BUG | SECURITY | CODE_QUALITY | PERFORMANCE",
      "severity": "LOW | MEDIUM | HIGH | CRITICAL",
      "filePath": "string",
      "lineNumber": 1,
      "title": "string",
      "explanation": "string",
      "suggestedFix": "string"
    }
  ]
}
Only include real issues. Avoid style-only nitpicks.
\nDiff:\n${diffText}`;
}

export async function analyzeDiffWithLLM(diffFiles: DiffFile[]): Promise<AnalysisFinding[]> {
  if (diffFiles.length === 0) {
    return [];
  }

  const prompt = buildPrompt(diffFiles);

  if (process.env.OPENAI_API_KEY) {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await openai.responses.create({
      model: "gpt-4.1-mini",
      input: prompt,
      text: {
        format: {
          type: "json_schema",
          name: "review_findings",
          strict: true,
          schema: {
            type: "object",
            properties: {
              findings: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    type: { type: "string" },
                    severity: { type: "string" },
                    filePath: { type: "string" },
                    lineNumber: { type: "number" },
                    title: { type: "string" },
                    explanation: { type: "string" },
                    suggestedFix: { type: "string" }
                  },
                  required: ["type", "severity", "filePath", "lineNumber", "title", "explanation"],
                  additionalProperties: false
                }
              }
            },
            required: ["findings"],
            additionalProperties: false
          }
        }
      }
    });

    const parsed = JSON.parse(response.output_text || "{\"findings\":[]}");
    return analysisSchema.parse(parsed).findings;
  }

  if (process.env.ANTHROPIC_API_KEY) {
    const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const response = await anthropic.messages.create({
      model: "claude-3-7-sonnet-latest",
      max_tokens: 2_000,
      temperature: 0,
      system: "Return only valid JSON.",
      messages: [{ role: "user", content: prompt }]
    });

    const text = response.content.find((c) => c.type === "text");
    const parsed = JSON.parse(text?.text ?? "{\"findings\":[]}");
    return analysisSchema.parse(parsed).findings;
  }

  return [];
}
