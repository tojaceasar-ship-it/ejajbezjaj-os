#!/bin/bash

# EJaJBezjaj OS Docker Deployment Script

set -e

echo "🚀 Starting EJaJBezjaj OS deployment..."

# Check if Docker and docker-compose are installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ docker-compose is not installed. Please install docker-compose first."
    exit 1
fi

# Create necessary directories
echo "📁 Creating necessary directories..."
mkdir -p tmp
mkdir -p apps/backend/.env
mkdir -p apps/dashboard/.env

# Build and start services
echo "🏗️ Building and starting services..."
docker-compose down
docker-compose build --no-cache
docker-compose up -d

# Wait for services to be healthy
echo "⏳ Waiting for services to be healthy..."
sleep 10

# Check health
echo "🔍 Checking service health..."
if curl -f http://localhost:8080/health &>/dev/null; then
    echo "✅ Backend is healthy"
else
    echo "❌ Backend health check failed"
    exit 1
fi

if curl -f http://localhost:3000 &>/dev/null; then
    echo "✅ Dashboard is healthy"
else
    echo "❌ Dashboard health check failed"
    exit 1
fi

echo ""
echo "🎉 EJaJBezjaj OS is now running!"
echo ""
echo "📊 Service URLs:"
echo "   Backend API:    http://localhost:8080"
echo "   Dashboard:      http://localhost:3000"
echo "   Health Check:   http://localhost:8080/health"
echo ""
echo "📝 Useful commands:"
echo "   View logs:      docker-compose logs -f"
echo "   Stop services:  docker-compose down"
echo "   Restart:        docker-compose restart"
echo ""
echo "Happy coding with EJaJBezjaj OS! 🤖✨"
