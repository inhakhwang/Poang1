import { NextResponse } from "next/server";
import { listTemplates, addTemplate } from "@/lib/db/repos";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await listTemplates());
}

export async function POST(req) {
  const body = await req.json();
  const saved = await addTemplate(body);
  return NextResponse.json(saved);
}
