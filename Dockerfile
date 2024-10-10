FROM node:18.17.1 as builder

WORKDIR /app

COPY package.json ./

RUN npm config set registry https://registry.npmmirror.com

RUN  npm install

# Bundle app source
COPY . .

RUN npm run build:sit

RUN cp package.json dist && \
  cd dist && \
  npm install --production

FROM node:18.17.1 AS run

WORKDIR /app
COPY --from=builder /app/dist /app

EXPOSE 4000
CMD node main.js