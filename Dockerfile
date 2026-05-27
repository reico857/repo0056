FROM postgres:15-bookworm

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        curl \
        git \
        ca-certificates \
        gnupg \
    && mkdir -p /etc/apt/keyrings \
    && curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg \
    && echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_20.x nodistro main" > /etc/apt/sources.list.d/nodesource.list \
    && apt-get update \
    && apt-get install -y --no-install-recommends \
        nodejs \
    && rm -rf /var/lib/apt/lists/*

RUN npm install -g npm@latest

COPY package*.json ./
RUN npm ci --include=dev

COPY . .

RUN npx prisma generate
RUN npm run build

RUN git init \
    && git config user.email "docker@example.com" \
    && git config user.name "Docker Baseline" \
    && echo "node_modules/" >> .gitignore \
    && git add . \
    && git commit -m "Initial project state"

EXPOSE 3000

ENV DATABASE_URL=postgresql://admin:password123@127.0.0.1:5432/nest_schema?schema=public
ENV JWT_SECRET=employee-sensitive-info-review-jwt-secret-2026
ENV JWT_EXPIRES_IN=24h
ENV PORT=3000
ENV NODE_ENV=production

COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

ENTRYPOINT ["docker-entrypoint.sh"]
