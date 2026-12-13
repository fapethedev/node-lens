#!/usr/bin/env node
import fs from "node:fs"
import path from "node:path"

const CANDIDATE_SOURCES = [
  "/usr/share/hwdata/oui.txt",
  "/usr/share/ieee-data/oui.txt",
  "/usr/share/arp-scan/ieee-oui.txt",
]

const sourcePath = CANDIDATE_SOURCES.find((p) => fs.existsSync(p))
if (!sourcePath) {
  console.error("No IEEE oui.txt file found in:", CANDIDATE_SOURCES.join(", "))
  process.exit(1)
}

const content = fs.readFileSync(sourcePath, "utf-8")
const entries = {}
const hexLineRegex = /^([0-9A-Fa-f]{2}-[0-9A-Fa-f]{2}-[0-9A-Fa-f]{2})\s+\(hex\)\s+(.+)$/

for (const line of content.split("\n")) {
  const match = line.trim().match(hexLineRegex)
  if (match) {
    const prefix = match[1].replace(/-/g, "").toLowerCase()
    const vendor = match[2].trim().replace(/\s+/g, " ")
    if (prefix.length === 6 && vendor) {
      entries[prefix] = vendor
    }
  }
}

const outDir = path.join(process.cwd(), "src", "lib", "network", "data")
fs.mkdirSync(outDir, { recursive: true })
const outFile = path.join(outDir, "oui.json")
fs.writeFileSync(outFile, JSON.stringify(entries))

const count = Object.keys(entries).length
const sizeKb = (fs.statSync(outFile).size / 1024).toFixed(1)
console.log(`Generated ${count} IEEE OUI prefixes -> ${outFile} (${sizeKb} KB)`)
