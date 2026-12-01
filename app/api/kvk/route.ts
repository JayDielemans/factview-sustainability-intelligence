import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("query");

  await new Promise((resolve) => setTimeout(resolve, 3000));

  const data = {
    handelsnaam: `Factview`,
    rechtsvorm: "Besloten vennootschap (B.V.)",
    naceCode: "62.01",
    adres: "Eusebiusbuitensingel 9",
    postcode: "6828 HT",
    plaats: "Arnhem",
    vestigingsland: "Nederland",
  };

  return NextResponse.json(data, { status: 200 });
}