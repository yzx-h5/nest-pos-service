FROM node:22.14.0-slim AS builder

WORKDIR /app

COPY package.json ./

RUN npm config set registry https://registry.npmmirror.com
RUN npm install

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
