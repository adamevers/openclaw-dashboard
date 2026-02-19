# Deployment Guide

## Prerequisites

- **Node.js** 18+ (recommended: 22.x)
- **OpenClaw** gateway running and accessible
- **Git** for version control

## Quick Start (Development)

```bash
git clone https://github.com/adamevers/openclaw-dashboard.git
cd openclaw-dashboard
npm install
cp .env.example .env.local
# Edit .env.local with your OpenClaw auth token
npm run dev
```

Dashboard will be available at `http://localhost:3000`.

## Production Deployment

### 1. Build

```bash
npm run build
```

### 2. Configure Environment

Create `.env.local` (or set environment variables):

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OPENCLAW_AUTH_TOKEN` | Yes | — | Your OpenClaw gateway auth token |
| `OPENCLAW_GATEWAY_URL` | No | `ws://127.0.0.1:18789` | Gateway WebSocket URL |
| `PORT` | No | `3000` | Server port |

### 3. Run

```bash
npm start -- --hostname 0.0.0.0 --port 3000
```

### 4. Systemd Service (Recommended for Linux)

Create `/etc/systemd/system/openclaw-dashboard.service`:

```ini
[Unit]
Description=OpenClaw Dashboard
After=network.target

[Service]
Type=simple
User=adam
WorkingDirectory=/home/adam/openclaw-dashboard
ExecStart=/usr/bin/node /home/adam/openclaw-dashboard/node_modules/.bin/next start --hostname 0.0.0.0 --port 3000
Restart=on-failure
RestartSec=10
Environment=NODE_ENV=production
EnvironmentFile=/home/adam/openclaw-dashboard/.env.local

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable openclaw-dashboard
sudo systemctl start openclaw-dashboard
```

## Network Access

### Tailscale (Recommended)

If using Tailscale, the dashboard is accessible from any device on your tailnet:

```
http://<tailscale-hostname>:3000
```

Bind to `0.0.0.0` to allow remote access.

### Reverse Proxy (Nginx)

```nginx
server {
    listen 443 ssl;
    server_name dashboard.example.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

## Database

The dashboard uses SQLite (via `better-sqlite3`) stored in `./data/openclaw.db`. This file is created automatically on first run and stores:

- Daily token usage snapshots
- Session tracking history
- Cost rate configurations

**Backup:** Simply copy the `data/` directory.

## Raspberry Pi Notes

This dashboard was designed to run on a Raspberry Pi 4. Build times are longer on ARM but the runtime is smooth. Tips:

- Use Node.js 22.x (LTS) for best ARM64 support
- `better-sqlite3` compiles natively — ensure `build-essential` is installed
- Memory usage is ~100MB in production

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `better-sqlite3` build fails | Install `build-essential python3` |
| Can't connect to gateway | Check `openclaw gateway status` |
| Port already in use | Change PORT in .env.local |
| Database locked | Only run one instance at a time |
