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
      apiKey: "KVK_APIKEY"
    },
    [ApiProvider.AzureOcr]: {
      endpoint: "AZURE_OCR_ENDPOINT",
      apiKey: "AZURE_OCR_APIKEY"
    },
    [ApiProvider.OpenRouter]: {
      endpoint: "OPENROUTER_ENDPOINT",
      apiKey: "OPENROUTER_APIKEY"
    },
};

export function getApiConfig(provider: ApiProvider): ApiConfig {
  
  const keys = ENV_MAP[provider];
  const endpoint = process.env[keys.endpoint];
  const apiKey = process.env[keys.apiKey];

  if (!endpoint || !apiKey) throw new Error(`One or both of the config items for ${provider} are missing...`);

  return {
    endpoint,
    apiKey,
  };
}