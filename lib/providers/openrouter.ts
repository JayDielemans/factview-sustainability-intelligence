import { ApiConfig, getApiConfig, ApiProvider  } from "@/types/providers";

let config: ApiConfig | null = null;

function handleTriageCall(){
    
    if (!config) config = getApiConfig(ApiProvider.OpenRouter);
   
}

function handleDataExtractionCall(){

}

export function analyzeDocumentWithAi(){

}