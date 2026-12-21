import { NextResponse } from "next/server";
import { convertDocumentToMarkdown } from "@/lib/providers/azure-ocr";
import { analyzeDocumentWithAi } from "@/lib/providers/openrouter";

export async function POST(req: Request) {

}