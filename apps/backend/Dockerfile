FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY ../../package.json ../../pnpm-lock.yaml* ../../pnpm-workspace.yaml* ./

# Copy packages directory
COPY ../../packages ./packages

# Copy backend app
COPY . ./apps/backend

# Install pnpm and dependencies
RUN npm install -g pnpm
RUN pnpm install --frozen-lockfile

# Build the backend
RUN cd apps/backend && pnpm build

FROM node:20-alpine

WORKDIR /app

# Copy built backend from builder stage
COPY --from=builder /app/apps/backend/dist ./dist
COPY --from=builder /app/apps/backend/package.json ./
COPY --from=builder /app/apps/backend/.env* ./

# Install production dependencies only
RUN npm install --only=production

# Install curl for health checks
RUN apk add --no-cache curl

# Create app user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001

# Change ownership and switch to non-root user
RUN chown -R nodejs:nodejs /app
USER nodejs

# Expose port
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:8080/health || exit 1

# Start the application
CMD ["node", "dist/server.js"]
