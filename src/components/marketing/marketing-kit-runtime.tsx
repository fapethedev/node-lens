"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { useI18n } from "@/lib/i18n/context"

declare global {
  interface Window {
    tasteBackgrounds?: {
      detect?: () => void
    }
    TPDiagram?: {
      mount?: (
        el: Element,
        spec: Record<string, unknown>,
        opts?: Record<string, unknown>
      ) => unknown
    }
  }
}

export function MarketingKitRuntime() {
  const pathname = usePathname()
  const { locale } = useI18n()

  React.useEffect(() => {
    let cancelled = false

    const hydrateMarketingEffects = async () => {
      try {
        window.tasteBackgrounds?.detect?.()

        const origin = window.location.origin

        const diagramNodes = [
          ...document.querySelectorAll<HTMLElement>("[data-diagram]"),
        ].filter((el) => !el.querySelector(".dg-svg"))

        if (diagramNodes.length > 0) {
          const diagramMod = (await import(
            /* webpackIgnore: true */ `${origin}/assets/diagrams/diagram.js`
          )) as {
            default?: {
              mount?: (
                el: Element,
                spec: Record<string, unknown>,
                opts?: Record<string, unknown>
              ) => unknown
            }
          }
          if (!cancelled && diagramMod.default?.mount) {
            for (const el of diagramNodes) {
              const raw = el.dataset.diagram?.trim()
              if (!raw?.startsWith("{")) continue
              try {
                const spec = JSON.parse(raw) as Record<string, unknown>
                diagramMod.default.mount(el, spec, {})
              } catch {
                // Skip invalid diagram JSON cleanly
              }
            }
          }
        }

        const unmountedMoments = [
          ...document.querySelectorAll<HTMLElement>("[data-moment]"),
        ].filter(
          (el) => !(el as HTMLElement & { __momentP?: unknown }).__momentP
        )

        if (unmountedMoments.length > 0) {
          const momentsMod = (await import(
            /* webpackIgnore: true */ `${origin}/assets/moments/moments.js`
          )) as {
            mount?: (el: Element) => Promise<unknown>
          }
          if (!cancelled && momentsMod.mount) {
            await Promise.all(
              unmountedMoments.map((el) => momentsMod.mount!(el))
            )
          }
        }

        const fxNodes = [
          ...document.querySelectorAll<HTMLElement>("[data-fx]"),
        ].filter((el) => !(el as HTMLElement & { __fx?: unknown }).__fx)

        const uiNodes = [
          ...document.querySelectorAll<HTMLElement>(
            "[data-ui], [data-ui-load]"
          ),
        ].filter((el) => !el.dataset.uiReady)

        if (fxNodes.length > 0 || uiNodes.length > 0) {
          const [fxMod, uiMod] = await Promise.all([
            fxNodes.length > 0
              ? (import(
                  /* webpackIgnore: true */ `${origin}/assets/effects/fx.js`
                ) as Promise<{
                  default?: {
                    mountAll?: (root?: ParentNode) => Promise<unknown>
                  }
                }>)
              : Promise.resolve(null),
            uiNodes.length > 0
              ? (import(
                  /* webpackIgnore: true */ `${origin}/assets/ui/ui.js`
                ) as Promise<{
                  default?: {
                    startAll?: (root?: ParentNode) => Promise<unknown>
                    grounds?: (
                      root?: ParentNode,
                      fx?: unknown,
                      opts?: Record<string, unknown>
                    ) => Promise<unknown>
                  }
                }>)
              : Promise.resolve(null),
          ])

          if (!cancelled) {
            if (fxMod?.default?.mountAll) {
              for (const el of fxNodes) {
                await fxMod.default.mountAll(el)
              }
            }
            if (uiMod?.default?.startAll) {
              await uiMod.default.startAll(document)
              for (const el of uiNodes) {
                el.dataset.uiReady = "1"
              }
            }
          }
        }

        const motionMod = (await import(
          /* webpackIgnore: true */ `${origin}/assets/motion/motion.js`
        )) as {
          refresh?: () => void
        }
        if (!cancelled) {
          motionMod.refresh?.()
        }
      } catch {
        // Progressive enhancement: CSS fallbacks remain active
      }
    }

    const frame = window.requestAnimationFrame(() => {
      void hydrateMarketingEffects()
    })

    return () => {
      cancelled = true
      window.cancelAnimationFrame(frame)
    }
  }, [pathname, locale])

  return null
}
