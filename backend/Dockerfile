# ====== Build stage ======
FROM node:20-alpine AS build

# ====== Runtime stage ======
FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY backend/auth-demo/package*.json ./

# Install dependencies
RUN npm ci --production

# Copy backend source
COPY backend/auth-demo/server.js ./
COPY backend/auth-demo/schema.sql ./

# Copy web frontend
COPY web/ ./web/

# Create data directory
RUN mkdir -p /app/data

# Expose port
EXPOSE 5179

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5179/api/health || exit 1

# Run
CMD ["node", "server.js"]
