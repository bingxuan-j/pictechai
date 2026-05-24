"use client";

/* eslint-disable @next/next/no-img-element */

import {
  AlertCircle,
  Download,
  ImagePlus,
  Loader2,
  Sparkles,
  Upload,
} from "lucide-react";
import { useMemo, useState } from "react";

import type { GenerationRecord } from "@/lib/generation/types";

const styles = [
  { value: "premium", label: "高端质感" },
  { value: "clean", label: "清新简约" },
  { value: "livestream", label: "直播带货" },
  { value: "guochao", label: "国潮视觉" },
  { value: "tech", label: "科技感" },
  { value: "baby", label: "母婴温和" },
];

const fields = [
  ["productName", "商品名称", "例：轻薄防晒外套"],
  ["category", "商品类目", "例：女装外套"],
  ["brandName", "品牌/店铺名", "例：PicTech Studio"],
  ["priceRange", "价格区间", "例：199-299"],
  ["specs", "规格参数", "例：S/M/L/XL，白色/浅蓝"],
  ["materials", "材质/成分", "例：冰丝锦纶，UPF50+"],
  ["audience", "适用人群", "例：通勤女性、户外旅行用户"],
  ["usageScenarios", "使用场景", "例：通勤、旅行、露营、日常防晒"],
] as const;

type SubmitState = "idle" | "submitting" | "success" | "error";

export function GenerationForm() {
  const [state, setState] = useState<SubmitState>("idle");
  const [generation, setGeneration] = useState<GenerationRecord | null>(null);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<string | null>(null);

  const statusText = useMemo(() => {
    if (state === "submitting") return "正在生成详情页分屏图";
    if (state === "success") return "生成完成";
    if (state === "error") return "需要处理后再试";
    return "上传商品图开始";
  }, [state]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("submitting");
    setError("");
    setGeneration(null);

    const formData = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/generations", {
        method: "POST",
        body: formData,
      });
      const payload = await response.json();

      if (!response.ok) {
        setGeneration(payload.generation ?? null);
        throw new Error(payload.error ?? "生成失败，请稍后重试");
      }

      setGeneration(payload.generation);
      setState("success");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "生成失败");
      setState("error");
    }
  }

  return (
    <section id="generator" className="border-t border-zinc-200 bg-zinc-50">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:px-8">
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
            <div>
              <h2 className="text-xl font-semibold text-zinc-950">生成商品详情页分屏图</h2>
              <p className="mt-1 text-sm text-zinc-600">
                上传单张商品图，填写商品信息，生成 6 张淘宝/天猫详情页素材。
              </p>
            </div>
            <span className="rounded-md bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
              无需登录
            </span>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-4 text-center transition hover:border-zinc-500">
              <ImagePlus className="h-8 w-8 text-zinc-500" aria-hidden="true" />
              <span className="mt-3 text-sm font-medium text-zinc-900">上传商品主图</span>
              <span className="mt-1 text-xs text-zinc-500">PNG/JPG/WebP，8MB 以内</span>
              <input
                required
                name="image"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  setPreview(file ? URL.createObjectURL(file) : null);
                }}
              />
            </label>

            <div className="relative min-h-44 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100">
              {preview ? (
                <img src={preview} alt="商品图预览" className="h-full w-full object-contain p-3" />
              ) : (
                <div className="flex h-full min-h-44 items-center justify-center text-sm text-zinc-500">
                  商品图预览
                </div>
              )}
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {fields.map(([name, label, placeholder]) => (
              <label key={name} className="grid gap-1.5">
                <span className="text-sm font-medium text-zinc-800">{label}</span>
                <input
                  required
                  name={name}
                  placeholder={placeholder}
                  className="h-11 rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-950 outline-none transition focus:border-zinc-900"
                />
              </label>
            ))}
          </div>

          <label className="mt-4 grid gap-1.5">
            <span className="text-sm font-medium text-zinc-800">核心卖点</span>
            <textarea
              required
              name="sellingPoints"
              rows={4}
              placeholder={"一行一个卖点，例如：\n轻薄透气\n高倍防晒\n收纳方便"}
              className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 outline-none transition focus:border-zinc-900"
            />
          </label>

          <label className="mt-4 grid gap-1.5">
            <span className="text-sm font-medium text-zinc-800">禁忌词/不要出现</span>
            <textarea
              name="negativePrompt"
              rows={3}
              defaultValue="不要出现虚假品牌标识，不要夸大医疗功效，不要出现真人脸部特写"
              className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 outline-none transition focus:border-zinc-900"
            />
          </label>

          <div className="mt-4">
            <span className="text-sm font-medium text-zinc-800">视觉风格</span>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {styles.map((style) => (
                <label
                  key={style.value}
                  className="flex cursor-pointer items-center gap-2 rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-700 has-[:checked]:border-zinc-950 has-[:checked]:bg-zinc-950 has-[:checked]:text-white"
                >
                  <input
                    type="radio"
                    name="style"
                    value={style.value}
                    defaultChecked={style.value === "clean"}
                    className="sr-only"
                  />
                  {style.label}
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={state === "submitting"}
            className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-zinc-950 px-5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {state === "submitting" ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-4 w-4" aria-hidden="true" />
            )}
            {state === "submitting" ? "生成中" : "生成详情页素材"}
          </button>
        </form>

        <aside className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-zinc-950">{statusText}</h2>
          </div>

          {error ? (
            <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <div className="flex gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{error}</p>
              </div>
              <p className="mt-2 text-xs text-amber-800">
                如果提示缺少配置，请在服务器环境变量中配置 VOLCENGINE_ACCESS_KEY_ID 和
                VOLCENGINE_SECRET_ACCESS_KEY。
              </p>
            </div>
          ) : null}

          {generation?.status === "succeeded" ? (
            <div className="mt-5">
              <a
                href={`/api/generations/${generation.id}/download`}
                className="inline-flex h-10 items-center gap-2 rounded-md border border-zinc-300 px-3 text-sm font-medium text-zinc-900 transition hover:bg-zinc-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                打包下载
              </a>
              <div className="mt-4 grid gap-3">
                {generation.images.map((image) => (
                  <figure key={image.id} className="overflow-hidden rounded-md border border-zinc-200">
                    <div className="relative aspect-[3/4] bg-zinc-100">
                      <img src={image.url} alt={image.section} className="h-full w-full object-cover" />
                    </div>
                    <figcaption className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                      <span className="font-medium text-zinc-800">{image.section}</span>
                      <a className="text-zinc-500 hover:text-zinc-950" href={image.url} download>
                        下载
                      </a>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-5 grid gap-3">
              {["首屏利益点", "核心卖点", "材质细节", "使用场景", "规格参数", "信任背书"].map(
                (section) => (
                  <div
                    key={section}
                    className="flex items-center justify-between rounded-md border border-zinc-200 px-3 py-2 text-sm"
                  >
                    <span className="text-zinc-700">{section}</span>
                    <span className="text-xs text-zinc-400">1024px</span>
                  </div>
                ),
              )}
            </div>
          )}

          <p className="mt-5 text-xs leading-5 text-zinc-500">
            生成图片短期保留 72 小时。当前 MVP 不做登录和付费，适合先验证商品图到详情页素材的转化路径。
          </p>
        </aside>
      </div>
    </section>
  );
}
