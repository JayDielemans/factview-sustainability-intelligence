import { NextResponse } from "next/server";
import { convertDocumentToMarkdown } from "@/lib/providers/azure-ocr";
import { analyzeDocumentWithAi } from "@/lib/providers/openrouter";
import { ApiError } from "@/types/providers";

function isEmptyBody(requestBody: ArrayBuffer): boolean {
  return requestBody.byteLength === 0;
}

export async function POST(request: Request) {

  try {

    const requestBody = await request.arrayBuffer();

    if (isEmptyBody(requestBody)) {
      return NextResponse.json(
        { error: "Lege request-body ontvangen" },
        { status: 400 }
      );
    }

    const markdownText = await convertDocumentToMarkdown(requestBody);
    const analysis = await analyzeDocumentWithAi(markdownText);

    return NextResponse.json({ result: analysis }, { status: 200 });

  } catch (error) {

    if (error instanceof ApiError) {
      console.warn("[POST] /api/v1 error:", error.status, error.message);
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    console.error("[POST] /api/v1 onverwachte fout:", error);
    return NextResponse.json(
      { error: "Er is iets fout gegaan bij het verwerken van het document." },
      { status: 500 }
    );
  }
}