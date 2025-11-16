#!/bin/bash

echo "== Deploying EJaJBezjaj Backend to Railway =="

# Check if Railway CLI is installed
if ! command -v railway &> /dev/null; then
    echo "❌ Railway CLI is not installed."
    echo "   Install it from: https://docs.railway.app/develop/cli"
    echo "   Or run: npm install -g @railway/cli"
    exit 1
fi

# Check if service ID is provided
if [ -z "$RAILWAY_SERVICE_ID" ]; then
    echo "❌ RAILWAY_SERVICE_ID environment variable is not set."
    echo "   Set it with: export RAILWAY_SERVICE_ID=your_service_id"
    exit 1
fi

# Login to Railway (if not already logged in)
echo "🔐 Checking Railway authentication..."
railway login --browserless || echo "Already logged in or login failed"

# Link to the project (optional, if not already linked)
# railway link --project your-project-id

# Deploy the backend
echo "🚀 Deploying backend to Railway..."
railway up --service "$RAILWAY_SERVICE_ID"

# Wait a moment for deployment
echo "⏳ Waiting for deployment to complete..."
sleep 10

# Get deployment URL
echo "🌐 Getting deployment URL..."
DEPLOYMENT_URL=$(railway domain)

if [ -n "$DEPLOYMENT_URL" ]; then
    echo "✅ Backend deployed successfully!"
    echo "   URL: $DEPLOYMENT_URL"
    echo "   Health Check: $DEPLOYMENT_URL/health"

    # Test the deployment
    echo "🔍 Testing deployment..."
    if curl -f "$DEPLOYMENT_URL/health" &>/dev/null; then
        echo "✅ Health check passed!"
    else
        echo "⚠️  Health check failed. Please check Railway logs."
    fi
else
    echo "⚠️  Could not retrieve deployment URL. Please check Railway dashboard."
fi

echo ""
echo "📋 Next steps:"
echo "   1. Configure environment variables in Railway dashboard"
echo "   2. Set up CORS origins"
echo "   3. Configure API keys (OpenAI, etc.)"
echo "   4. Test the API endpoints"
echo ""
echo "🎉 Backend deployment complete!"
