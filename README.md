# Fucho

Football match management platform with live scoring, team rotation, and player statistics.

**Status:** MVP in development

## Overview

Fucho centralizes organization, payments, gameplay control, statistics, and match history for amateur football sessions ("retas"). It reduces organizer operational load by at least 70% through automation.

**Key Features:**
- Live match scoring with real-time sync
- Automatic team rotation and matchmaking
- Player attendance voting with weather integration
- Payment tracking (field rent)
- Player statistics and rankings

## Quick Start

```bash
# Clone the repository
git clone <repo-url>
cd fucho

# Copy environment file
cp .env.example .env

# Start all services with Docker
docker-compose up -d

# API will be available at http://localhost:3001/api/v1
```

## Prerequisites

| Requirement | Version |
|-------------|---------|
| Docker | >= 20 |
| Docker Compose | >= 2 |

For local development without Docker:
- Bun >= 1.0
- PostgreSQL >= 14
- Redis >= 6

## Project Structure

```
fucho/
├── api/          # NestJS backend
├── shared/       # Shared types/utilities
└── docs/         # Documentation
    └── v0.0/     # Current version docs
```

> Mobile (React Native) and Web (Next.js) apps are planned for future development.

## Documentation

All documentation is in [`docs/v0.0/`](./docs/v0.0/):

| Document | Description |
|----------|-------------|
| [PRD.md](./docs/v0.0/PRD.md) | Product requirements, vision, success metrics |
| [HCI.md](./docs/v0.0/HCI.md) | Human-computer interaction guidelines |
| [ARCHITECTURE.md](./docs/v0.0/ARCHITECTURE.md) | System overview, tech stack, data flow |
| [API.md](./docs/v0.0/API.md) | REST endpoints, WebSocket events, match engine |
| [DATABASE.md](./docs/v0.0/DATABASE.md) | Data model, schema design |
| [MOBILE.md](./docs/v0.0/MOBILE.md) | React Native architecture (planned) |
| [WEB.md](./docs/v0.0/WEB.md) | Next.js architecture (planned) |

For API development setup, see [api/README.md](./api/README.md).

## Tech Stack

| Layer | Technology |
|-------|------------|
| Mobile | React Native |
| Web | Next.js |
| API | NestJS |
| Database | PostgreSQL |
| Cache | Redis |
| Real-time | Socket.io |

## Local Development

```bash
# Start PostgreSQL and Redis
docker-compose up -d postgres redis

# Start API
cd api
bun install
bun run start:dev
```

## License

MIT

## Contact

Christian Camacho - [GitHub](https://github.com/ccamacho)
