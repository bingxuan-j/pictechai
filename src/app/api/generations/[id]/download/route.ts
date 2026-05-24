import JSZip from "jszip";
import { NextResponse } from "next/server";

import { getGeneration, readImageForZip } from "@/lib/generation/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const generation = await getGeneration(id);

  if (!generation || generation.status !== "succeeded") {
    return NextResponse.json({ error: "没有可下载的生成结果" }, { status: 404 });
  }

  const zip = new JSZip();

  for (let index = 0; index < generation.images.length; index += 1) {
    const image = generation.images[index];
    const buffer = await readImageForZip(image);
    zip.file(`${String(index + 1).padStart(2, "0")}-${image.section}.png`, buffer);
  }

  const body = await zip.generateAsync({ type: "uint8array" });
  const arrayBuffer = body.buffer.slice(
    body.byteOffset,
    body.byteOffset + body.byteLength,
  ) as ArrayBuffer;

  return new NextResponse(arrayBuffer, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${generation.id}.zip"`,
    },
  });
}
