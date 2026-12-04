FROM node:22-bookworm-slim AS base

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    iproute2 \
    iputils-ping \
    arp-scan \
    fping \
    nmap \
    avahi-utils \
    network-manager \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV NODELENS_DATA_DIR=/app/data

EXPOSE 3000
VOLUME ["/app/data"]

CMD ["pnpm", "start"]
