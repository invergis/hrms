#!/usr/bin/env bash
# One-time setup for a fresh Ubuntu VPS (Hostinger KVM). Run as root from the
# cloned repo (see docs/DEPLOYMENT.md for cloning with a deploy key):
#   bash /opt/hrms/deploy/setup-vps.sh
set -euo pipefail

apt-get update
apt-get install -y ca-certificates curl git ufw

# Docker Engine + compose plugin.
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sh
fi

# Only SSH and web traffic in; the app containers are not published directly.
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable

# Building the images needs more memory than the smallest plans have.
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cp -n "$REPO_DIR/deploy/.env.production.example" "$REPO_DIR/.env.production"
chmod 600 "$REPO_DIR/.env.production"

echo
echo "Done. Next: edit $REPO_DIR/.env.production, then run $REPO_DIR/deploy/deploy.sh"
