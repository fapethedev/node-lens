# Contributing to NodeLens

Thank you for contributing to NodeLens! This guide covers local development, Linux permissions, testing, and pull request conventions.

## Prerequisites

- **Linux host** with NetworkManager (`nmcli`), `iproute2` (`ip`), and `iputils-ping` (`ping`)
- **Node.js >= 22** and **pnpm >= 12**
- Optional subnet/OUI enhancement tools: `arp-scan`, `fping`, `nmap`, `avahi-utils` (`avahi-resolve`)

## Local Development Setup

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open `http://localhost:3000` for the showcase pages, or `http://localhost:3000/dashboard` for the admin console. On first launch without `ADMIN_PASSWORD`, the onboarding dialog inside `/dashboard` prompts you to create your local admin password.

## Verification Checklist

All pull requests targeting `develop` must pass cleanly:

```bash
pnpm format
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

## Git Branching & Commit Convention

- Branch off `develop` using focused feature/fix branches (`feat/...`, `fix/...`, `test/...`, `docs/...`).
- Follow **Conventional Commits** (`<type>(<scope>): <description>`, imperative present tense, under 72 characters).
- Never commit `data/`, `.env.local`, or SQLite databases.
- Prefer `execFile` over `exec`, validate inputs with Zod (`src/lib/security/validator.ts`), and keep UI text localized in both `src/lib/i18n/en.ts` and `src/lib/i18n/fr.ts`.
