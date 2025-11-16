# EJaJBezjaj OS

Futuristic Multi-Agent System - A comprehensive autonomous development and orchestration platform.

## Overview

EJaJBezjaj OS is a sophisticated multi-agent system designed for autonomous task execution, real-time monitoring, and intelligent resource management. Built with modern web technologies and AI-driven architecture.

## Architecture

### Frontend (Dashboard)
- **Framework**: Next.js 15 with App Router
- **UI**: Dark neon glass aesthetic with TailwindCSS
- **State**: Zustand for global state management
- **Animations**: Framer Motion for smooth transitions
- **Charts**: Recharts for data visualization

### Backend (API Server)
- **Framework**: Fastify with TypeScript
- **Real-time**: WebSocket and Server-Sent Events (SSE)
- **Database**: PostgreSQL with Drizzle ORM
- **AI Layer**: Custom multi-agent orchestration system

### AI Components
- **EJaJBezjajSupervisor**: System orchestrator and task coordinator
- **EJaJBezjajPlanner**: Strategic task planning and DAG generation
- **WorkerPool**: Dynamic agent spawning and resource management
- **Agent Registry**: Template-based agent instantiation

## Core Features

### Dashboard
- Real-time system health monitoring
- Agent status and performance metrics
- Token usage tracking
- Live system logs and telemetry

### Task Runner
- Task creation and management
- Live progress visualization
- DAG workflow representation
- Step-by-step execution logs

### Agent Manager
- Dynamic agent spawning
- Prompt management and editing
- Agent state inspection
- Performance analytics

### Telemetry System
- Full event streaming via SSE/WebSocket
- Real-time data visualization
- Historical event logging
- System performance monitoring

### Admin Panel
- Complete system control
- Agent lifecycle management
- System prompt configuration
- Worker pool optimization

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL
- npm or yarn

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd ejajbezjaj-os
```

2. Install dependencies
```bash
npm install
```

3. Set up environment variables
```bash
cp .env.example .env
# Configure your database connection
```

4. Set up the database
```bash
npm run db:push
```

5. Start the development servers
```bash
npm run dev
```

The dashboard will be available at `http://localhost:3000` and the backend API at `http://localhost:3001`.

## Project Structure

```
ejajbezjaj-os/
├── apps/
│   ├── dashboard/          # Next.js frontend
│   └── backend/           # Fastify API server
├── packages/
│   ├── shared/            # Shared utilities and types
│   ├── ui/               # Reusable UI components
│   └── prompts/          # AI prompt templates
├── prompts/              # File-based prompts
├── docs/                 # Documentation
├── turbo.json           # Turborepo configuration
└── package.json         # Root workspace config
```

## API Endpoints

### Health & Status
- `GET /health` - System health check
- `GET /api/agents` - List all agents
- `GET /api/tasks` - List all tasks

### Real-time
- `GET /api/telemetry` - SSE telemetry stream
- `GET /ws` - WebSocket connection

## Development

### Available Scripts
- `npm run dev` - Start all services in development mode
- `npm run build` - Build all packages
- `npm run start` - Start production servers
- `npm run lint` - Run linting across all packages

### Database
- `npm run db:generate` - Generate database migrations
- `npm run db:push` - Apply migrations to database

## CI/CD Pipeline

EJaJBezjaj OS includes a comprehensive GitHub Actions CI/CD pipeline for automated testing, building, and deployment.

### GitHub Actions Workflows

#### CI Pipeline (`ci.yml`)
- **Trigger**: Push to `main` branch and all pull requests
- **Jobs**:
  - Build and test backend and dashboard
  - Install dependencies with pnpm
  - Run linting and tests
  - Cache node modules for faster builds

#### Backend Deployment (`deploy-backend.yml`)
- **Trigger**: Push to `main` branch
- **Platform**: Railway
- **Features**:
  - Automated deployment on code changes
  - Environment variable support
  - Health check verification

#### Frontend Deployment (`deploy-frontend.yml`)
- **Trigger**: Push to `main` branch
- **Platform**: Vercel
- **Features**:
  - Automated dashboard deployment
  - Production build optimization
  - Environment variable injection

#### Production Smoke Tests (`prod-smoke-test.yml`)
- **Trigger**: Successful deployment completion
- **Tests**:
  - Backend health endpoint verification
  - Frontend availability check
  - SSE stream connectivity test
  - WebSocket connection test
- **Features**:
  - Automatic rollback on test failure
  - Real-time production validation
  - Deployment quality assurance

### Setting up GitHub Secrets

To enable automated deployments, configure the following secrets in your GitHub repository:

#### Railway Backend Deployment
1. Go to your Railway project settings
2. Generate an API token
3. Get your service ID
4. In GitHub repository settings → Secrets and variables → Actions:
   - `RAILWAY_TOKEN`: Your Railway API token
   - `RAILWAY_SERVICE_ID`: Your Railway service ID

#### Vercel Frontend Deployment
1. Go to your Vercel account settings
2. Generate an API token
3. Get your organization and project IDs
4. In GitHub repository settings → Secrets and variables → Actions:
   - `VERCEL_TOKEN`: Your Vercel API token
   - `VERCEL_ORG_ID`: Your Vercel organization ID
   - `VERCEL_PROJECT_ID`: Your Vercel project ID

#### Production Smoke Tests
After successful deployments, automated smoke tests run to verify production functionality:
- `PROD_BACKEND_URL`: Production backend URL (e.g., `https://your-railway-app.railway.app`)
- `PROD_FRONTEND_URL`: Production frontend URL (e.g., `https://your-app.vercel.app`)
- `PROD_WS_URL`: Production WebSocket URL (e.g., `wss://your-railway-app.railway.app`)

### Local Development with Docker

For production-like development, use Docker Compose:

```bash
# Production build
docker-compose up --build

# Development with hot reloading
docker-compose -f docker-compose.yml -f docker-compose.override.yml up --build

# Automated deployment
chmod +x deploy.sh && ./deploy.sh
```

### Deployment Flow

```
1. Push to main branch
   ├── CI Pipeline (ci.yml)
   │   ├── Build and test backend & dashboard
   │   ├── Run linting and tests
   │   └── Verify builds succeed
   │
   ├── Backend Deploy (deploy-backend.yml)
   │   └── Railway deployment
   │
   ├── Frontend Deploy (deploy-frontend.yml)
   │   └── Vercel deployment
   │
   └── Production Smoke Tests (prod-smoke-test.yml)
       ├── Backend health verification
       ├── Frontend availability check
       ├── SSE/WebSocket connectivity tests
       └── Automatic rollback on failure
```

### Deployment URLs

- **Dashboard**: Automatically deployed to Vercel
- **Backend API**: Automatically deployed to Railway
- **Health Checks**: Available at `/health` endpoints

## Contributing

1. Follow the established code style and architecture patterns
2. Use "EJaJBezjaj" consistently in all naming and documentation
3. Maintain the dark neon glass aesthetic in UI components
4. Ensure all new features include proper telemetry and monitoring
5. Test both dashboard and backend functionality
6. All changes to `main` branch trigger automated CI/CD pipeline

## License

This project is part of the EJaJBezjaj OS ecosystem.
