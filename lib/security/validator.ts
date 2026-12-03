import { z } from "zod"

export const ipSchema = z
  .string()
  .trim()
  .regex(
    /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/,
    "Adresse IP IPv4 invalide"
  )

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
  .regex(/^[^\\;`$|&><]+$/, "Caractères spéciaux non autorisés dans le SSID")

export const wifiPasswordSchema = z
  .string()
  .max(128, "Mot de passe trop long")
  .optional()
  .or(z.literal(""))

export const wifiConnectSchema = z.object({
  ssid: ssidSchema,
  password: wifiPasswordSchema,
  hidden: z.boolean().optional().default(false),
})

export const deviceUpdateSchema = z.object({
  customName: z.string().max(60, "Nom trop long").optional().nullable(),
  notes: z.string().max(1000, "Notes trop longues").optional().nullable(),
  isKnown: z.boolean().optional(),
})

export const portScanRequestSchema = z.object({
  ip: ipSchema,
  ports: z.array(z.number().int().min(1).max(65535)).max(100).optional(),
})

export const loginSchema = z.object({
  password: z.string().min(1, "Mot de passe requis").max(100),
})
