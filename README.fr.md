# NodeLens

**Console locale de gestion Wi-Fi et de sécurité réseau Linux** conçue avec **Next.js 16 (App Router)**, **React 19**, **SQLite WAL** et **NetworkManager (`nmcli`)**.

> Version anglaise : [README.md](./README.md)

## Fonctionnalités

- **Contrôle direct de l'adaptateur Wi-Fi (`nmcli`)** :
  - Détection en temps réel des bornes sans fil (SSID, BSSID, signal %, canal, bandes 2.4 / 5 / 6 GHz, sécurité WPA2/WPA3/WEP/Ouvert).
  - Connexion aux réseaux visibles ou masqués (SSID caché), verrouillage BSSID, reconnexion aux profils enregistrés et oubli de réseau.
- **Scanner Réseau Adaptatif Multi-Interfaces (SSE)** :
  - Flux **Server-Sent Events** en direct combinant `/proc/net/arp`, `ip -j neigh`, `arp-scan`, `fping`, `nmap -sn`, `avahi-resolve` et balayage IPv4 sur sous-réseaux CIDR (`/20` à `/32`).
- **Base OUI IEEE Hors Ligne & Audit de Ports TCP** :
  - Résolution matérielle locale sur **40 423 préfixes constructeurs IEEE** (`lib/network/data/oui.json`) avec détection des adresses MAC aléatoires privées.
  - Scanner TCP natif `net.Socket` avec profils (`quick`, `iot`, `server`, `custom`), capture de bannières HTTP/service et signalement des ports critiques (FTP, Telnet, SMB, Redis, Docker API, VNC).
- **Watchdog & Outils Locaux** :
  - Surveillance périodique en arrière-plan (`/api/watchdog`), journal d'alertes et notifications navigateur.
  - Envoi de paquets magiques Wake-on-LAN (`/api/tools/wol`), test de latence ICMP (`/api/tools/ping`), édition d'alias/notes et exports locaux CSV, JSON et Markdown (`/api/export`).
- **Interface Cyber-Néo-Gothique & i18n FR/EN** :
  - Console double panneau (`app-frame`) reliant la liste des hôtes à l'inspecteur matériel/ports, vue d'audit haute lisibilité et bascule FR / EN instantanée.

## Prérequis

- **Système :** Linux (Fedora, Ubuntu/Debian, Arch, etc.) avec `NetworkManager` (`nmcli`), `iproute2` (`ip`) et `iputils-ping` (`ping`)
- **Environnement :** Node.js >= 22, pnpm >= 12
- **Outils optionnels :** `arp-scan`, `fping`, `nmap`, `avahi-utils`

## Démarrage rapide

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Ouvrez `http://localhost:3000` pour consulter les pages vitrines (`/`, `/features`, `/security`), puis accédez à `http://localhost:3000/dashboard` (`/dashboard`, `/dashboard/wifi`, `/dashboard/audit`, `/dashboard/history`) pour ouvrir la console d'administration. Au premier lancement dans la console (sans variable `ADMIN_PASSWORD`), l'assistant initial permet de définir le mot de passe administrateur (8 caractères minimum, haché via `scrypt` dans `data/auth.json`).

### Droits réseau sans root (optionnel)

```bash
sudo bash deploy/install-permissions.sh
```

## Déploiement & Production

```bash
pnpm build
pnpm start
```

- **Docker Compose (`network_mode: host`) :** `docker compose -f deploy/docker-compose.yml up -d --build`
- **Service systemd :** adaptez `deploy/nodelens.service`.

## Commandes utiles

| Commande | Rôle |
| :--- | :--- |
| `pnpm dev` | Lancer le serveur de développement Next.js 16 |
| `pnpm build` | Compiler le bundle de production |
| `pnpm start` | Démarrer le serveur de production |
| `pnpm typecheck` | Vérifier le typage TypeScript strict (`tsc --noEmit`) |
| `pnpm lint` | Exécuter ESLint |
| `pnpm test` | Lancer la suite de tests Vitest |
| `pnpm format` | Formater le code avec Prettier |

## Licence

Distribué sous licence [MIT](./LICENSE).
