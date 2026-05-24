import { NextResponse } from "next/server";

import { validateMultipartGenerationForm } from "@/lib/generation/form-data";
import {
  MissingProviderConfigError,
  generateDetailImagesWithVolcengine,
} from "@/lib/generation/provider";
import {
  cleanupExpiredGenerations,
  createGeneration,
  createGenerationId,
  saveGeneratedDataUrl,
  saveUploadedImage,
  updateGeneration,
} from "@/lib/generation/storage";
import type { GeneratedImage } from "@/lib/generation/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  await cleanupExpiredGenerations();

  const formData = await request.formData();
  const parsed = validateMultipartGenerationForm(formData);

  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error, fieldErrors: parsed.fieldErrors },
      { status: parsed.status },
    );
  }

  const id = createGenerationId();
  const buffer = Buffer.from(await parsed.image.arrayBuffer());
  const originalImageUrl = await saveUploadedImage(
    buffer,
    parsed.image.name,
    parsed.image.type,
  );

  await createGeneration({
    id,
    status: "processing",
    form: parsed.data,
    originalImageUrl,
    images: [],
  });

  try {
    const imageDataUrl = `data:${parsed.image.type};base64,${buffer.toString("base64")}`;
    const providerImages = await generateDetailImagesWithVolcengine({
      form: parsed.data,
      imageDataUrl,
    });

    const images: GeneratedImage[] = await Promise.all(
      providerImages.map(async (image, index) => ({
        id: `${id}-${index + 1}`,
        section: image.section,
        prompt: image.prompt,
        url: await saveGeneratedDataUrl(id, index, image.dataUrlOrUrl),
      })),
    );

    const record = await updateGeneration(id, {
      status: "succeeded",
      images,
    });

    return NextResponse.json({ generation: record });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "生成失败，请稍后重试";

    const record = await updateGeneration(id, {
      status: "failed",
      error: message,
    });

    return NextResponse.json(
      {
        generation: record,
        error: message,
        code: error instanceof MissingProviderConfigError ? "config_required" : "generation_failed",
      },
      { status: error instanceof MissingProviderConfigError ? 503 : 502 },
    );
  }
}
