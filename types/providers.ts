export type ApiConfig = {
  endpoint: string;
  apiKey: string;
};

export enum ApiProvider {
  AzureOcr = "azureOcr",
  OpenRouter = "openRouter",
  Kvk = "kvk",
}

const ENV_MAP: Record<ApiProvider, ApiConfig> = {
  [ApiProvider.Kvk]: {
    endpoint: "KVK_ENDPOINT",
    apiKey: "KVK_APIKEY",
  },
  [ApiProvider.AzureOcr]: {
    endpoint: "AZURE_OCR_ENDPOINT",
    apiKey: "AZURE_OCR_APIKEY",
  },
  [ApiProvider.OpenRouter]: {
    endpoint: "OPENROUTER_ENDPOINT",
    apiKey: "OPENROUTER_APIKEY",
  },
};

export function getApiConfig(provider: ApiProvider): ApiConfig {
  const keys = ENV_MAP[provider];
  const endpoint = process.env[keys.endpoint];
  const apiKey = process.env[keys.apiKey];

  if (!endpoint || !apiKey) {
    throw new Error(
      `One or both of the config items for ${provider} are missing...`
    );
  }

  return {
    endpoint,
    apiKey,
  };
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status = 500
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const DISCLOSURE_CODES = [
  "B2", "B3", "B4", "B5", "B6", "B7", "B8", "B9", "B10", "B11",
  "C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "C9",
] as const;

export type DisclosureCode = (typeof DISCLOSURE_CODES)[number];

export type ConfidenceLevel = "high" | "medium" | "low" | "not_found";

export type TriageResult = {
  document_is_relevant: boolean;
  relevant_disclosures: DisclosureCode[];
};

export type ExtractedDatapoint = {
  disclosure: DisclosureCode;
  datapoint_id: string;
  value: string | null;
  unit: string | null;
  year: number | null;
  page_number: number | null;
  evidence: string | null;
  confidence: ConfidenceLevel;
};

export type DataExtractionResult = {
  datapoints: ExtractedDatapoint[];
};

export type DocumentAnalysisResult = {
  triage: TriageResult;
  extraction: DataExtractionResult;
};