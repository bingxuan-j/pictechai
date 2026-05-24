import type { GenerationForm, GenerationStyle } from "./types";

export const DETAIL_PAGE_SECTIONS = [
  "首屏利益点",
  "核心卖点",
  "材质细节",
  "使用场景",
  "规格参数",
  "信任背书",
] as const;

const styleDirectives: Record<GenerationStyle, string> = {
  premium: "高端质感, 克制留白, 精致光影, 大牌电商视觉",
  clean: "清新简约, 明亮背景, 信息层级清楚, 适合淘宝详情页",
  livestream: "直播带货氛围, 强卖点大字报, 高转化视觉, 但保持整洁",
  guochao: "国潮视觉, 东方纹理, 鲜明标题, 现代电商排版",
  tech: "科技感, 冷静背景, 线性信息图, 参数表达清晰",
  baby: "母婴温和, 柔和色彩, 安全感, 亲和但不幼稚",
};

export function buildDetailPagePrompts(form: GenerationForm): string[] {
  const shared = [
    `商品: ${form.productName}`,
    `类目: ${form.category}`,
    `品牌/店铺: ${form.brandName}`,
    `价格区间: ${form.priceRange}`,
    `规格参数: ${form.specs}`,
    `材质/成分: ${form.materials}`,
    `适用人群: ${form.audience}`,
    `使用场景: ${form.usageScenarios}`,
    `核心卖点: ${form.sellingPoints.join(" / ")}`,
    `视觉风格: ${styleDirectives[form.style]}`,
    "输出要求: 1024px 宽竖版淘宝/天猫移动端详情页分屏图, 单张完整构图, 商品主体清晰, 中文排版自然, 不要生成虚假商标或夸大承诺",
    `不要出现: ${form.negativePrompt || "无"}`,
  ].join("\n");

  return DETAIL_PAGE_SECTIONS.map((section, index) =>
    [
      shared,
      `当前分屏: ${section}`,
      `这是详情页第 ${index + 1} 屏, 需要和其他分屏保持同一商品、同一色彩系统、同一字体气质。`,
      "生成一张可直接用于电商详情页的成品视觉图，不要展示编辑器界面。",
    ].join("\n"),
  );
}
