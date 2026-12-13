"use client"

import Link from "next/link"
import { Terminal } from "lucide-react"
import { CyberMark } from "@/components/cyber-mark"
import { useI18n } from "@/lib/i18n/context"

export default function GlobalNotFound() {
  const { t } = useI18n()

  return (
    <main className="bg-dots flex min-h-screen items-center justify-center px-6 py-16">
      <div className="nl-reticle w-full max-w-xl border border-[rgba(239,239,239,0.16)] bg-[#111114] p-8">
        <div className="mb-6 flex items-center gap-3">
          <CyberMark size={22} />
          <span className="font-mono text-xs tracking-widest text-[#b11226] uppercase">
            {t.resilience.notFoundCode}
          </span>
        </div>

        <h1 className="t-h2 text-[#efefef]">{t.resilience.notFoundTitle}</h1>
        <p className="t-body mt-3 text-[#98989e]">
          {t.resilience.notFoundDesc}
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="btn btn--secondary">
            {t.resilience.backHome}
          </Link>
          <Link href="/dashboard" className="btn btn--primary">
            <Terminal className="size-4" aria-hidden="true" />
            <span>{t.resilience.backConsole}</span>
          </Link>
        </div>
      </div>
    </main>
  )
}
