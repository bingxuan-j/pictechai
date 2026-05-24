import { describe, expect, test, vi } from "vitest";

import {
  buildDetailPagePrompts,
  DETAIL_PAGE_SECTIONS,
} from "./prompts";
import {
  buildJimengSubmitBody,
  extractJimengImageUrls,
  generateDetailImagesWithVolcengine,
  signVolcengineRequest,
} from "./provider";
import { validateGenerationForm } from "./validation";

const validForm = {
  productName: "轻薄防晒外套",
  category: "女装外套",
  brandName: "PicTech Studio",
  priceRange: "199-299",
  specs: "S/M/L/XL, 白色/浅蓝",
  materials: "冰丝锦纶, UPF50+",
  audience: "通勤女性、户外旅行用户",
  usageScenarios: "通勤、旅行、露营、日常防晒",
  sellingPoints: "轻薄透气\n高倍防晒\n收纳方便",
  negativePrompt: "不要出现真人脸部特写, 不要夸大医疗功效",
  style: "clean",
};

describe("validateGenerationForm", () => {
  test("accepts a complete product detail form", () => {
    const result = validateGenerationForm(validForm);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.productName).toBe("轻薄防晒外套");
      expect(result.data.sellingPoints).toEqual([
        "轻薄透气",
        "高倍防晒",
        "收纳方便",
      ]);
    }
  });

  test("returns field errors for missing required fields", () => {
    const result = validateGenerationForm({
      ...validForm,
      productName: "",
      sellingPoints: "",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.productName).toContain("商品名称");
      expect(result.fieldErrors.sellingPoints).toContain("核心卖点");
    }
  });
});

describe("buildDetailPagePrompts", () => {
  test("builds one prompt for each Taobao detail page split-screen section", () => {
    const result = validateGenerationForm(validForm);
    if (!result.ok) throw new Error("fixture should be valid");

    const prompts = buildDetailPagePrompts(result.data);

    expect(prompts).toHaveLength(DETAIL_PAGE_SECTIONS.length);
    expect(prompts[0]).toContain("1024px 宽");
    expect(prompts[0]).toContain("轻薄防晒外套");
    expect(prompts.join("\n")).toContain("不要出现真人脸部特写");
  });
});

describe("Jimeng image 4.0 provider helpers", () => {
  test("builds a Jimeng 4.0 submit body with req_key and binary image input", () => {
    const result = validateGenerationForm(validForm);
    if (!result.ok) throw new Error("fixture should be valid");

    const body = buildJimengSubmitBody({
      prompt: "detail page prompt",
      imageDataUrl: "data:image/png;base64,abc123",
    });

    expect(body.req_key).toBe("jimeng_t2i_v40");
    expect(body.prompt).toBe("detail page prompt");
    expect(body.binary_data_base64).toEqual(["abc123"]);
    expect(body.width).toBe(1024);
    expect(body.height).toBe(1365);
  });

  test("extracts image urls from Jimeng 4.0 async result payloads", () => {
    expect(
      extractJimengImageUrls({
        code: 10000,
        data: {
          image_urls: ["https://example.com/a.png"],
        },
      }),
    ).toEqual(["https://example.com/a.png"]);
  });

  test("signs Volcengine CV requests with HMAC authorization headers", () => {
    const headers = signVolcengineRequest({
      accessKeyId: "AKID",
      secretAccessKey: "SECRET",
      region: "cn-north-1",
      service: "cv",
      method: "POST",
      path: "/",
      query: "Action=JimengT2IV40SubmitTask&Version=2024-06-06",
      body: JSON.stringify({ req_key: "jimeng_t2i_v40" }),
      now: new Date("2026-05-24T00:00:00.000Z"),
    });

    expect(headers.Authorization).toContain("Credential=AKID/20260524/cn-north-1/cv/request");
    expect(headers.Authorization).toContain("SignedHeaders=content-type;host;x-content-sha256;x-date");
    expect(headers["X-Date"]).toBe("20260524T000000Z");
  });

  test("submits Jimeng 4.0 tasks and polls image results", async () => {
    const result = validateGenerationForm(validForm);
    if (!result.ok) throw new Error("fixture should be valid");

    const previousEnv = { ...process.env };
    process.env.VOLCENGINE_ACCESS_KEY_ID = "AKID";
    process.env.VOLCENGINE_SECRET_ACCESS_KEY = "SECRET";
    process.env.VOLCENGINE_POLL_ATTEMPTS = "1";
    process.env.VOLCENGINE_POLL_INTERVAL_MS = "1";

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("Action=JimengT2IV40SubmitTask")) {
        return new Response(JSON.stringify({ data: { task_id: `task-${fetchMock.mock.calls.length}` } }));
      }

      return new Response(
        JSON.stringify({
          data: {
            status: "done",
            image_urls: [`https://example.com/image-${fetchMock.mock.calls.length}.png`],
          },
        }),
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    try {
      const images = await generateDetailImagesWithVolcengine({
        form: result.data,
        imageDataUrl: "data:image/png;base64,abc123",
      });

      expect(images).toHaveLength(DETAIL_PAGE_SECTIONS.length);
      expect(images[0].dataUrlOrUrl).toContain("https://example.com/image-");
      expect(fetchMock).toHaveBeenCalledTimes(DETAIL_PAGE_SECTIONS.length * 2);
      expect(String(fetchMock.mock.calls[0][0])).toContain("Action=JimengT2IV40SubmitTask");
    } finally {
      process.env = previousEnv;
      vi.unstubAllGlobals();
    }
  });

  test("reads task ids and image urls from Volcengine Result wrapped payloads", async () => {
    const result = validateGenerationForm(validForm);
    if (!result.ok) throw new Error("fixture should be valid");

    const previousEnv = { ...process.env };
    process.env.VOLCENGINE_ACCESS_KEY_ID = "AKID";
    process.env.VOLCENGINE_SECRET_ACCESS_KEY = "SECRET";
    process.env.VOLCENGINE_POLL_ATTEMPTS = "1";
    process.env.VOLCENGINE_POLL_INTERVAL_MS = "1";

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("Action=JimengT2IV40SubmitTask")) {
        return new Response(
          JSON.stringify({
            ResponseMetadata: { Action: "JimengT2IV40SubmitTask" },
            Result: {
              code: 10000,
              data: { task_id: `task-${fetchMock.mock.calls.length}` },
              status: 10000,
            },
          }),
        );
      }

      return new Response(
        JSON.stringify({
          ResponseMetadata: { Action: "JimengT2IV40GetResult" },
          Result: {
            code: 10000,
            data: {
              status: "done",
              image_urls: [`https://example.com/result-${fetchMock.mock.calls.length}.png`],
            },
            status: 10000,
          },
        }),
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    try {
      const images = await generateDetailImagesWithVolcengine({
        form: result.data,
        imageDataUrl: "data:image/png;base64,abc123",
      });

      expect(images).toHaveLength(DETAIL_PAGE_SECTIONS.length);
      expect(images[0].dataUrlOrUrl).toContain("https://example.com/result-");
    } finally {
      process.env = previousEnv;
      vi.unstubAllGlobals();
    }
  });

  test("submits Jimeng 4.0 tasks sequentially to avoid provider concurrent limits", async () => {
    const result = validateGenerationForm(validForm);
    if (!result.ok) throw new Error("fixture should be valid");

    const previousEnv = { ...process.env };
    process.env.VOLCENGINE_ACCESS_KEY_ID = "AKID";
    process.env.VOLCENGINE_SECRET_ACCESS_KEY = "SECRET";
    process.env.VOLCENGINE_POLL_ATTEMPTS = "1";
    process.env.VOLCENGINE_POLL_INTERVAL_MS = "1";

    let activeSubmitCalls = 0;
    let maxActiveSubmitCalls = 0;

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("Action=JimengT2IV40SubmitTask")) {
        activeSubmitCalls += 1;
        maxActiveSubmitCalls = Math.max(maxActiveSubmitCalls, activeSubmitCalls);
        await new Promise((resolve) => setTimeout(resolve, 5));
        activeSubmitCalls -= 1;
        return new Response(JSON.stringify({ data: { task_id: `task-${fetchMock.mock.calls.length}` } }));
      }

      return new Response(
        JSON.stringify({
          data: {
            status: "done",
            image_urls: [`https://example.com/image-${fetchMock.mock.calls.length}.png`],
          },
        }),
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    try {
      await generateDetailImagesWithVolcengine({
        form: result.data,
        imageDataUrl: "data:image/png;base64,abc123",
      });

      expect(maxActiveSubmitCalls).toBe(1);
    } finally {
      process.env = previousEnv;
      vi.unstubAllGlobals();
    }
  });
});
