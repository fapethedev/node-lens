export type DeviceCategory =
  | "router"
  | "mobile"
  | "computer"
  | "iot"
  | "printer"
  | "camera"
  | "server"
  | "unknown"

export function inferDeviceCategory(input: {
  vendor?: string | null
  hostname?: string | null
  openPorts?: number[]
  isGateway?: boolean
}): DeviceCategory {
  if (input.isGateway) {
    return "router"
  }

  const ports = new Set(input.openPorts || [])
  if (ports.has(9100) || ports.has(631)) {
    return "printer"
  }
  if (ports.has(554)) {
    return "camera"
  }
  if (ports.has(1883) || ports.has(8883) || ports.has(5683)) {
    return "iot"
  }
  if (
    ports.has(3306) ||
    ports.has(5432) ||
    ports.has(6379) ||
    ports.has(2375) ||
    ports.has(2376) ||
    ports.has(27017)
  ) {
    return "server"
  }

  const combined = `${input.vendor || ""} ${input.hostname || ""}`.toLowerCase()

  if (
    /router|gateway|livebox|freebox|bbox|fritz|mikrotik|ubiquiti|unifi|tp-link|netgear|asus.*router|cisco|meraki|sagemcom/.test(
      combined
    )
  ) {
    return "router"
  }
  if (
    /printer|epson|brother|canon|xerox|lexmark|kyocera|hp.*jet/.test(combined)
  ) {
    return "printer"
  }
  if (/hikvision|dahua|axis|reolink|cam|ipcam|arlo|ring/.test(combined)) {
    return "camera"
  }
  if (
    /espressif|tuya|shelly|sonoff|philips.*hue|zigbee|smart|echo|chromecast|nest|roku|firetv/.test(
      combined
    )
  ) {
    return "iot"
  }
  if (
    /iphone|ipad|android|galaxy|pixel|oneplus|xiaomi|huawei|realme|oppo|mac aléatoire|aléatoire/.test(
      combined
    )
  ) {
    return "mobile"
  }
  if (
    /synology|qnap|proxmox|nas|server|ubuntu|debian|fedora|raspberry|docker/.test(
      combined
    )
  ) {
    return "server"
  }
  if (
    /macbook|imac|thinkpad|dell|lenovo|hp|asus|acer|intel|laptop|desktop|pc/.test(
      combined
    )
  ) {
    return "computer"
  }

  return "unknown"
}
