# NodeLens

**Local Linux Wi-Fi Manager & Network Security Console** built with **Next.js 16 (App Router)**, **React 19**, **SQLite WAL**, and **NetworkManager (`nmcli`)**.

> Read this in French: [README.fr.md](./README.fr.md)

## Features

- **Integrated Wi-Fi Adapter Control (`nmcli`)**:
  - Real-time access point discovery (SSID, BSSID, RSSI signal %, channel, 2.4 / 5 / 6 GHz bands, WPA2/WPA3/WEP/Open classification).
  - Connect to detected or hidden SSIDs, pin BSSID, inspect saved connection profiles, reconnect, or forget networks.
- **Adaptive Multi-Interface & CIDR Subnet Scanner (SSE)**:
  - Live Server-Sent Events discovery stream combining kernel `/proc/net/arp` & `ip -j neigh`, `arp-scan`, `fping`, `nmap -sn`, mDNS (`avahi-resolve`), and concurrent ping/TCP probes across custom CIDR ranges (`/20` to `/32`).
- **Offline IEEE OUI Identification & Port Auditing**:
  - Resolves hardware manufacturers locally across **40,423 IEEE OUI prefixes** (`lib/network/data/oui.json`) and detects locally administered randomized MAC addresses.
  - Native Node.js `net.Socket` TCP port scanner with `quick`, `iot`, `server`, and `custom` port profiles, HTTP/greeting banner capture, and risky cleartext service alerts (FTP, Telnet, SMB, Redis, Docker API, VNC).
- **Watchdog & Local Tools**:
  - Background periodic subnet monitoring (`/api/watchdog`) with unread alert feed and opt-in browser notifications.
  - Wake-on-LAN UDP magic packets (`/api/tools/wol`), ICMP latency testing (`/api/tools/ping`), host aliasing, notes, and CSV/JSON/Markdown report downloads (`/api/export`).
- **Cyber-Neogothic Obsidian UI & EN/FR i18n**:
  - Two-pane workbench (`app-frame`) linking live host rows directly to the hardware/port inspector, high-contrast audit sheet, and full English/French switching.

## Requirements

- **OS:** Linux (Fedora, Ubuntu/Debian, Arch, etc.) with `NetworkManager` (`nmcli`), `iproute2` (`ip`), and `iputils-ping` (`ping`)
- **Runtime:** Node.js >= 22, pnpm >= 12
- **Optional Scanners:** `arp-scan`, `fping`, `nmap`, `avahi-utils`

Check your system tools directly inside the app via **System Diagnostics** or `GET /api/system/diagnostics`.

## Quick Start

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Visit `http://localhost:3000` for the promotional overview (`/`, `/features`, `/security`), or open `http://localhost:3000/dashboard` (`/dashboard`, `/dashboard/wifi`, `/dashboard/audit`, `/dashboard/history`) to launch the administrative workbench. On first launch inside the dashboard (when `ADMIN_PASSWORD` is unset), the onboarding modal prompts you to configure an administrator password (minimum 8 characters), persisted with `scrypt` hashing in `data/auth.json`.

### Optional Rootless Scanning Capabilities

To allow `arp-scan`, `fping`, or `nmap` to run without running Node.js as `root`:

```bash
sudo bash deploy/install-permissions.sh
```

## Security Model

- `child_process.execFile` only (never shell string interpolation) paired with strict Zod input validation (`src/lib/security/validator.ts`).
- HMAC-SHA256 `HttpOnly` + `SameSite=Strict` admin session cookies, automatic per-install CSPRNG secret (`0600`), and constant-time comparisons.
- Same-origin CSRF enforcement across `/api/*` via Next.js 16 `src/proxy.ts` (`Origin` & `Sec-Fetch-Site` checks).
- Loopback-restricted `LOCAL_NO_AUTH=true` convenience mode (automatically bypassed on non-loopback `Host` or proxy headers).
- Strict HTTP security headers configured in `next.config.ts`.

See [SECURITY.md](./SECURITY.md) for full details.

## Production & Deployment

```bash
pnpm build
pnpm start
```

- **Docker Compose (Host Networking):** `docker compose -f deploy/docker-compose.yml up -d --build`
- **Systemd Unit:** configure `/etc/nodelens.env` and install `deploy/nodelens.service`.

## Scripts

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Start Next.js 16 development server |
| `pnpm build` | Compile optimized production bundle |
| `pnpm start` | Start production server |
| `pnpm typecheck` | Run strict TypeScript checking (`tsc --noEmit`) |
| `pnpm lint` | Run ESLint across app, components, lib, and tests |
| `pnpm test` | Run Vitest unit and integration test suite |
| `pnpm format` | Format source files with Prettier |

## License

Released under the [MIT License](./LICENSE).
