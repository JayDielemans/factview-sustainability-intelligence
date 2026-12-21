"use server";

import { getApiConfig, ApiProvider } from "@/types/providers";

export async function searchBusinessData(query: string) {

  // Todo implementeren KVK call ipv mock
  const { endpoint, apiKey } = getApiConfig(ApiProvider.AzureOcr);

  await new Promise((resolve) => setTimeout(resolve, 500));

  return {
    registratieNummer: "09195879",
    handelsnaam: "Factview",
    rechtsvorm: "Besloten vennootschap (B.V.)",
    naceCode: "62.01",
    adres: "Eusebiusbuitensingel 9",
    postcode: "6828 HT",
    plaats: "Arnhem",
    vestigingsland: "Nederland",
  };
}