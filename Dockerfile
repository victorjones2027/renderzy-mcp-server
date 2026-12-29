FROM node:22-alpine

WORKDIR /app

COPY package.json LICENSE README.md server.json glama.json ./
COPY bin ./bin
COPY src ./src

ENV NODE_ENV=production

ENTRYPOINT ["node", "src/index.js"]
