import type { GenerationForm, GenerationStyle, ValidationResult } from "./types";

const styles: GenerationStyle[] = [
  "premium",
  "clean",
  "livestream",
  "guochao",
  "tech",
  "baby",
];

const requiredLabels: Record<keyof Omit<GenerationForm, "sellingPoints" | "style">, string> = {
  productName: "商品名称",
  category: "商品类目",
  brandName: "品牌/店铺名",
  priceRange: "价格区间",
  specs: "规格参数",
  materials: "材质/成分",
  audience: "适用人群",
  usageScenarios: "使用场景",
  negativePrompt: "禁忌词",
};

function cleanText(value: unknown) {
  return String(value ?? "").trim().replace(/\s+/g, " ");
}

function parseSellingPoints(value: unknown) {
  if (Array.isArray(value)) {
    return value.map(cleanText).filter(Boolean);
  }

  return String(value ?? "")
    .split(/\r?\n|,|，|、/)
    .map(cleanText)
    .filter(Boolean);
}

export function validateGenerationForm(input: Record<string, unknown>): ValidationResult {
  const fieldErrors: Record<string, string> = {};
  const sellingPoints = parseSellingPoints(input.sellingPoints);
  const style = styles.includes(input.style as GenerationStyle)
    ? (input.style as GenerationStyle)
    : "clean";

  const data = {
    productName: cleanText(input.productName),
    category: cleanText(input.category),
    brandName: cleanText(input.brandName),
    priceRange: cleanText(input.priceRange),
    specs: cleanText(input.specs),
    materials: cleanText(input.materials),
    audience: cleanText(input.audience),
    usageScenarios: cleanText(input.usageScenarios),
    sellingPoints,
    negativePrompt: cleanText(input.negativePrompt),
    style,
  };

  for (const [field, label] of Object.entries(requiredLabels)) {
    if (!data[field as keyof typeof data]) {
      fieldErrors[field] = `请填写${label}`;
    }
  }

  if (sellingPoints.length === 0) {
    fieldErrors.sellingPoints = "请填写核心卖点";
  }

  if (data.productName.length > 60) {
    fieldErrors.productName = "商品名称请控制在 60 字以内";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  return { ok: true, data };
}
