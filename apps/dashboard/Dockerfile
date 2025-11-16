FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY ../../package.json ../../pnpm-lock.yaml* ../../pnpm-workspace.yaml* ./

# Copy packages directory
COPY ../../packages ./packages

# Copy dashboard app
COPY . ./apps/dashboard

# Install pnpm and dependencies
RUN npm install -g pnpm
RUN pnpm install --frozen-lockfile

# Build the dashboard
RUN cd apps/dashboard && pnpm build

FROM node:20-alpine AS runner

WORKDIR /app

# Create app user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001

# Copy built application from builder stage
COPY --from=builder /app/apps/dashboard/next.config.ts ./
COPY --from=builder --chown=nodejs:nodejs /app/apps/dashboard/.next ./.next
COPY --from=builder /app/apps/dashboard/package.json ./
COPY --from=builder /app/apps/dashboard/public ./public
COPY --from=builder /app/apps/dashboard/.env* ./

# Install production dependencies only
RUN npm install --only=production && npm cache clean --force

# Install curl for health checks
RUN apk add --no-cache curl

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000 || exit 1

# Start the application
CMD ["npm", "start"]
