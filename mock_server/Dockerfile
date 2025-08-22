# ---- Builder ----
FROM node:18-alpine AS builder
WORKDIR /app

# Copy manifests and install deps (including devDeps for TypeScript build)
COPY package*.json ./
RUN npm install

# Copy source and build
COPY tsconfig.json ./tsconfig.json
COPY src ./src
RUN npm run build

# ---- Runtime ----
FROM node:18-alpine AS runtime
WORKDIR /app

# Copy only production deps
COPY package*.json ./
RUN npm install --omit=dev

# Copy built artifacts
COPY --from=builder /app/dist ./dist

# Expose runtime port
EXPOSE 4500

# Default environment (override in compose)
ENV PORT=4500

# Start the server
CMD ["node", "dist/index.js"]