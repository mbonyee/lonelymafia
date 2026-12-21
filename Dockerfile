FROM node:22-bookworm-slim

ENV NODE_ENV=production \
    PORT=10000

RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

# The bot exposes /health on PORT for panel or reverse-proxy checks.
EXPOSE 10000

CMD ["npm", "start"]
