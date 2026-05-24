import { createHash, createHmac } from "node:crypto";

import { DETAIL_PAGE_SECTIONS, buildDetailPagePrompts } from "./prompts";
import type { GenerationForm } from "./types";

const JIMENG_REQ_KEY = "jimeng_t2i_v40";
const JIMENG_API_VERSION = "2024-06-06";
const SUBMIT_ACTION = "JimengT2IV40SubmitTask";
const RESULT_ACTION = "JimengT2IV40GetResult";

export class MissingProviderConfigError extends Error {
  constructor(message = "Missing Volcengine Jimeng image 4.0 config") {
    super(message);
    this.name = "MissingProviderConfigError";
  }
}

type ProviderImage = {
  section: string;
  dataUrlOrUrl: string;
  prompt: string;
};

type JimengSubmitBody = {
  req_key: string;
  prompt: string;
  binary_data_base64: string[];
  width: number;
  height: number;
  return_url: boolean;
};

type SignInput = {
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  service: string;
  method: "POST";
  path: string;
  query: string;
  body: string;
  now?: Date;
  host?: string;
  contentType?: string;
};

function sha256Hex(value: string) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function hmac(key: Buffer | string, value: string) {
  return createHmac("sha256", key).update(value, "utf8").digest();
}

function hmacHex(key: Buffer | string, value: string) {
  return createHmac("sha256", key).update(value, "utf8").digest("hex");
}

function volcengineDate(date: Date) {
  return date.toISOString().replace(/[:-]|\.\d{3}/g, "");
}

function shortDate(date: Date) {
  return volcengineDate(date).slice(0, 8);
}

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new MissingProviderConfigError(`Please configure ${name}`);
  return value;
}

function optionalNumber(name: string, fallback: number) {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

function imageDataUrlToBase64(imageDataUrl: string) {
  const match = imageDataUrl.match(/^data:image\/[a-zA-Z0-9.+-]+;base64,(.+)$/);
  return match ? match[1] : imageDataUrl;
}

export function buildJimengSubmitBody({
  prompt,
  imageDataUrl,
}: {
  prompt: string;
  imageDataUrl: string;
}): JimengSubmitBody {
  return {
    req_key: process.env.VOLCENGINE_JIMENG_REQ_KEY ?? JIMENG_REQ_KEY,
    prompt,
    binary_data_base64: [imageDataUrlToBase64(imageDataUrl)],
    width: optionalNumber("VOLCENGINE_IMAGE_WIDTH", 1024),
    height: optionalNumber("VOLCENGINE_IMAGE_HEIGHT", 1365),
    return_url: true,
  };
}

export function signVolcengineRequest(input: SignInput) {
  const now = input.now ?? new Date();
  const dateTime = volcengineDate(now);
  const date = shortDate(now);
  const host = input.host ?? "visual.volcengineapi.com";
  const contentType = input.contentType ?? "application/json";
  const payloadHash = sha256Hex(input.body);
  const signedHeaders = "content-type;host;x-content-sha256;x-date";
  const canonicalHeaders = [
    `content-type:${contentType}`,
    `host:${host}`,
    `x-content-sha256:${payloadHash}`,
    `x-date:${dateTime}`,
    "",
  ].join("\n");

  const canonicalRequest = [
    input.method,
    input.path,
    input.query,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${date}/${input.region}/${input.service}/request`;
  const stringToSign = [
    "HMAC-SHA256",
    dateTime,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signingKey = hmac(
    hmac(hmac(hmac(input.secretAccessKey, date), input.region), input.service),
    "request",
  );
  const signature = hmacHex(signingKey, stringToSign);

  return {
    Authorization: `HMAC-SHA256 Credential=${input.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    "Content-Type": contentType,
    Host: host,
    "X-Content-Sha256": payloadHash,
    "X-Date": dateTime,
  };
}

function extractTaskId(payload: unknown) {
  const value = payload as {
    task_id?: string;
    data?: { task_id?: string };
    result?: { task_id?: string };
    Result?: { task_id?: string; data?: { task_id?: string } };
  };

  return (
    value.task_id ??
    value.data?.task_id ??
    value.result?.task_id ??
    value.Result?.task_id ??
    value.Result?.data?.task_id ??
    null
  );
}

export function extractJimengImageUrls(payload: unknown): string[] {
  const value = payload as {
    image_urls?: string[];
    data?: {
      image_urls?: string[];
      images?: { image_url?: string; url?: string }[];
      binary_data_base64?: string[];
    };
    result?: {
      image_urls?: string[];
      images?: { image_url?: string; url?: string }[];
      binary_data_base64?: string[];
    };
    Result?: {
      image_urls?: string[];
      images?: { image_url?: string; url?: string }[];
      binary_data_base64?: string[];
      data?: {
        image_urls?: string[];
        images?: { image_url?: string; url?: string }[];
        binary_data_base64?: string[];
      };
    };
  };

  const urls =
    value.image_urls ??
    value.data?.image_urls ??
    value.result?.image_urls ??
    value.Result?.image_urls ??
    value.Result?.data?.image_urls ??
    value.data?.images?.map((image) => image.image_url ?? image.url ?? "").filter(Boolean) ??
    value.result?.images?.map((image) => image.image_url ?? image.url ?? "").filter(Boolean) ??
    value.Result?.images?.map((image) => image.image_url ?? image.url ?? "").filter(Boolean) ??
    value.Result?.data?.images?.map((image) => image.image_url ?? image.url ?? "").filter(Boolean) ??
    [];

  if (urls.length > 0) return urls;

  const base64Images =
    value.data?.binary_data_base64 ??
    value.result?.binary_data_base64 ??
    value.Result?.binary_data_base64 ??
    value.Result?.data?.binary_data_base64 ??
    [];

  return base64Images.map((image) => `data:image/png;base64,${image}`);
}

function isJimengTaskDone(payload: unknown) {
  const value = payload as {
    status?: string;
    data?: { status?: string };
    result?: { status?: string };
    Result?: { status?: string | number; data?: { status?: string | number } };
  };
  const status = String(
    value.status ??
      value.data?.status ??
      value.result?.status ??
      value.Result?.data?.status ??
      value.Result?.status ??
      "",
  ).toLowerCase();
  return ["done", "succeeded", "success", "completed"].includes(status);
}

function extractJimengError(payload: unknown) {
  const value = payload as {
    message?: string;
    msg?: string;
    error?: string;
    data?: { message?: string; msg?: string; status?: string };
    result?: { message?: string; msg?: string; status?: string };
    Result?: {
      message?: string;
      msg?: string;
      data?: { message?: string; msg?: string; status?: string | number };
    };
  };

  return (
    value.error ??
    value.message ??
    value.msg ??
    value.data?.message ??
    value.data?.msg ??
    value.result?.message ??
    value.result?.msg ??
    value.Result?.message ??
    value.Result?.msg ??
    value.Result?.data?.message ??
    value.Result?.data?.msg ??
    null
  );
}

function isJimengTaskFailed(payload: unknown) {
  const value = payload as {
    status?: string;
    data?: { status?: string };
    result?: { status?: string };
    Result?: { status?: string | number; data?: { status?: string | number } };
  };
  const status = String(
    value.status ??
      value.data?.status ??
      value.result?.status ??
      value.Result?.data?.status ??
      value.Result?.status ??
      "",
  ).toLowerCase();
  return ["failed", "fail", "error"].includes(status);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isConcurrentLimitError(status: number, payload: unknown) {
  const value = payload as {
    ResponseMetadata?: { Error?: { Code?: string; Message?: string } };
    Result?: { code?: number; status?: number; message?: string };
  };

  return (
    status === 429 ||
    value.ResponseMetadata?.Error?.Code === "50430" ||
    value.Result?.code === 50430 ||
    value.Result?.status === 50430
  );
}

async function requestJimengAction(action: string, body: unknown) {
  const endpoint = new URL(
    process.env.VOLCENGINE_IMAGE_API_URL ?? "https://visual.volcengineapi.com",
  );
  const region = process.env.VOLCENGINE_REGION ?? "cn-north-1";
  const service = process.env.VOLCENGINE_SERVICE ?? "cv";
  const accessKeyId = requiredEnv("VOLCENGINE_ACCESS_KEY_ID");
  const secretAccessKey = requiredEnv("VOLCENGINE_SECRET_ACCESS_KEY");
  const requestBody = JSON.stringify(body);
  const query = new URLSearchParams({
    Action: action,
    Version: process.env.VOLCENGINE_API_VERSION ?? JIMENG_API_VERSION,
  }).toString();
  const path = endpoint.pathname === "/" ? "/" : endpoint.pathname;

  const headers = signVolcengineRequest({
    accessKeyId,
    secretAccessKey,
    region,
    service,
    method: "POST",
    path,
    query,
    body: requestBody,
    host: endpoint.host,
  });

  const maxRetries = optionalNumber("VOLCENGINE_CONCURRENT_RETRY_ATTEMPTS", 3);
  const retryDelayMs = optionalNumber("VOLCENGINE_CONCURRENT_RETRY_DELAY_MS", 3000);

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const response = await fetch(`${endpoint.origin}${path}?${query}`, {
      method: "POST",
      headers,
      body: requestBody,
    });

    const text = await response.text();
    let payload: unknown = {};
    try {
      payload = text ? JSON.parse(text) : {};
    } catch {
      payload = { message: text };
    }

    if (response.ok) {
      return payload;
    }

    if (isConcurrentLimitError(response.status, payload) && attempt < maxRetries) {
      await sleep(retryDelayMs * (attempt + 1));
      continue;
    }

    throw new Error(`Jimeng image 4.0 request failed: ${response.status} ${text}`);
  }

  throw new Error("Jimeng image 4.0 request failed after retries");
}

async function submitJimengTask(prompt: string, imageDataUrl: string) {
  const payload = await requestJimengAction(
    process.env.VOLCENGINE_SUBMIT_ACTION ?? SUBMIT_ACTION,
    buildJimengSubmitBody({ prompt, imageDataUrl }),
  );
  const taskId = extractTaskId(payload);

  if (!taskId) {
    throw new Error(
      `Jimeng image 4.0 submit response did not include task_id: ${JSON.stringify(payload)}`,
    );
  }

  return taskId;
}

async function waitForJimengResult(taskId: string) {
  const maxAttempts = optionalNumber("VOLCENGINE_POLL_ATTEMPTS", 60);
  const intervalMs = optionalNumber("VOLCENGINE_POLL_INTERVAL_MS", 2000);

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const payload = await requestJimengAction(
      process.env.VOLCENGINE_RESULT_ACTION ?? RESULT_ACTION,
      {
        req_key: process.env.VOLCENGINE_JIMENG_REQ_KEY ?? JIMENG_REQ_KEY,
        task_id: taskId,
      },
    );

    const images = extractJimengImageUrls(payload);
    if (images.length > 0 || isJimengTaskDone(payload)) {
      if (images.length === 0) {
        throw new Error("Jimeng image 4.0 completed without image URLs");
      }
      return images[0];
    }

    if (isJimengTaskFailed(payload)) {
      throw new Error(extractJimengError(payload) ?? "Jimeng image 4.0 task failed");
    }

    await sleep(intervalMs);
  }

  throw new Error("Jimeng image 4.0 task timed out");
}

export async function generateDetailImagesWithVolcengine({
  form,
  imageDataUrl,
}: {
  form: GenerationForm;
  imageDataUrl: string;
}): Promise<ProviderImage[]> {
  if (process.env.GENERATION_DISABLED === "true") {
    throw new MissingProviderConfigError("Generation is disabled by GENERATION_DISABLED");
  }

  requiredEnv("VOLCENGINE_ACCESS_KEY_ID");
  requiredEnv("VOLCENGINE_SECRET_ACCESS_KEY");

  const prompts = buildDetailPagePrompts(form);

  const images: ProviderImage[] = [];

  for (let index = 0; index < prompts.length; index += 1) {
    const prompt = prompts[index];
    const taskId = await submitJimengTask(prompt, imageDataUrl);
    const imageUrl = await waitForJimengResult(taskId);

    images.push({
      section: DETAIL_PAGE_SECTIONS[index],
      dataUrlOrUrl: imageUrl,
      prompt,
    });
  }

  return images;
}
