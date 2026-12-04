#!/usr/bin/env bash
set -euo pipefail

# Grant minimal raw-socket capabilities to optional LAN scanner binaries so NodeLens
# can operate under an unprivileged service user without full root privileges.

if [[ "${EUID}" -ne 0 ]]; then
  echo "Run as root: sudo bash deploy/install-permissions.sh" >&2
  exit 1
fi

if ! command -v setcap >/dev/null 2>&1; then
  echo "Missing 'setcap' (install libcap / libcap2-bin first)." >&2
  exit 1
fi

for bin_name in arp-scan fping nmap; do
  bin_path="$(command -v "${bin_name}" || true)"
  if [[ -n "${bin_path}" ]]; then
    resolved_path="$(readlink -f "${bin_path}")"
    echo "Granting cap_net_raw,cap_net_admin+eip to ${resolved_path}"
    setcap cap_net_raw,cap_net_admin+eip "${resolved_path}"
  else
    echo "Skipping ${bin_name} (not installed)"
  fi
done

echo "Done. NetworkManager (nmcli) may also require membership in the 'netdev' or 'wheel' group depending on distro PolicyKit rules."
