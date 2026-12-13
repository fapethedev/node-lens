import type { ReactNode } from "react"
import { MarketingHeader } from "@/components/marketing/marketing-header"
import { MarketingFooter } from "@/components/marketing/marketing-footer"
import { MarketingKitRuntime } from "@/components/marketing/marketing-kit-runtime"

export default function MarketingLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  return (
    <>
      <MarketingHeader />
      <MarketingKitRuntime />
      <main id="top">{children}</main>
      <MarketingFooter />
    </>
  )
}
