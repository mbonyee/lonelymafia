# 🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 MD

🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 is a WhatsApp multi-device bot with group administration, automation, AI chat, media tools, and utility commands.

![🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 bot logo](Guru%20Tech/lonelymafia.jpg)

## Project layout

- `index.js` is the repository-level launcher.
- `Guru Tech/` contains the bot implementation, plugins, feature modules, deployment files, and detailed documentation in [`Guru Tech/README.md`](Guru%20Tech/README.md).
- `test/` contains the available tests.
- `package.json` and `package-lock.json` define the Node.js dependencies and startup commands.

## Deploy to Heroku

<div align="center">

[![Deploy to Heroku](https://www.herokucdn.com/deploy/button.svg)](https://heroku.com/deploy?template=https://github.com/mbonyee/lonelymafia)

</div>

1. Pair your WhatsApp first (see [Pair your WhatsApp](Guru%20Tech/README.md#deploy-the-bot)) to get your `SESSION` ID.
2. Tap the **Deploy to Heroku** button above.
3. Sign in to Heroku and allow it to access the public GitHub repository `mbonyee/lonelymafia` when prompted.
4. Enter your `SESSION` ID within two hours of generating it. Expired pairing sessions must be replaced with a fresh session. `DEVICE` is optional and defaults to `default`.
5. Tap **Deploy app** and wait for the build to finish.

The app settings are defined in [`app.json`](app.json). Never share your `SESSION` ID or commit it to the repository.

## Deploy in a panel

For Pterodactyl-style panels and Docker hosts, follow the [panel deployment guide](docs/PANEL_DEPLOYMENT.md). The short version is: use Node.js 22, install with `npm ci`, start with `npm start`, configure `SESSION` and `OWNER_NUMBER`, and persist both `Guru Tech/Session` and the settings database. Updating the code from GitHub will not turn off user settings when those runtime paths remain attached.

## Requirements and startup

Use Node.js 22 or newer. From the repository root, install dependencies and start the bot:

```sh
npm install
npm start
```

Configure deployment and WhatsApp session values as described in [`Guru Tech/README.md`](Guru%20Tech/README.md) and [`docs/PANEL_DEPLOYMENT.md`](docs/PANEL_DEPLOYMENT.md). The image-editing commands that call FGSI require `FGSI_API_KEY`; set it in your deployment environment (see [`.env.example`](.env.example)). Do not commit real credentials, WhatsApp sessions, or `.env` files.
