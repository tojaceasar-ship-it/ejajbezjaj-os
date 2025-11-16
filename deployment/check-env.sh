#!/bin/bash

echo "== Checking Required Environment Variables for EJaJBezjaj OS =="
echo ""

# Required backend environment variables
REQUIRED_BACKEND_ENV=(
  "PORT"
  "NODE_ENV"
  "FRONTEND_URL"
  "BACKEND_URL"
  "ALLOWED_ORIGINS"
  "OPENAI_API_KEY"
  "JWT_SECRET"
  "DATABASE_URL"
  "REDIS_URL"
  "SSE_PING_INTERVAL"
)

# Required frontend environment variables
REQUIRED_FRONTEND_ENV=(
  "NEXT_PUBLIC_BACKEND_URL"
  "NEXT_PUBLIC_WS_URL"
)

# Optional but recommended variables
OPTIONAL_BACKEND_ENV=(
  "LOG_LEVEL"
  "MAX_WORKERS"
  "SANDBOX_TIMEOUT"
  "TOKEN_LIMIT"
)

OPTIONAL_FRONTEND_ENV=(
  "NEXT_PUBLIC_SENTRY_DSN"
  "NEXT_PUBLIC_GA_ID"
)

# Function to check environment variable
check_env_var() {
  local var_name=$1
  local is_required=$2

  if [ -z "${!var_name}" ]; then
    if [ "$is_required" = "true" ]; then
      echo "❌ Missing (required): $var_name"
      return 1
    else
      echo "⚠️  Missing (optional): $var_name"
      return 0
    fi
  else
    if [[ $var_name == *"SECRET"* ]] || [[ $var_name == *"KEY"* ]] || [[ $var_name == *"TOKEN"* ]]; then
      echo "✔ $var_name=[HIDDEN]"
    else
      echo "✔ $var_name=${!var_name}"
    fi
    return 0
  fi
}

# Track missing required variables
missing_required=0

echo "🔧 Backend Environment Variables:"
echo "----------------------------------"
for var in "${REQUIRED_BACKEND_ENV[@]}"; do
  check_env_var "$var" "true"
  if [ $? -eq 1 ]; then
    ((missing_required++))
  fi
done

echo ""
echo "📊 Optional Backend Variables:"
for var in "${OPTIONAL_BACKEND_ENV[@]}"; do
  check_env_var "$var" "false"
done

echo ""
echo "🎨 Frontend Environment Variables:"
echo "-----------------------------------"
for var in "${REQUIRED_FRONTEND_ENV[@]}"; do
  check_env_var "$var" "true"
  if [ $? -eq 1 ]; then
    ((missing_required++))
  fi
done

echo ""
echo "📱 Optional Frontend Variables:"
for var in "${OPTIONAL_FRONTEND_ENV[@]}"; do
  check_env_var "$var" "false"
done

echo ""
echo "📋 Summary:"
echo "-----------"
if [ $missing_required -eq 0 ]; then
  echo "✅ All required environment variables are set!"
else
  echo "❌ $missing_required required environment variables are missing."
  echo ""
  echo "🔧 To set missing variables:"
  echo "   export VARIABLE_NAME=value"
  echo "   Or create a .env file in the respective app directory"
fi

# Additional checks
echo ""
echo "🔍 Additional Checks:"
echo "---------------------"

# Check if we're in the right directory
if [ ! -f "package.json" ] || [ ! -d "apps" ]; then
  echo "⚠️  Not in the root directory of the EJaJBezjaj project"
  echo "   Make sure you're running this from the project root"
else
  echo "✅ Running from project root"
fi

# Check if required tools are installed
command -v node &> /dev/null && echo "✅ Node.js installed" || echo "❌ Node.js not installed"
command -v pnpm &> /dev/null && echo "✅ PNPM installed" || echo "❌ PNPM not installed"
command -v railway &> /dev/null && echo "✅ Railway CLI installed" || echo "❌ Railway CLI not installed"
command -v vercel &> /dev/null && echo "✅ Vercel CLI installed" || echo "❌ Vercel CLI not installed"

# Check if release build exists
if [ -d "release" ]; then
  echo "✅ Release build exists"
else
  echo "⚠️  Release build not found. Run ./deployment/release-build.sh first"
fi

echo ""
if [ $missing_required -eq 0 ]; then
  echo "🎉 Environment check passed! Ready for deployment."
else
  echo "❌ Environment check failed. Please set missing variables before deploying."
  exit 1
fi
