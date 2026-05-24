import { NextResponse } from "next/server";

import { cleanupExpiredGenerations, getGeneration } from "@/lib/generation/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await cleanupExpiredGenerations();

  const { id } = await params;
  const generation = await getGeneration(id);

  if (!generation) {
    return NextResponse.json({ error: "生成任务不存在或已过期" }, { status: 404 });
  }

  return NextResponse.json({ generation });
}
