# ---- build stage ----
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# ---- runtime stage ----
FROM node:20-alpine
WORKDIR /app

# Copy production dependencies and source
COPY --from=deps /app/node_modules ./node_modules
COPY server.js ./
COPY public ./public

# The app reads its config from environment variables; no .env file is baked in.
# Set GROQ_API_KEY (and optionally MODEL, PORT, RATE_LIMIT_PER_MIN) at runtime.
ENV NODE_ENV=production \
    PORT=3000

EXPOSE 3000

# Run as non-root for better security
USER node

CMD ["node", "server.js"]
