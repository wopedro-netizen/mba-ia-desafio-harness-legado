FROM node:22.16.0-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
CMD ["npx", "tsx", "src/main.ts"]
