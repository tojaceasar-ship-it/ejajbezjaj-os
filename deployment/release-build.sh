#!/bin/bash

echo "== Building EJaJBezjaj OS (production bundle) =="

# Check if pnpm is installed
if ! command -v pnpm &> /dev/null; then
    echo "❌ pnpm is not installed. Please install pnpm first."
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
pnpm install --frozen-lockfile

# Build backend
echo "🔨 Building backend..."
pnpm --filter @ejajbezjaj/backend build

# Build dashboard
echo "🎨 Building dashboard..."
pnpm --filter @ejajbezjaj/dashboard build

# Create release directory
echo "📁 Creating release artifacts..."
mkdir -p release/backend
mkdir -p release/dashboard

# Copy backend artifacts
cp -R apps/backend/dist release/backend/
cp apps/backend/package.json release/backend/
cp apps/backend/.env* release/backend/ 2>/dev/null || true

# Copy dashboard artifacts
cp -R apps/dashboard/.next release/dashboard/
cp -R apps/dashboard/public release/dashboard/
cp apps/dashboard/package.json release/dashboard/
cp apps/dashboard/.env* release/dashboard/ 2>/dev/null || true

# Create deployment info
echo "📋 Creating deployment info..."
cat > release/DEPLOYMENT_INFO.txt << EOF
EJaJBezjaj OS Production Build
===============================

Build Date: $(date)
Git Commit: $(git rev-parse HEAD 2>/dev/null || echo "unknown")
Node Version: $(node --version)
PNPM Version: $(pnpm --version)

Backend:
- Built artifacts in dist/
- Dependencies in package.json
- Environment variables in .env files

Dashboard:
- Next.js production build in .next/
- Static assets in public/
- Dependencies in package.json
- Environment variables in .env files

Deployment Instructions:
1. Deploy backend to Railway/Fly.io/etc
2. Deploy dashboard to Vercel/Netlify/etc
3. Configure environment variables
4. Run health checks
EOF

echo "✅ Build complete!"
echo ""
echo "📦 Release artifacts created in ./release/"
echo "   ├── backend/     (Fastify API)"
echo "   └── dashboard/   (Next.js app)"
echo ""
echo "🚀 Ready for deployment!"
