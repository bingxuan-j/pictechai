import {
  ArrowDown,
  BadgeCheck,
  ImagePlus,
  Layers3,
  Sparkles,
  Wand2,
} from "lucide-react";

import { GenerationForm } from "@/components/generation-form";

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-zinc-950">
      <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/90 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a href="#" className="flex items-center gap-2 font-semibold">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-zinc-950 text-white">
              P
            </span>
            PicTechAI
          </a>
          <div className="hidden items-center gap-6 text-sm text-zinc-600 md:flex">
            <a href="#cases" className="hover:text-zinc-950">
              案例
            </a>
            <a href="#generator" className="hover:text-zinc-950">
              生成工具
            </a>
            <a href="#faq" className="hover:text-zinc-950">
              FAQ
            </a>
          </div>
          <a
            href="#generator"
            className="inline-flex h-10 items-center gap-2 rounded-md bg-zinc-950 px-4 text-sm font-medium text-white transition hover:bg-zinc-800"
          >
            <Wand2 className="h-4 w-4" aria-hidden="true" />
            开始生成
          </a>
        </nav>
      </header>

      <main>
        <section className="border-b border-zinc-200">
          <div className="mx-auto grid min-h-[calc(100vh-64px)] max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[0.92fr_1.08fr] lg:px-8">
            <div>
              <div className="inline-flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                无登录 AI 商品详情页生成
              </div>
              <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-tight tracking-normal text-zinc-950 sm:text-5xl">
                一张商品图，生成一组能上架的详情页分屏图
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-zinc-600">
                面向淘宝/天猫商家的最小验证工具。上传商品图，填写卖点、规格和场景，
                直接生成 6 张移动端详情页素材。
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a
                  href="#generator"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-zinc-950 px-5 text-sm font-semibold text-white transition hover:bg-zinc-800"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  上传商品图
                </a>
                <a
                  href="#cases"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-zinc-300 px-5 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-50"
                >
                  看生成结构
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 p-4 shadow-sm">
              <div className="grid gap-3 md:grid-cols-[0.7fr_1fr]">
                <div className="rounded-md bg-white p-3 shadow-sm">
                  <div className="aspect-square rounded-md bg-[linear-gradient(135deg,#f4f4f5,#d9f99d_48%,#a7f3d0)]" />
                  <div className="mt-3 h-3 w-3/4 rounded bg-zinc-200" />
                  <div className="mt-2 h-3 w-1/2 rounded bg-zinc-100" />
                </div>
                <div className="grid gap-3">
                  {["首屏利益点", "材质细节", "场景表达"].map((label, index) => (
                    <div key={label} className="rounded-md bg-white p-3 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-zinc-500">0{index + 1}</span>
                        <span className="text-xs text-emerald-600">{label}</span>
                      </div>
                      <div className="mt-3 h-20 rounded bg-zinc-100">
                        <div className="h-full w-2/3 rounded bg-[linear-gradient(135deg,#18181b,#71717a)]" />
                      </div>
                      <div className="mt-3 h-3 w-5/6 rounded bg-zinc-200" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="cases" className="border-b border-zinc-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="grid gap-4 md:grid-cols-3">
              {[
                ["商品主体一致", "以上传商品图作为视觉锚点，围绕同一商品生成多屏详情页。"],
                ["信息完整表达", "卖点、材质、规格、场景和信任背书按详情页顺序展开。"],
                ["短期结果留存", "生成结果保留 72 小时，可单张下载或打包下载。"],
              ].map(([title, text]) => (
                <div key={title} className="rounded-lg border border-zinc-200 p-5">
                  <BadgeCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                  <h2 className="mt-4 text-base font-semibold text-zinc-950">{title}</h2>
                  <p className="mt-2 text-sm leading-6 text-zinc-600">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <GenerationForm />

        <section id="faq" className="bg-white">
          <div className="mx-auto grid max-w-7xl gap-6 px-4 py-12 sm:px-6 md:grid-cols-[320px_1fr] lg:px-8">
            <div>
              <Layers3 className="h-6 w-6 text-zinc-500" aria-hidden="true" />
              <h2 className="mt-3 text-2xl font-semibold text-zinc-950">MVP 说明</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {[
                ["是否需要登录？", "不需要。首版优先验证上传到生成的核心路径。"],
                ["图片会保存多久？", "默认短期留存 72 小时，后续可以接对象存储生命周期。"],
                ["为什么生成失败？", "本地未配置火山/即梦 AK/SK 时会返回配置提示。"],
                ["能否做成长图？", "首版输出多张分屏图，后续可合成长图或接编辑器。"],
              ].map(([question, answer]) => (
                <div key={question} className="rounded-lg border border-zinc-200 p-5">
                  <h3 className="text-sm font-semibold text-zinc-950">{question}</h3>
                  <p className="mt-2 text-sm leading-6 text-zinc-600">{answer}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
