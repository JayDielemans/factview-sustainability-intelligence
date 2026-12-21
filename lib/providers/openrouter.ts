import { ApiConfig, getApiConfig, ApiProvider, ApiError, TriageResult, DataExtractionResult, DocumentAnalysisResult, DisclosureCode } from "@/types/providers";
import { buildTriageMessages, TRIAGE_SCHEMA, buildExtractionMessages, buildExtractionSchema } from "@/lib/providers/prompt-data";

let config: ApiConfig | null = null;

const OPENROUTER_PROVIDER = { require_parameters: true, zdr: true };
const TRIAGE_MODELS = ["openai/gpt-6-luna", "google/gemini-3.8-flash", "openai/gpt-5.6-luna"];
const EXTRACTION_MODELS = ["anthropic/claude-5.5-opus", "anthropic/claude-5.5-sonnet", "openai/gpt-6.1-sol"];

async function callOpenRouter<T>(body: Record<string, unknown>, step: string): Promise<T> {

  if (!config) config = getApiConfig(ApiProvider.OpenRouter);

  const response = await fetch(config.endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const rawBody = await response.text();
  if (!response.ok) throw new ApiError(`OpenRouter ${step} is mislukt: ${rawBody}`, response.status || 502);

  const payload = rawBody ? JSON.parse(rawBody) : {};
  const content = payload.choices?.[0]?.message?.content;

  if (!content) throw new ApiError(`OpenRouter ${step} gaf geen content terug`, 502);

  return typeof content === "string" ? (JSON.parse(content) as T) : (content as T);
}

async function handleTriageCall(markdownText: string): Promise<TriageResult> {

  return callOpenRouter<TriageResult>(
    {
      models: TRIAGE_MODELS,
      messages: buildTriageMessages(markdownText),
      provider: OPENROUTER_PROVIDER,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "triageSchema",
          strict: true,
          schema: TRIAGE_SCHEMA,
        },
      },
    },
    "triage"
  );
}

async function handleDataExtractionCall(markdownText: string, disclosures: DisclosureCode[]): Promise<DataExtractionResult> {

  return callOpenRouter<DataExtractionResult>(
    {
      models: EXTRACTION_MODELS,
      messages: buildExtractionMessages(markdownText, disclosures),
      provider: OPENROUTER_PROVIDER,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "dataExtractionSchema",
          strict: true,
          schema: buildExtractionSchema(disclosures),
        },
      },
    },
    "data-extractie"
  );
}

export async function analyzeDocumentWithAi(markdownText: string): Promise<DocumentAnalysisResult> {

  const triage = await handleTriageCall(markdownText);

  if (!triage.document_is_relevant || triage.relevant_disclosures.length === 0) {
    return { triage, extraction: { datapoints: [] } };
  }

  const extraction = await handleDataExtractionCall(markdownText, triage.relevant_disclosures);

  return { triage, extraction };
}