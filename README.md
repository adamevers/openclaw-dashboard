# 🤖 OpenClaw Dashboard

Real-time monitoring dashboard for [OpenClaw](https://github.com/open-claw/openclaw) AI automation — system stats, token usage, job management.

Built with Next.js 15, TypeScript, and Tailwind CSS. Designed to run on a Raspberry Pi.

## Features

- **📊 System Monitoring** — CPU, memory, disk, temperature, network stats in real-time
- **🪙 Token Usage Tracking** — Per-model cost breakdowns with historical trends via SQLite
- **⚡ Job Management** — View, toggle, create, and delete cron jobs through the OpenClaw CLI
- **🔐 Configuration** — Secrets management and environment variable overview
- **🏥 Health Check** — Gateway status, session counts, database connectivity
- **📱 Responsive** — Works on desktop, tablet, and mobile

## Quick Start

```bash
git clone https://github.com/adamevers/openclaw-dashboard.git
cd openclaw-dashboard
npm install
cp .env.example .env.local   # add your OPENCLAW_AUTH_TOKEN
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/stats` | GET | Dashboard overview — jobs, tokens, spending, gateway status |
| `/api/system-stats` | GET | Host metrics — CPU, RAM, disk, temp, network, gateway PID |
| `/api/tokens` | GET | Token usage by provider/model with cost calculations |
| `/api/tokens` | POST | Budget management and data export |
| `/api/jobs` | GET | List all cron jobs with status |
| `/api/jobs` | POST | Create, toggle, delete, or run jobs |
| `/api/config` | GET | Secrets, env vars, and system configuration |
| `/api/config` | POST | Add/update/delete secrets and config |
| `/api/health` | GET | Health check — database, OpenClaw connectivity |

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OPENCLAW_AUTH_TOKEN` | Yes | — | OpenClaw gateway authentication token |
| `OPENCLAW_GATEWAY_URL` | No | `ws://127.0.0.1:18789` | Gateway WebSocket URL |
| `PORT` | No | `3000` | Dashboard server port |

## Tech Stack

- **[Next.js 15](https://nextjs.org/)** — App Router, Server Components, API Routes
- **[TypeScript](https://www.typescriptlang.org/)** — Full type safety
- **[Tailwind CSS](https://tailwindcss.com/)** — Utility-first styling
- **[better-sqlite3](https://github.com/WiseLibs/better-sqlite3)** — Local token usage persistence
- **[Heroicons](https://heroicons.com/)** — UI icons

## Architecture

```
src/
├── app/
│   ├── api/          # Server-side API routes
│   │   ├── stats/    # Aggregated dashboard stats
│   │   ├── system-stats/  # Host system metrics
│   │   ├── tokens/   # Token usage & costs
│   │   ├── jobs/     # Cron job management
│   │   ├── config/   # Secrets & configuration
│   │   └── health/   # Health check endpoint
│   ├── jobs/         # Jobs page
│   ├── tokens/       # Token analytics page
│   ├── config/       # Configuration page
│   └── page.tsx      # Dashboard home
├── components/       # Reusable UI components
├── lib/
│   ├── openclaw-client.ts  # OpenClaw CLI wrapper
│   └── database.ts         # SQLite database manager
└── types/            # TypeScript type definitions
```

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for production setup, systemd service, reverse proxy, and Raspberry Pi notes.

## License

[MIT](LICENSE) © Adam Evers
