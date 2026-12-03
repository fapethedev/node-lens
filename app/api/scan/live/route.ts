import { NextRequest } from "next/server"
import {
  runAdaptiveNetworkScan,
  ScanProgressEvent,
} from "@/lib/network/scanner"
import { rateLimit, getClientKey } from "@/lib/security/rate-limiter"
import { checkAuth, unauthorizedResponse } from "@/lib/security/auth"
import { cidrSchema, interfaceNameSchema } from "@/lib/security/validator"

export const dynamic = "force-dynamic"
export const maxDuration = 60

let activeAbortController: AbortController | null = null

export async function GET(req: NextRequest) {
  if (!(await checkAuth(req))) {
    return unauthorizedResponse(
      "Authentification requise pour lancer un scan réseau"
    )
  }

  const clientKey = getClientKey(req)
  const limiter = rateLimit(`network_scan_${clientKey}`, 10, 60_000)

  if (!limiter.success) {
    return new Response(
      JSON.stringify({
        error: "Trop de scans réseau demandés. Veuillez patienter.",
      }),
      { status: 429, headers: { "Content-Type": "application/json" } }
    )
  }

  const { searchParams } = new URL(req.url)
  const rawIface = searchParams.get("iface")?.trim()
  const rawCidr = searchParams.get("cidr")?.trim()

  let interfaceName: string | undefined
  if (rawIface) {
    const parsedIface = interfaceNameSchema.safeParse(rawIface)
    if (!parsedIface.success) {
      return new Response(
        JSON.stringify({ error: "Nom d'interface invalide" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      )
    }
    interfaceName = parsedIface.data
  }

  let targetCidr: string | undefined
  if (rawCidr) {
    const parsedCidr = cidrSchema.safeParse(rawCidr)
    if (!parsedCidr.success) {
      return new Response(
        JSON.stringify({
          error: parsedCidr.error.issues[0]?.message || "CIDR invalide",
        }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      )
    }
    targetCidr = parsedCidr.data
  }

  if (activeAbortController) {
    return new Response(
      JSON.stringify({
        error: "Un scan réseau est déjà en cours d'exécution.",
      }),
      { status: 409, headers: { "Content-Type": "application/json" } }
    )
  }

  const encoder = new TextEncoder()
  const scanController = new AbortController()
  activeAbortController = scanController

  const onReqAbort = () => {
    scanController.abort()
  }
  req.signal.addEventListener("abort", onReqAbort, { once: true })

  const stream = new ReadableStream({
    async start(controller) {
      function sendEvent(data: ScanProgressEvent) {
        if (scanController.signal.aborted) return
        try {
          const payload = `data: ${JSON.stringify(data)}\n\n`
          controller.enqueue(encoder.encode(payload))
        } catch {
          // Stream fermé par le client
        }
      }

      try {
        await runAdaptiveNetworkScan((progress) => sendEvent(progress), {
          signal: scanController.signal,
          interfaceName,
          targetCidr,
        })
      } catch (err: unknown) {
        if (!scanController.signal.aborted) {
          const errorMsg =
            err instanceof Error
              ? err.message
              : "Erreur inattendue lors du scan"
          sendEvent({
            stage: "error",
            percent: 100,
            message: `Échec du scan : ${errorMsg}`,
          })
        }
      } finally {
        req.signal.removeEventListener("abort", onReqAbort)
        if (activeAbortController === scanController) {
          activeAbortController = null
        }
        try {
          controller.close()
        } catch {
          // Déjà fermé
        }
      }
    },
    cancel() {
      scanController.abort()
      if (activeAbortController === scanController) {
        activeAbortController = null
      }
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  })
}
