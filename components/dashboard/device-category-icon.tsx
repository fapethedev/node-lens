"use client"

import {
  Router,
  Smartphone,
  Laptop,
  Cpu,
  Printer,
  Camera,
  Server,
  HardDrive,
} from "lucide-react"

export function DeviceCategoryIcon({
  category,
  className = "size-3.5 text-primary shrink-0",
}: {
  category?: string | null
  className?: string
}) {
  switch (category) {
    case "router":
      return <Router className={className} />
    case "mobile":
      return <Smartphone className={className} />
    case "computer":
      return <Laptop className={className} />
    case "iot":
      return <Cpu className={className} />
    case "printer":
      return <Printer className={className} />
    case "camera":
      return <Camera className={className} />
    case "server":
      return <Server className={className} />
    default:
      return <HardDrive className={className} />
  }
}
