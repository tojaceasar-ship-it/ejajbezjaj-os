# EJaJBezjaj OS – Production Deployment Guide

This guide covers the complete production deployment process for EJaJBezjaj OS, including backend API and frontend dashboard.

## 🚀 Quick Start

```bash
# 1. Build production bundle
./deployment/release-build.sh

# 2. Check environment variables
./deployment/check-env.sh

# 3. Deploy backend
./deployment/backend-deploy.sh

# 4. Deploy frontend
./deployment/frontend-deploy.sh
```

## 📋 Prerequisites

### Required Tools
- **Node.js** (v18+)
- **PNPM** package manager
- **Railway CLI** (`npm install -g @railway/cli`)
- **Vercel CLI** (`npm install -g vercel`)
- **Git** for version control

### Required Accounts
- **Railway** account for backend deployment
- **Vercel** account for frontend deployment
- **OpenAI** API key for AI functionality

## 📝 Step-by-Step Deployment

### Step 1: Environment Setup

Create environment variables for your deployment:

```bash
# Backend variables
export RAILWAY_SERVICE_ID="your-railway-service-id"
export RAILWAY_TOKEN="your-railway-token"
export BACKEND_URL="https://your-backend.railway.app"
export FRONTEND_URL="https://your-frontend.vercel.app"
export OPENAI_API_KEY="your-openai-api-key"
export JWT_SECRET="your-secure-jwt-secret"
export DATABASE_URL="your-database-url"
export REDIS_URL="your-redis-url"

# Frontend variables
export VERCEL_PROJECT_ID="your-vercel-project-id"
export VERCEL_ORG_ID="your-vercel-org-id"
export VERCEL_TOKEN="your-vercel-token"
export NEXT_PUBLIC_BACKEND_URL="https://your-backend.railway.app"
export NEXT_PUBLIC_WS_URL="wss://your-backend.railway.app"
```

### Step 2: Build Production Bundle

Run the release build script to create optimized production artifacts:

```bash
./deployment/release-build.sh
```

This will:
- Install dependencies
- Build backend (TypeScript compilation)
- Build frontend (Next.js production build)
- Create `release/` directory with deployment artifacts

### Step 3: Environment Check

Verify all required environment variables are set:

```bash
./deployment/check-env.sh
```

This script will check for:
- Required backend variables (PORT, API keys, URLs, etc.)
- Required frontend variables (API endpoints)
- Optional variables (logging, limits, etc.)
- Tool availability (Node.js, PNPM, Railway CLI, Vercel CLI)

### Step 4: Deploy Backend

Deploy the Fastify API to Railway:

```bash
./deployment/backend-deploy.sh
```

**Railway Setup:**
1. Create a new Railway project
2. Add your backend service
3. Set environment variables in Railway dashboard
4. The script will deploy and provide the backend URL

**Required Railway Environment Variables:**
```
PORT=8080
NODE_ENV=production
FRONTEND_URL=https://your-frontend.vercel.app
BACKEND_URL=https://your-backend.railway.app
ALLOWED_ORIGINS=https://your-frontend.vercel.app
OPENAI_API_KEY=your-key
JWT_SECRET=your-secret
DATABASE_URL=your-db-url
REDIS_URL=your-redis-url
SSE_PING_INTERVAL=30000
```

### Step 5: Deploy Frontend

Deploy the Next.js dashboard to Vercel:

```bash
./deployment/frontend-deploy.sh
```

**Vercel Setup:**
1. Create a new Vercel project
2. Link to your GitHub repository
3. Configure build settings (if needed)
4. The script will deploy and provide the frontend URL

**Required Vercel Environment Variables:**
```
NEXT_PUBLIC_BACKEND_URL=https://your-backend.railway.app
NEXT_PUBLIC_WS_URL=wss://your-backend.railway.app
```

## 🔍 Post-Deployment Verification

### Backend Health Check
```bash
curl https://your-backend.railway.app/health
# Expected: {"status":"ok","timestamp":"...","system":"EJaJBezjaj OS","version":"1.0.0","uptime":...}
```

### Frontend Health Check
```bash
curl https://your-frontend.vercel.app
# Should return HTML content
```

### API Endpoints Test
```bash
# Test agents endpoint
curl https://your-backend.railway.app/api/system/agents

# Test tasks endpoint
curl https://your-backend.railway.app/api/tasks

# Test SSE stream
curl -N https://your-backend.railway.app/api/events/stream
```

### WebSocket Test
```bash
# Use a WebSocket client or browser console
# Connect to: wss://your-backend.railway.app
# Should receive handshake event
```

## 🔧 Troubleshooting

### Common Issues

**Railway Deployment Fails:**
- Check Railway CLI authentication: `railway login`
- Verify service ID is correct
- Check Railway account limits

**Vercel Deployment Fails:**
- Check Vercel CLI authentication: `vercel login`
- Verify project ID and org ID
- Check Vercel account limits

**Environment Variables Missing:**
- Run `./deployment/check-env.sh` to identify missing variables
- Set variables in Railway/Vercel dashboards for production
- Use `.env` files for local development

**CORS Issues:**
- Verify `ALLOWED_ORIGINS` includes your frontend URL
- Check `FRONTEND_URL` is set correctly in backend

**WebSocket Connection Fails:**
- Ensure `NEXT_PUBLIC_WS_URL` points to backend WebSocket endpoint
- Check backend WebSocket server is running
- Verify firewall settings allow WebSocket connections

### Logs and Monitoring

**Railway Logs:**
```bash
railway logs
```

**Vercel Logs:**
```bash
vercel logs
```

**Health Monitoring:**
- Set up Railway health checks
- Monitor Vercel deployment status
- Check API response times

## 📊 Production Checklist

- [ ] Environment variables configured
- [ ] Release build successful
- [ ] Backend deployed to Railway
- [ ] Frontend deployed to Vercel
- [ ] Health checks passing
- [ ] API endpoints responding
- [ ] WebSocket connections working
- [ ] CORS properly configured
- [ ] SSL certificates active
- [ ] Domain DNS configured
- [ ] Monitoring and logging active

## 🔄 Updates and Rollbacks

### Updating Deployment

1. Make code changes
2. Run `./deployment/release-build.sh`
3. Run `./deployment/backend-deploy.sh`
4. Run `./deployment/frontend-deploy.sh`

### Rollback (Railway)

```bash
railway rollback
```

### Rollback (Vercel)

```bash
vercel rollback
```

## 📞 Support

For issues or questions:
- Check Railway documentation: https://docs.railway.app
- Check Vercel documentation: https://vercel.com/docs
- Review EJaJBezjaj OS documentation
- Check GitHub issues for known problems

---

**🎉 Deployment Complete!**

Your EJaJBezjaj OS is now running in production with:
- Backend API on Railway
- Frontend dashboard on Vercel
- Full AI agent orchestration
- Real-time telemetry and monitoring
