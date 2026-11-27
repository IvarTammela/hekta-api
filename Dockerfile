# Üks pilt kõigi nelja teenuse jaoks; docker-compose.yml valib käivitatava serveri.
FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY core/package.json core/
COPY rest/package.json rest/
COPY graphql/package.json graphql/
COPY grpc/package.json grpc/
COPY soap/package.json soap/
RUN npm ci --omit=dev --no-audit --no-fund
COPY . .
USER node
CMD ["node", "rest/src/server.js"]
