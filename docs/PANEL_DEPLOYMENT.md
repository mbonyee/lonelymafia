# Panel deployment

LONELY MAFIA is a long-running Node.js process. It is suitable for Pterodactyl-style panels, Railway, Render, and any panel that can run Node.js 22 with persistent storage.

## Required settings

Set these as panel environment variables. Never commit them to GitHub.

| Variable | Required | Description |
| --- | --- | --- |
| `SESSION` or `SESSION_ID` | Yes | WhatsApp session ID from the pairing website. |
| `SESSION_SECRET` | Optional | Set this to the same pairing-site secret when the pairing site signs session expiry metadata. |
| `OWNER_NUMBER` | Recommended | Owner number with country code, digits only. Required for owner-DM automation and owner-only features. |
| `PORT` | Panel-provided | The panel's allocated port. The bot defaults to `10000` when no port is supplied. |
| `DATABASE_URL` | Recommended | PostgreSQL connection string for persistent settings on hosts with ephemeral filesystems. |
| `WHATSASENA_PATH` | Optional | Path for JSON settings when PostgreSQL is not used; place it on persistent storage. Defaults to `./whatsasena.json`. |
| `DEVICE` | Optional | `default`, `android`, or `ios`. |
| `FGSI_API_KEY` | Optional | Enables FGSI image-editing commands. |
| `GROQ_API_KEY` | Optional | Enables configured AI features. |

The bot stores WhatsApp session files in `Guru Tech/Session`. Attach a persistent volume to that path, or the bot will need to be paired again after a container reset.

## Pterodactyl-style panel

1. Create a Node.js 22 server or use an image such as `node:22-bookworm-slim`.
2. Connect the server to this repository: `https://github.com/mbonyee/lonelymafia`.
3. Set the working directory to `/home/container` and install command to `npm ci`.
4. Set the startup command to `npm start`.
5. Add the environment variables above. Paste the session as a panel variable; do not upload `session.json` or `creds.json`.
   Deploy a newly generated session within two hours. If the console reports `session ID expired`, pair again and replace the panel variable with a fresh session.
6. Allocate a server port and set `PORT` to that allocated port if the panel does not inject it automatically.
7. Mount persistent storage at `Guru Tech/Session`. If PostgreSQL is available, set `DATABASE_URL` as well. Otherwise keep `whatsasena.json` on persistent storage or set `WHATSASENA_PATH` to its mounted path.
8. Start the server and watch the console. A healthy process starts the HTTP listener and WhatsApp connection. Check `http://SERVER_HOST:PORT/health`; it should return JSON containing `{"status":"ok"}`.

## Docker deployment

This repository includes a `Dockerfile`:

```sh
docker build -t lonelymafia .
docker run -d \
  --name lonelymafia \
  --restart unless-stopped \
  -p 10000:10000 \
  -e SESSION='PASTE_SESSION_ID_HERE' \
  -e OWNER_NUMBER='254700000000' \
  -e PORT=10000 \
  -v lonelymafia-session:/app/Guru\ Tech/Session \
  -v lonelymafia-data:/app/data \
  -e WHATSASENA_PATH=/app/data/whatsasena.json \
  lonelymafia
```

Use a secret manager or panel variables for credentials. Do not put real values in `docker-compose.yml`, the Dockerfile, or GitHub.

## Railway / Render-style hosts

Use Node.js 22, build with `npm ci`, and start with `npm start`. Configure `SESSION`, `OWNER_NUMBER`, and `PORT` in the service environment. Enable a persistent disk mounted at `Guru Tech/Session` where the platform supports it. For persistent settings, use PostgreSQL through `DATABASE_URL`, or mount a persistent disk and set `WHATSASENA_PATH` to the JSON file on that disk.

## Safe updates from GitHub

Updating the code from GitHub does not reset user settings: settings are stored in PostgreSQL or in the ignored runtime JSON file, not in tracked source files. For a panel update, pull or redeploy the code, run `npm ci`, and restart the bot without deleting the persistent `Guru Tech/Session` and settings-storage paths. Do not run a cleanup command that removes those paths, and do not replace the database with a fresh empty file.

The bot does not intentionally shut down after two days. Leave the panel process running with its normal `autorestart` or `restart: unless-stopped` policy. A GitHub push updates the repository; it does not update an already-running panel unless that panel is configured with a GitHub pull/redeploy hook or scheduled redeploy.

## Troubleshooting

- **No session detected:** confirm `SESSION` or `SESSION_ID` is set without surrounding quotes or line breaks.
- **Pairing repeats after restart:** add persistent storage at `Guru Tech/Session`.
- **Panel says the server is offline:** confirm the panel's allocated port is passed as `PORT`, then request `/health`.
- **Settings reset after restart:** verify the persistent `DATABASE_URL` or `WHATSASENA_PATH` storage is still attached; do not delete `whatsasena.json` during an update.
- **Native module or media errors:** use Node.js 22 and an image with `ffmpeg`; the included Dockerfile installs both.
- **WhatsApp disconnects:** the bot no longer performs a fixed 48-hour shutdown. Generate a fresh session only if the console says the session was logged out; otherwise allow the built-in reconnect logic to work and verify that the panel's persistent `Guru Tech/Session` volume is still attached.
