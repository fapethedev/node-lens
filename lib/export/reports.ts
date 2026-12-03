import type { DeviceRecord, ScanSessionRecord } from "@/lib/db"
import type { ActiveWifiStatus } from "@/lib/network/wifi"
import { RISKY_PORT_NUMBERS } from "@/lib/network/port-scanner"

function escapeCsvField(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value)
  // Neutralize potential spreadsheet formula injection (=, +, -, @)
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`
  }
  return safe
}

export function exportDevicesAsJson(
  devices: DeviceRecord[],
  wifiStatus: ActiveWifiStatus | null
): string {
  return JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      wifi: wifiStatus,
      totalDevices: devices.length,
      devices,
    },
    null,
    2
  )
}

export function exportDevicesAsCsv(devices: DeviceRecord[]): string {
  const headers = [
    "mac",
    "ip",
    "hostname",
    "custom_name",
    "vendor",
    "device_type",
    "status",
    "trusted",
    "open_ports",
    "first_seen",
    "last_seen",
    "notes",
  ]

  const rows = devices.map((d) => {
    const portsSummary = (d.open_ports || [])
      .map((p) => `${p.port}/${p.service}`)
      .join(";")
    return [
      d.mac,
      d.ip,
      d.hostname,
      d.custom_name,
      d.vendor,
      d.device_type,
      d.status,
      d.is_known ? "true" : "false",
      portsSummary,
      d.first_seen,
      d.last_seen,
      d.notes,
    ]
      .map(escapeCsvField)
      .join(",")
  })

  return [headers.join(","), ...rows].join("\n")
}

export function exportAuditAsMarkdown(
  devices: DeviceRecord[],
  wifiStatus: ActiveWifiStatus | null,
  sessions: ScanSessionRecord[]
): string {
  const untrusted = devices.filter((d) => d.is_known === 0)
  const riskyDevices = devices.filter((d) =>
    d.open_ports?.some((p) => RISKY_PORT_NUMBERS.has(p.port))
  )

  const lines: string[] = [
    "# NodeLens — Rapport d'Audit Réseau",
    "",
    `- **Date** : ${new Date().toISOString()}`,
    `- **Réseau Wi-Fi actif** : ${wifiStatus?.connected ? `${wifiStatus.ssid} (${wifiStatus.security || "Inconnu"})` : "Non connecté"}`,
    `- **IP Hôte** : ${wifiStatus?.ip || "N/A"}`,
    `- **Total appareils** : ${devices.length}`,
    `- **Appareils non approuvés** : ${untrusted.length}`,
    `- **Appareils avec ports critiques** : ${riskyDevices.length}`,
    "",
    "## Inventaire des Appareils",
    "",
    "| État | Nom / Alias | IP | MAC | Fabricant | Catégorie | Confiance | Ports ouverts |",
    "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |",
  ]

  for (const d of devices) {
    const name = (d.custom_name || d.hostname || "Hôte sans nom").replace(
      /\|/g,
      "\\|"
    )
    const vendor = (d.vendor || "Générique").replace(/\|/g, "\\|")
    const ports =
      d.open_ports && d.open_ports.length > 0
        ? d.open_ports.map((p) => `${p.port} (${p.service})`).join(", ")
        : "—"
    lines.push(
      `| ${d.status} | ${name} | ${d.ip} | ${d.mac} | ${vendor} | ${d.device_type || "unknown"} | ${d.is_known ? "Approuvé" : "Inconnu"} | ${ports} |`
    )
  }

  if (sessions.length > 0) {
    lines.push("", "## Historique Récent des Scans", "")
    lines.push("| Début | Interface | CIDR | Appareils | Nouveaux |")
    lines.push("| :--- | :--- | :--- | :--- | :--- |")
    for (const s of sessions.slice(0, 10)) {
      lines.push(
        `| ${s.started_at} | ${s.interface || "N/A"} | ${s.cidr || "N/A"} | ${s.devices_count} | ${s.new_devices_count} |`
      )
    }
  }

  return lines.join("\n")
}
