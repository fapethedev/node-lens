# Security Policy

## Threat Model & Local-First Posture

NodeLens is designed to inspect wireless interfaces and local subnets on a Linux host without third-party cloud telemetry. Because it interfaces with local networking binaries (`nmcli`, `ip`, `arp-scan`, `fping`, `nmap`, `ping`) and opens local TCP sockets, deploy it only on trusted host networks.

### Built-in Hardening

- **No Shell Interpolation:** System commands run strictly via `child_process.execFile` with validated argument arrays and input validation via Zod (`src/lib/security/validator.ts`).
- **CSPRNG Secrets & Scrypt Auth:** On initial boot without `ADMIN_PASSWORD` / `SESSION_SECRET`, `src/lib/security/auth.ts` generates a 256-bit random session key in `data/auth.json` (`0600`) and hashes passwords using Node's `crypto.scryptSync`.
- **Constant-Time Verification:** HMAC SHA-256 session cookies (`HttpOnly`, `SameSite=Strict`) and password checks verify buffer lengths prior to `crypto.timingSafeEqual`.
- **Loopback Guard:** `LOCAL_NO_AUTH=true` only takes effect when `Host` and forwarding headers resolve strictly to loopback (`127.0.0.1` / `localhost` / `[::1]`).
- **CSRF / Origin Enforcement:** `src/proxy.ts` enforces same-origin validation (`Origin` / `Sec-Fetch-Site`) across `/api/*` state-changing requests.
- **CSV Formula Neutralization:** Exported CSV fields escape leading `=`, `+`, `-`, and `@` payloads cleanly.
- **Strict Security Headers:** Configured in `next.config.ts` (`CSP`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `COOP`, `Permissions-Policy`).

## Supported Versions

| Version | Supported |
| :--- | :--- |
| 1.0.x | Yes |
| < 1.0 | No |

## Reporting a Vulnerability

Please avoid filing public GitHub issues for sensitive security vulnerabilities. Report privately via repository security advisories with:

1. Affected component (`src/proxy.ts`, API route, auth module, parser, or UI).
2. Minimal reproduction steps on Linux (`Node.js 22+`).
3. Potential impact assessment (LAN vs localhost).
