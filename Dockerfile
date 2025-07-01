FROM node:22.14.0-slim AS builder

WORKDIR /app

COPY package*.json ./

RUN npm config set registry https://registry.npmmirror.com && \
    npm config set fetch-retry-mintimeout 20000 && \
    npm config set fetch-retry-maxtimeout 120000 && \
    npm config set fetch-retries 3 && \
    npm cache clean --force

RUN npm install --verbose --no-audit --no-fund

COPY . .

RUN npm run build:sit

RUN cp package.json dist && \
  cd dist && \
  npm install --production

FROM node:22.14.0-slim

WORKDIR /app

COPY --from=builder /app/dist /app

EXPOSE 4000
CMD ["node", "main.js"]
