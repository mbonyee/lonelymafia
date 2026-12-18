# 𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 MD

𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 is a WhatsApp multi-device bot with group administration, automation, AI chat, media tools, and utility commands.

## Project layout

- `index.js` is the repository-level launcher.
- `Guru Tech/` contains the bot implementation, plugins, feature modules, deployment files, and detailed documentation in [`Guru Tech/README.md`](Guru%20Tech/README.md).
- `test/` contains the available tests.
- `package.json` and `package-lock.json` define the Node.js dependencies and startup commands.

## Requirements and startup

Use Node.js 22 or newer. From the repository root, install dependencies and start the bot:

```sh
npm install
npm start
```

Configure deployment and WhatsApp session values as described in [`Guru Tech/README.md`](Guru%20Tech/README.md). The image-editing commands that call FGSI require `FGSI_API_KEY`; set it in your deployment environment (see [`.env.example`](.env.example)). Do not commit real credentials, WhatsApp sessions, or `.env` files.
