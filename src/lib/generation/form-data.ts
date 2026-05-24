import type { GenerationForm } from "./types";
import { validateGenerationForm } from "./validation";

export function objectFromFormData(formData: FormData) {
  return {
    productName: formData.get("productName"),
    category: formData.get("category"),
    brandName: formData.get("brandName"),
    priceRange: formData.get("priceRange"),
    specs: formData.get("specs"),
    materials: formData.get("materials"),
    audience: formData.get("audience"),
    usageScenarios: formData.get("usageScenarios"),
    sellingPoints: formData.get("sellingPoints"),
    negativePrompt: formData.get("negativePrompt"),
    style: formData.get("style"),
  };
}

export function validateMultipartGenerationForm(formData: FormData):
  | { ok: true; data: GenerationForm; image: File }
  | { ok: false; status: number; error: string; fieldErrors?: Record<string, string> } {
  const parsed = validateGenerationForm(objectFromFormData(formData));
  if (!parsed.ok) {
    return {
      ok: false,
      status: 400,
      error: "请完善商品信息",
      fieldErrors: parsed.fieldErrors,
    };
  }

  const image = formData.get("image");
  if (!(image instanceof File) || image.size === 0) {
    return { ok: false, status: 400, error: "请上传商品图片" };
  }

  if (!image.type.startsWith("image/")) {
    return { ok: false, status: 400, error: "仅支持图片文件" };
  }

  if (image.size > 8 * 1024 * 1024) {
    return { ok: false, status: 400, error: "图片请控制在 8MB 以内" };
  }

  return { ok: true, data: parsed.data, image };
}
