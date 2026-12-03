import { NextRequest } from "next/server"
import {
  runAdaptiveNetworkScan,
  ScanProgressEvent,
} from "@/lib/network/scanner"
import { rateLimit, getClientKey } from "@/lib/security/rate-limiter"
import { checkAuth, unauthorizedResponse } from "@/lib/security/auth"

export const dynamic = "force-dynamic"
export const maxDuration = 60

let isScanningActive = false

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

  if (isScanningActive) {
    return new Response(
      JSON.stringify({
        error: "Un scan réseau est déjà en cours d'exécution.",
      }),
      { status: 409, headers: { "Content-Type": "application/json" } }
    )
  }

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      isScanningActive = true

      function sendEvent(data: ScanProgressEvent) {
        try {
          const payload = `data: ${JSON.stringify(data)}\n\n`
          controller.enqueue(encoder.encode(payload))
        } catch {
          // Stream fermé par le client
        }
      }

      try {
        await runAdaptiveNetworkScan((progress) => {
          if (req.signal.aborted) {
            return
          }
          sendEvent(progress)
        })
      } catch (err: unknown) {
        const errorMsg =
          err instanceof Error ? err.message : "Erreur inattendue lors du scan"
        sendEvent({
          stage: "error",
          percent: 100,
          message: `Échec du scan : ${errorMsg}`,
        })
      } finally {
        isScanningActive = false
        try {
          controller.close()
        } catch {
          // Déjà fermé
        }
      }
    },
    cancel() {
      isScanningActive = false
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
