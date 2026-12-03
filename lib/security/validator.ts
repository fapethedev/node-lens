import { z } from "zod"

export const ipSchema = z
  .string()
  .trim()
  .regex(
    /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/,
    "Adresse IP IPv4 invalide"
  )

export const cidrSchema = z
  .string()
  .trim()
  .regex(
    /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\/(2[0-9]|3[0-2])$/,
    "CIDR IPv4 invalide (plage autorisée /20 à /32)"
  )

export const interfaceNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(32)
  .regex(/^[a-zA-Z0-9._-]+$/, "Nom d'interface réseau invalide")

export const macSchema = z
  .string()
  .trim()
  .regex(
    /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/,
    "Adresse MAC invalide (format attendu: XX:XX:XX:XX:XX:XX)"
  )
  .transform((val) => val.toLowerCase().replace(/-/g, ":"))

export const ssidSchema = z
  .string()
  .min(1, "Le SSID ne peut pas être vide")
  .max(64, "Le SSID est trop long")
  .regex(
    /^[^\\;`$|&><\r\n]+$/,
    "Caractères spéciaux non autorisés dans le SSID"
  )

export const wifiPasswordSchema = z
  .string()
  .max(128, "Mot de passe trop long")
  .optional()
  .or(z.literal(""))

export const wifiConnectSchema = z.object({
  ssid: ssidSchema,
  password: wifiPasswordSchema,
  hidden: z.boolean().optional().default(false),
  bssid: macSchema.optional(),
  useSaved: z.boolean().optional().default(false),
})

export const deviceUpdateSchema = z.object({
  customName: z.string().max(60, "Nom trop long").optional().nullable(),
  notes: z.string().max(1000, "Notes trop longues").optional().nullable(),
  isKnown: z.boolean().optional(),
})

export const portProfileSchema = z.enum(["quick", "iot", "server", "custom"])

export const portScanRequestSchema = z.object({
  ip: ipSchema,
  profile: portProfileSchema.optional().default("quick"),
  ports: z.array(z.number().int().min(1).max(65535)).max(128).optional(),
  grabBanners: z.boolean().optional().default(true),
})

export const loginSchema = z.object({
  password: z.string().min(1, "Mot de passe requis").max(128),
})

export const setupPasswordSchema = z.object({
  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères")
    .max(128, "Mot de passe trop long"),
})

export const wolRequestSchema = z.object({
  mac: macSchema,
  broadcastIp: ipSchema.optional(),
})

export const pingTestSchema = z.object({
  ip: ipSchema,
  count: z.number().int().min(1).max(10).optional().default(4),
})
