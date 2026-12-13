"use client"

import * as React from "react"
import Link from "next/link"
import { AlertTriangle, RotateCcw } from "lucide-react"
import { useI18n } from "@/lib/i18n/context"

export default function AdminSegmentError({
  error,
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  const { t } = useI18n()

  React.useEffect(() => {
    console.error("Admin segment error:", error)
  }, [error])

  const message =
    error instanceof Error && error.message
      ? error.message
      : t.resilience.adminErrorTitle

  return (
    <section className="section bg-dots">
      <div className="wrap flex justify-center">
        <div className="nl-reticle w-full max-w-2xl border border-[rgba(177,18,38,0.5)] bg-[#141519] p-8">
          <div className="flex items-center gap-2 font-mono text-xs tracking-widest text-[#ff6b7a] uppercase">
            <AlertTriangle className="size-4" aria-hidden="true" />
            <span>{t.resilience.adminErrorKicker}</span>
          </div>

          <h1 className="t-h2 mt-3 text-[#efefef]">
            {t.resilience.adminErrorTitle}
          </h1>
          <p className="mt-3 font-mono text-xs break-all text-[#98989e]">
            {message}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => retry()}
              className="btn btn--primary"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              <span>{t.resilience.adminErrorRetry}</span>
            </button>
            <Link href="/" className="btn btn--secondary">
              {t.resilience.backHome}
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
