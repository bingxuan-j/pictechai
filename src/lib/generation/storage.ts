import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import type { GeneratedImage, GenerationRecord } from "./types";

const retentionHours = Number(process.env.GENERATION_RETENTION_HOURS ?? 72);
const dataDir = path.join(process.cwd(), ".data");
const dbPath = path.join(dataDir, "generations.json");
const publicDir = path.join(process.cwd(), "public");
const uploadDir = path.join(publicDir, "uploads");
const generatedDir = path.join(publicDir, "generated");

async function ensureDirs() {
  await mkdir(dataDir, { recursive: true });
  await mkdir(uploadDir, { recursive: true });
  await mkdir(generatedDir, { recursive: true });
}

async function readRecords(): Promise<GenerationRecord[]> {
  await ensureDirs();
  try {
    const raw = await readFile(dbPath, "utf8");
    return JSON.parse(raw) as GenerationRecord[];
  } catch {
    return [];
  }
}

async function writeRecords(records: GenerationRecord[]) {
  await ensureDirs();
  await writeFile(dbPath, JSON.stringify(records, null, 2), "utf8");
}

export function createGenerationId() {
  return randomUUID();
}

export function createExpiryDate() {
  return new Date(Date.now() + retentionHours * 60 * 60 * 1000).toISOString();
}

export async function createGeneration(
  record: Omit<GenerationRecord, "createdAt" | "updatedAt" | "expiresAt">,
) {
  const now = new Date().toISOString();
  const next: GenerationRecord = {
    ...record,
    createdAt: now,
    updatedAt: now,
    expiresAt: createExpiryDate(),
  };
  const records = await readRecords();
  records.unshift(next);
  await writeRecords(records);
  return next;
}

export async function updateGeneration(
  id: string,
  patch: Partial<Omit<GenerationRecord, "id" | "createdAt">>,
) {
  const records = await readRecords();
  const index = records.findIndex((record) => record.id === id);
  if (index === -1) return null;

  records[index] = {
    ...records[index],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  await writeRecords(records);
  return records[index];
}

export async function getGeneration(id: string) {
  const records = await readRecords();
  return records.find((record) => record.id === id) ?? null;
}

export async function cleanupExpiredGenerations() {
  const now = Date.now();
  const records = await readRecords();
  const active = records.filter((record) => Date.parse(record.expiresAt) > now);

  if (active.length !== records.length) {
    await writeRecords(active);
  }
}

function extensionFromMime(mimeType: string) {
  if (mimeType.includes("webp")) return "webp";
  if (mimeType.includes("jpeg") || mimeType.includes("jpg")) return "jpg";
  return "png";
}

export async function saveUploadedImage(
  buffer: Buffer,
  fileName: string,
  mimeType: string,
) {
  await ensureDirs();
  const extension = extensionFromMime(mimeType || fileName);
  const safeName = `${randomUUID()}.${extension}`;
  await writeFile(path.join(uploadDir, safeName), buffer);
  return `/uploads/${safeName}`;
}

export async function saveGeneratedDataUrl(
  id: string,
  sectionIndex: number,
  dataUrl: string,
): Promise<string> {
  await ensureDirs();
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return dataUrl;

  const extension = extensionFromMime(match[1]);
  const fileName = `${id}-${sectionIndex + 1}.${extension}`;
  await writeFile(path.join(generatedDir, fileName), Buffer.from(match[2], "base64"));
  return `/generated/${fileName}`;
}

export async function readImageForZip(image: GeneratedImage) {
  if (image.url.startsWith("/")) {
    return readFile(path.join(publicDir, image.url));
  }

  const response = await fetch(image.url);
  if (!response.ok) {
    throw new Error(`下载图片失败: ${image.section}`);
  }

  return Buffer.from(await response.arrayBuffer());
}

export async function removeRuntimeStorage() {
  await rm(dataDir, { recursive: true, force: true });
  await rm(uploadDir, { recursive: true, force: true });
  await rm(generatedDir, { recursive: true, force: true });
}
