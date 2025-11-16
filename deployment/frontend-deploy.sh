#!/bin/bash

echo "== Deploying EJaJBezjaj Dashboard to Vercel =="

# Check if Vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "❌ Vercel CLI is not installed."
    echo "   Install it from: https://vercel.com/docs/cli"
    echo "   Or run: npm install -g vercel"
    exit 1
fi

# Check required environment variables
if [ -z "$VERCEL_PROJECT_ID" ]; then
    echo "❌ VERCEL_PROJECT_ID environment variable is not set."
    exit 1
fi

if [ -z "$VERCEL_ORG_ID" ]; then
    echo "❌ VERCEL_ORG_ID environment variable is not set."
    exit 1
fi

# Login to Vercel (if not already logged in)
echo "🔐 Checking Vercel authentication..."
vercel login --yes || echo "Already logged in"

# Link to the project
echo "🔗 Linking to Vercel project..."
cd apps/dashboard
vercel link --project "$VERCEL_PROJECT_ID" --org "$VERCEL_ORG_ID" --yes

# Pull environment variables
echo "📥 Pulling environment variables..."
vercel pull --yes --environment=production

# Build the project
echo "🔨 Building for production..."
vercel build --prod

# Deploy to production
echo "🚀 Deploying to production..."
DEPLOYMENT_URL=$(vercel deploy --prod)

if [ $? -eq 0 ]; then
    echo "✅ Dashboard deployed successfully!"
    echo "   URL: $DEPLOYMENT_URL"

    # Test the deployment
    echo "🔍 Testing deployment..."
    if curl -f "$DEPLOYMENT_URL" &>/dev/null; then
        echo "✅ Frontend health check passed!"
    else
        echo "⚠️  Frontend health check failed."
    fi

    # Extract domain for backend configuration
    if [[ $DEPLOYMENT_URL =~ https://([^/]+) ]]; then
        FRONTEND_DOMAIN="${BASH_REMATCH[1]}"
        echo "📋 Frontend domain: $FRONTEND_DOMAIN"
        echo "   Update your backend ALLOWED_ORIGINS to include: https://$FRONTEND_DOMAIN"
    fi
else
    echo "❌ Deployment failed. Please check Vercel logs."
    exit 1
fi

echo ""
echo "📋 Next steps:"
echo "   1. Update backend environment variables:"
echo "      - FRONTEND_URL=$DEPLOYMENT_URL"
echo "      - ALLOWED_ORIGINS=https://$FRONTEND_DOMAIN"
echo "   2. Configure API endpoints in dashboard"
echo "   3. Test WebSocket and SSE connections"
echo ""
echo "🎉 Dashboard deployment complete!"
