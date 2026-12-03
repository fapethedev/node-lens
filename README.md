# NodeLens 📡 — Reconnaissance Réseau & Gestion Wi-Fi Cyber

**NodeLens** est une application web modulaire 100% Next.js (App Router, React 19, Tailwind CSS v4, shadcn/ui) conçue pour la surveillance, la gestion et l'audit de sécurité des réseaux sans fil et des périphériques locaux sous Linux.

---

## ⚡ Fonctionnalités Clés

- **Gestionnaire Wi-Fi Intégré** :
  - Détection en temps réel des points d'accès sans fil (SSID, BSSID, puissance du signal RSSI en %, canal, fréquence 2.4 GHz / 5 GHz / 6 GHz).
  - Identification du chiffrement de sécurité (WPA2, WPA3, Ouvert).
  - Connexion sécurisée aux réseaux avec saisie de clé WPA masquée / démasquée.
  - Déconnexion et gestion des profils Wi-Fi enregistrés (oubli de réseau).
  - Affichage en temps réel de l'état de l'interface réseau (IP hôte, passerelle par défaut, serveurs DNS).

- **Scanner Réseau Adaptatif & Streaming SSE** :
  - Flux temps réel **Server-Sent Events (SSE)** affichant l'avancement du scan (pourcentage, étape, appareils découverts au fil de l'eau).
  - Moteur multi-sources : interrogation du cache ARP / voisins (`ip neigh`), balayage ping concurrent, résolution mDNS (`avahi-resolve`) et DNS inverse.
  - Détection automatique et utilisation de `nmap` s'il est présent sur le système.

- **Inventaire Matériel & Résolution Constructeur (OUI)** :
  - Lookup immédiat Fabricant / Constructeur via base OUI locale embarquée (Apple, Samsung, Google, Intel, Raspberry Pi, Espressif ESP32/ESP8266 IoT, TP-Link, Huawei, Xiaomi, etc.).
  - Détection des adresses MAC privées / aléatoires (iOS / Android Privacy).
  - Surnoms personnalisés et notes de sécurité éditables par l'utilisateur.

- **Audit Cyber & Détection de Risques** :
  - Alerte proactive sur les nouveaux équipements non approuvés connectés au réseau.
  - Scanner de ports TCP multi-threads natif (Node.js `net.Socket`) pour l'audit à la demande.
  - Identification des services à risque : Telnet (23), FTP non chiffré (21), SMB (445), caméras RTSP (554), interfaces d'administration web.

- **Persistance SQLite Locale (WAL Mode)** :
  - Historique des sessions de scan, horodatages de premier contact (`first_seen`) et dernière activité (`last_seen`).
  - Mémorisation de la table des ports ouverts par périphérique.

- **Sécurité Web Stricte** :
  - Zéro injection shell : exécution exclusive via `child_process.execFile` avec tableaux d'arguments stricts.
  - Validation systématique de toutes les entrées utilisateur par schémas **Zod** (IP, CIDR, MAC, SSID).
  - Session d'administration chiffrée (cookie `HttpOnly`, `SameSite=Strict`, signature HMAC SHA-256) pour autoriser les actions sensibles (connexion Wi-Fi, modification des paramètres).
  - Limitation de débit (Rate Limiting) sur les scans et les tentatives d'authentification.

---

## 🛠️ Stack Technique

- **Framework** : Next.js 16 (App Router) & React 19
- **Style & UI** : Tailwind CSS v4, shadcn/ui, Lucide Icons, Next Themes (Dark/Light/Cyber)
- **Base de données** : SQLite local (`better-sqlite3` avec mode WAL)
- **Intégration OS** : Linux NetworkManager (`nmcli`), `iproute2` (`ip`), `ping`, `avahi-resolve`
- **Validation & Sécurité** : Zod, Node.js Crypto natif, Node.js Net Sockets

---

## 🚀 Démarrage Rapide

### Prérequis
- Système d'exploitation Linux avec `NetworkManager` activé (`nmcli`).
- Node.js v20+ ou v24+ et `pnpm`.

### Installation & Lancement

```bash
# 1. Installation des dépendances
pnpm install

# 2. Lancement en mode développement
pnpm dev

# 3. Compilation & Lancement en production
pnpm build
pnpm start
```

L'application est accessible sur `http://localhost:3000`.

### Variables d'Environnement (Optionnelles)

Créez un fichier `.env.local` si vous souhaitez personnaliser les accès :

```env
# Mot de passe de la session d'administration (défaut: admin123)
ADMIN_PASSWORD=mon_mot_de_passe_super_securise

# Clé secrète pour la signature HMAC des cookies de session
SESSION_SECRET=cle_secrete_aleatoire_tres_longue_cyber_2026
```

---

## 📁 Architecture des Modules

```
NodeLens/
├── app/
│   ├── api/
│   │   ├── auth/           # Authentification & session admin
│   │   ├── wifi/           # Endpoints Wi-Fi (status, scan, connect, disconnect, saved)
│   │   ├── devices/        # Endpoints appareils & scan de ports
│   │   └── scan/live/      # Stream SSE temps réel du scan réseau
│   ├── globals.css         # Thème Tailwind v4 (Cyber Olive)
│   ├── layout.tsx          # Providers (Theme, Tooltips)
│   └── page.tsx            # Dashboard Cyber unifié
├── components/
│   ├── auth-modal.tsx      # Modal de déverrouillage admin
│   ├── theme-toggle.tsx    # Basculeur clair / sombre (raccourci 'd')
│   ├── dashboard/
│   │   ├── network-header.tsx      # Barre d'état & déclencheur scan
│   │   ├── wifi-manager.tsx        # Gestionnaire complet Wi-Fi
│   │   ├── device-inventory.tsx    # Grille & tableau des appareils
│   │   ├── device-detail-modal.tsx # Inspection & port scanner
│   │   └── security-audit.tsx      # Métriques cyber & alertes
│   └── ui/                         # Composants atomiques shadcn/ui
├── lib/
│   ├── db/                 # Base SQLite & gestion des appareils
│   ├── network/            # Modules réseau (wifi, scanner, port-scanner, oui, dns)
│   └── security/           # Validateurs Zod, HMAC auth, rate limiting
└── data/                   # Fichier SQLite local (ignoré par Git)
```
