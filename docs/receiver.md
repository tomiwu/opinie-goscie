# Receiver on the hotel machine

The receiver stores guest feedback in a local SQLite file and serves the staff dashboard.
Run it on the hotel PC that also hosts your private network or tunnel endpoint.

## Requirements

- Node.js 26 or newer
- A clone of this repository
- HTTPS in front of the receiver for phones on mobile data (open item O4 in the PRD).
  Examples: Cloudflare Tunnel or Tailscale Funnel on the hotel machine.
  The guest page on GitHub Pages can POST only to an HTTPS URL with CORS.

## Install and build

```bash
cd opinie-goscie
npm ci
npm run build
```

## Environment variables

| Variable | Default | Purpose |
|----------|---------|---------|
| `HOST` | `127.0.0.1` | Bind address |
| `PORT` | `8787` | Listen port |
| `DATA_DIR` | `./receiver-data` | Folder for `answers.sqlite` |
| `ALLOWED_ORIGIN` | empty | CORS origin of the guest page (exact match) |
| `RATE_LIMIT_PER_HOUR` | `10` | POST limit per client IP |
| `DASHBOARD_TOKEN` | unset | Secret for `/dashboard` and delete/export APIs |
| `RETENTION_ANSWERS_MONTHS` | `24` | Delete answers older than this many months |
| `RETENTION_CONTACT_MONTHS` | `12` | Clear contact fields after this many months |

Set `DASHBOARD_TOKEN` in production. Staff open
`/dashboard?token=YOUR_TOKEN` or send `Authorization: Bearer YOUR_TOKEN`.

`RETENTION_ANSWERS_MONTHS` and `RETENTION_CONTACT_MONTHS` are whole numbers from 1 to 1200.
Any other value uses the default.

## Run the server

```bash
npm run receiver
```

The process runs a retention purge at start and every 24 hours (PRD D13).

Run a one-time purge manually:

```bash
npm run receiver:purge
```

Stdout prints JSON with `deleted` and `contactCleared` counts.

## Backup `DATA_DIR`

Guest answers and personal data live only in `DATA_DIR/answers.sqlite`.
Back up the whole `DATA_DIR` folder regularly, for example:

```bash
tar -czf backup-$(date -u +%Y%m%d).tar.gz -C /path/to receiver-data
```

Restore by stopping the receiver, replacing the folder, and starting again.

## systemd unit example

Adjust paths and env for your machine.

```ini
[Unit]
Description=Gościniec Uniejów guest feedback receiver
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/opinie-goscie
Environment=NODE_ENV=production
Environment=HOST=127.0.0.1
Environment=PORT=8787
Environment=DATA_DIR=/var/lib/opinie-goscie
Environment=ALLOWED_ORIGIN=https://YOUR_USER.github.io
Environment=DASHBOARD_TOKEN=change-me
ExecStart=/usr/bin/node dist/receiver/main.js
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

Put HTTPS termination on a reverse proxy or tunnel that forwards to `HOST:PORT`.
