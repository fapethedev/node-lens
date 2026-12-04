# Changelog

All notable changes to NodeLens are documented in this file following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.0.0] - 2026-12-04

### Added
- **Cyber-Neogothic Theme & Workbench Rebuild:** Redesigned the entire interface in obsidian/crimson (`black-crimson`, `SUSE` + `JetBrains Mono`, sharp corner reticles, `silk-folds` & `fluted-glass` panels, two-pane interactive `app-frame`, pulsing `lanes` & `hub` network diagrams, and `iris-opens` high-contrast audit sheet).
- **Vitest Test Suite:** Added 9 unit & integration suites (`tests/*.test.ts`) covering CIDR math, `nmcli` parsers, Linux scanner parsers, port profiles & banner sanitization, Wake-on-LAN & ping parsing, OUI lookup, Zod schemas, scrypt/HMAC auth, rate limiting, SQLite WAL migrations, and CSV/JSON/Markdown exports.
- **GitHub Actions CI Workflow:** Automated Prettier, `tsc`, ESLint, Vitest, and `next build` pipeline on `push` and `pull_request`.
- **Open-Source Packaging & Deployment:** Added `LICENSE` (MIT), `.env.example`, `CONTRIBUTING.md`, `SECURITY.md`, bilingual `README.md` / `README.fr.md`, and `deploy/` (`Dockerfile`, `docker-compose.yml`, `nodelens.service`, `install-permissions.sh`).

### Fixed
- Extracted pure client-safe `lib/network/port-constants.ts` to prevent `node:net` from entering Turbopack browser chunks.
- Aligned `sanitizeBanner` and `extractHttpBanner` on strict printable ASCII delimiters.

## [0.4.0] - 2026-12-03

### Added
- **Bilingual EN/FR i18n:** Typed French and English dictionaries (`lib/i18n/`), persisted locale context, and navbar `LanguageToggle`.
- **Watchdog & Local Tools:** Periodic background subnet watchdog (`/api/watchdog`, desktop notifications, unread alert log), ICMP latency tester (`/api/tools/ping`), UDP Wake-on-LAN (`/api/tools/wol`), and single-host removal (`DELETE /api/devices/[mac]`).
- **Scan History & Local Exports:** Session ledger (`/api/scan/sessions`) and downloadable CSV (formula-escaped), JSON, and Markdown reports (`/api/export`).

## [0.3.0] - 2026-12-03

### Added
- **Portable Linux Binary Resolver & Diagnostics:** Dynamic binary discovery (`/api/system/diagnostics`) with distro-specific install hints and rootless capability checks.
- **Multi-Interface & Custom CIDR Scanning:** Select active adapters (`/api/network/interfaces`) or CIDR ranges (`/20`–`/32`), plus hidden SSID join, BSSID pinning, and saved Wi-Fi reconnect.
- **Full Offline IEEE OUI Database & Port Profiles:** Bundled 40,423 vendor prefixes in `lib/network/data/oui.json`, categorized hardware inference, and `quick` / `iot` / `server` / `custom` TCP port profiles with HTTP & banner extraction.

## [0.2.0] - 2026-12-03

### Security & Fixes
- First-run admin onboarding (`POST /api/auth/setup`), CSPRNG secret + `scrypt` hashed credentials (`data/auth.json`), loopback guard on `LOCAL_NO_AUTH=true`, dynamic `Secure` cookies for HTTP LAN access, rate-limiter TTL pruning, and Next.js 16 `proxy.ts` CSRF/Origin checks.
- Versioned SQLite WAL schema migrations (`PRAGMA user_version`), SSE `AbortController` cleanup, accurate active Wi-Fi encryption/frequency status, and cross-protocol clipboard fallback.

## [0.1.0] - 2026-11-17

### Added
- Initial modular Next.js 16 MVP with Linux Wi-Fi management (`nmcli`), live SSE host discovery, SQLite WAL storage, and native TCP port scanning.
