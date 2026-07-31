FROM node:18-slim

# Prisma's query/schema engines need OpenSSL to run — the slim base image
# doesn't include it, which causes "Schema engine error" on startup without this.
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install dependencies first (better layer caching)
COPY package.json package-lock.json* ./
RUN npm install --omit=dev

# Copy the rest of the source and generate the Prisma client
COPY . .
RUN npx prisma generate

ENV NODE_ENV=production
EXPOSE 4000

# Push the schema directly to the database (creates tables from schema.prisma)
# then start the server. We use `db push` instead of `migrate deploy` here
# since there's no migrations/ history in this project — db push is the
# right tool for that, syncing the live schema without needing one.
CMD ["sh", "-c", "npx prisma db push --accept-data-loss && node src/server.js"]
