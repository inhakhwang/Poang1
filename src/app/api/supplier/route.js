import { NextResponse } from "next/server";
import { getSupplier, saveSupplier } from "@/lib/db/repos";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await getSupplier();
  return NextResponse.json(data);
}

export async function PUT(req) {
  const body = await req.json();
  const saved = await saveSupplier(body);
  return NextResponse.json(saved);
}
