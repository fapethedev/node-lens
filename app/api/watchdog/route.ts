import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import {
  getWatchdogStatus,
  configureWatchdog,
  markAllWatchdogAlertsRead,
  clearWatchdogAlerts,
  runWatchdogTick,
} from "@/lib/network/watchdog"
import {
  checkAuth,
  checkReadAuth,
  unauthorizedResponse,
} from "@/lib/security/auth"

export const dynamic = "force-dynamic"

const watchdogActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("configure"),
    enabled: z.boolean(),
    intervalMinutes: z.number().int().min(1).max(60).optional(),
  }),
  z.object({ action: z.literal("mark_read") }),
  z.object({ action: z.literal("clear_alerts") }),
  z.object({ action: z.literal("run_now") }),
])

export async function GET(req: NextRequest) {
  if (!(await checkReadAuth(req))) {
    return unauthorizedResponse()
  }
  return NextResponse.json(getWatchdogStatus())
}

export async function POST(req: NextRequest) {
  if (!(await checkAuth(req))) {
    return unauthorizedResponse(
      "Authentification requise pour configurer le Watchdog"
    )
  }

  try {
    const body = await req.json()
    const parsed = watchdogActionSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Action Watchdog invalide" },
        { status: 400 }
      )
    }

    const data = parsed.data
    if (data.action === "configure") {
      return NextResponse.json(
        configureWatchdog({
          enabled: data.enabled,
          intervalMinutes: data.intervalMinutes,
        })
      )
    }
    if (data.action === "mark_read") {
      return NextResponse.json(markAllWatchdogAlertsRead())
    }
    if (data.action === "clear_alerts") {
      return NextResponse.json(clearWatchdogAlerts())
    }
    await runWatchdogTick()
    return NextResponse.json(getWatchdogStatus())
  } catch {
    return NextResponse.json(
      { error: "Erreur lors de la mise à jour du Watchdog" },
      { status: 500 }
    )
  }
}
