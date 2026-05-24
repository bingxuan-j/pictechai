import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { GenerationForm } from "@/components/generation-form";

export default function ToolPage() {
  return (
    <main className="min-h-screen bg-white text-zinc-950">
      <header className="border-b border-zinc-200">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-zinc-700">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            返回首页
          </Link>
          <span className="font-semibold">PicTechAI</span>
        </div>
      </header>
      <GenerationForm />
    </main>
  );
}
