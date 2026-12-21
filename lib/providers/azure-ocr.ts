import { getApiConfig, ApiProvider, ApiError,} from "@/types/providers";

const API_VERSION = "2024-11-30";
const POLL_TIMEOUT_MS = 60_000;

export async function convertDocumentToMarkdown(document: ArrayBuffer): Promise<string> {

    const { endpoint, apiKey } = getApiConfig(ApiProvider.AzureOcr);

    const url = `${endpoint}/documentintelligence/documentModels/prebuilt-layout:analyze?api-version=${API_VERSION}&outputContentFormat=markdown`;

    const response = await fetch(url, {
        method: "POST",
        headers: { "Ocp-Apim-Subscription-Key": apiKey, "Content-Type": "application/pdf" },
        body: document,
    });

    const operationLocation = response.headers.get("Operation-Location");

    if (!response.ok || !operationLocation) throw new ApiError(`Azure analyse starten mislukt: ${await response.text()}`, response.status || 502);

    const deadline = Date.now() + POLL_TIMEOUT_MS;

    while (Date.now() < deadline) {

        await new Promise((resolve) => setTimeout(resolve, 1000));

        const resultResponse = await fetch(operationLocation, {
        method: "GET",
        headers: { "Ocp-Apim-Subscription-Key": apiKey },
        });

        const rawBody = await resultResponse.text();
        if (!resultResponse.ok) throw new ApiError(`Azure OCR polling is mislukt: ${rawBody}`, resultResponse.status || 502);

        const result = rawBody ? JSON.parse(rawBody) : {};

        if (result.status === "succeeded") return result.analyzeResult?.content ?? "";
        if (result.status === "failed") throw new ApiError("Azure OCR is mislukt", 502);
    }

    throw new ApiError("Azure OCR timeout", 504);
}