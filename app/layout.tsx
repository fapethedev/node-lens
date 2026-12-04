import type { Metadata, Viewport } from "next"
import Script from "next/script"
import { JetBrains_Mono, SUSE } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { I18nProvider } from "@/lib/i18n/context"
import { cn } from "@/lib/utils"

const suseDisplay = SUSE({
  subsets: ["latin"],
  variable: "--font-suse",
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jb-mono",
})

export const metadata: Metadata = {
  title: "NodeLens: Local Wi-Fi and LAN scanner for Linux",
  description:
    "Indexes local hosts across 40,423 IEEE vendor prefixes, scans open TCP ports with service banners, and controls Linux wireless links via nmcli.",
  openGraph: {
    type: "website",
    title: "NodeLens: Local Wi-Fi and LAN scanner for Linux",
    description:
      "Indexes local hosts across 40,423 IEEE vendor prefixes, inspects TCP banners, and manages Linux Wi-Fi interfaces locally.",
  },
  other: {
    "site-kind": "software",
    "page-type": "software",
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0a0a0a",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      data-type="software"
      data-radius="sharp"
      data-ground="sky"
      data-buttons="arrow"
      data-motion=""
      data-mode="dark"
      suppressHydrationWarning
      className={cn(
        "dark antialiased",
        suseDisplay.variable,
        jetbrainsMono.variable
      )}
    >
      <head>
        {/* eslint-disable @next/next/no-css-tags */}
        <link rel="stylesheet" href="/assets/system.css" />
        <link rel="stylesheet" href="/assets/ui/cards.css" />
        <link rel="stylesheet" href="/assets/motion/motion.css" />
        <link rel="stylesheet" href="/assets/backgrounds/backgrounds.css" />
        <link rel="stylesheet" href="/assets/layout/layout.css" />
        <link rel="stylesheet" href="/assets/icons/icon.css" />
        <link rel="stylesheet" href="/assets/diagrams/diagram.css" />
        <link rel="stylesheet" href="/assets/ui/base.css" />
        <link rel="stylesheet" href="/assets/ui/notify/fragment.css" />
        <link rel="stylesheet" href="/assets/ui/terminal-run/fragment.css" />
        <link rel="stylesheet" href="/assets/moments/moments.css" />
        {/* eslint-enable @next/next/no-css-tags */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700);document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500);",
          }}
        />
        <Script
          src="/assets/backgrounds/backgrounds.js"
          strategy="beforeInteractive"
        />
      </head>
      <body>
        <ThemeProvider>
          <I18nProvider defaultLocale="en">
            <TooltipProvider>{children}</TooltipProvider>
          </I18nProvider>
        </ThemeProvider>
        <Script
          src="/assets/system.js"
          type="module"
          strategy="afterInteractive"
        />
        <Script
          src="/assets/motion/motion.js"
          type="module"
          strategy="afterInteractive"
        />
        <Script
          src="/assets/layout/layout.js"
          type="module"
          strategy="afterInteractive"
        />
        <Script
          src="/assets/diagrams/mount.js"
          type="module"
          strategy="afterInteractive"
        />
      </body>
    </html>
  )
}
