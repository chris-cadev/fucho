# Architecture Document

## 1. Technology Stack

| Layer | Technology | Rationale |
|-------|------------|-----------|
| **Mobile** | React Native (no Expo) | Cross-platform, faster dev |
| **Web** | Next.js (App Router) | SSR, routing, React foundation |
| **API** | NestJS | TypeScript, modular, Socket.io built-in |
| **Database** | PostgreSQL | Relational data, ACID compliance |
| **ORM** | Drizzle | Lightweight, type-safe, SQL-like |
| **Cache/Sessions** | Redis | Pub/sub, session store |
| **Real-time** | Socket.io (in NestJS) | WebSocket, chat, live updates |
| **Auth** | JWT + Refresh Tokens | Stateless, simple |

### Why NestJS-Only (No Separate Real-Time Service)

- **30 concurrent chat users** - NestJS handles thousands of WS connections
- **Single codebase** - Easier to develop and maintain
- **TypeScript everywhere** - Share types between API and clients
- **MVP scope** - Real-time needs don't justify separate service yet
- **Extract later** - Move to Go/Gleam only if scaling to 500+ matches

---

## 2. System Overview

```mermaid
flowchart TB
    subgraph Clients
        Mobile["Mobile (React Native)"]
        Web["Web (Next.js)"]
    end

    subgraph API["NestJS API"]
        Auth["Auth Module"]
        Matches["Matches Module"]
        Payments["Payments Module"]
        Users["Users Module"]
        Chat["Chat Module"]
        Stats["Stats Module"]
        Weather["Weather Module"]
        Scheduler["Scheduler Module"]
        Events["Events Module"]
        WS["WebSocket Gateway"]
    end

    subgraph Data["Data Layer"]
        DB["PostgreSQL"]
        Cache["Redis"]
    end

    Mobile -->|"HTTPS + WebSocket"| Web
    Web -->|"REST + WebSocket"| API
    
    Auth --> Data
    Matches --> Data
    Payments --> Data
    Users --> Data
    Chat --> Data
    Stats --> Data
    Weather --> Data
    Scheduler --> Data
    Events --> Data
    
    WS --> Cache
    Matches -.->|"Real-time"| WS
    Chat -.->|"Real-time"| WS

    Data --> DB
    Data --> Cache
```

---

## 3. Layer Architecture

### 3.1 API Layer (NestJS)

```
src/
├── main.ts                    # Entry point
├── app.module.ts              # Root module
├── config/                    # Configuration
│   └── database.config.ts
├── common/                    # Shared
│   ├── decorators/
│   ├── guards/
│   ├── filters/
│   └── interceptors/
├── modules/
│   ├── auth/                  # JWT, login, register
│   ├── users/                 # User profile, history
│   ├── matches/               # Match CRUD + Engine
│   │   ├── dto/
│   │   ├── entities/
│   │   ├── match.gateway.ts  # WebSocket for match
│   │   ├── match.controller.ts
│   │   ├── match.service.ts
│   │   └── engines/
│   │       ├── match.engine.ts      # State machine
│   │       └── timer.engine.ts      # Timer logic
│   ├── payments/             # Field rent, photo upload, confirmations
│   ├── chat/                 # Chat messages
│   │   ├── chat.gateway.ts   # WebSocket for chat
│   │   └── chat.service.ts
│   ├── weather/              # Weather API integration, forecasts
│   ├── scheduler/            # Recurring schedule, auto-generate matches
│   ├── events/              # Event sessions, video links
│   └── stats/                # Rankings, MVP, goals
└── database/
    ├── migrations/
    └── schema/               # Drizzle schema
```

### 3.2 Match Engine Design

```
Match Engine
├── MatchStateMachine
│   ├── States: UPCOMING → LIVE → COMPLETED
│   ├── Transitions with validation
│   └── Event: onStateChange
├── ScoreManager
│   ├── Goals: increment, validate
│   ├── Undo Buffer: 1-minute rollback
│   └── Rules: Configurable
├── TimerService
│   ├── Countdown: Configurable duration
│   ├── Sync: Server-authoritative
│   └── Broadcast: Every second via WebSocket
└── EventLogger
    ├── Append-only log
    ├── Event types: GOAL, FOUL, SHOT, SUBSTITUTION
    └── Immutable history
```

> **Note:** For detailed rules configuration (duration, maxGoals, winningTeamStays, etc.), see [API.md](./API.md#43-rules-enforcement-configurable).

### 3.3 Matchmaking & Rotation System

The system manages team formation automatically. Manual override is available only when match is in `UPCOMING` state.

```
Match Session (one field, continuous play)
├── Bench (waiting queue - FIFO)
│   ├── Players join here first
│   ├── Ordered by join time
│   └── Can see live match + chat + notifications
│
├── Match N (LIVE)
│   ├── Home Team (configurable size, e.g., 4 players)
│   ├── Away Team (configurable size, e.g., 4 players)
│   └── Bench players (waiting)
│
└── Match N+1 (created automatically when Match N starts)
    ├── Teams generated from winner + bench
    └── Status: UPCOMING
```

> **Note:** For detailed bench system, rotation logic, and manual override rules, see [API.md](./API.md#44-bench--rotation-system).

---

## 4. Weather Module

### 4.1 Purpose

Help players decide to attend or not based on weather conditions before coming to the field.

### 4.2 Features

- **Weather integration**: External API (OpenWeatherMap, WeatherAPI, etc.)
- **Pre-match forecast**: Show weather for scheduled match time
- **Decision support**: Help players answer attendance voting
- **Stored data**: temperature, condition, icon, humidity, wind

### 4.3 Data Flow

```
Match created
    ↓
Scheduler fetches weather for match time
    ↓
Weather displayed in match detail
    ↓
Players see weather before voting Yes/No/Maybe
```

> **Note:** For API endpoints and data structure, see [API.md](./API.md#6-weather-module).

---

## 5. Attendance Voting System

### 5.1 Purpose

Know if players will attend the match. Connected to weather for informed decisions.

### 5.2 Flow

1. **Match displayed** with weather forecast
2. **Player votes**: Yes / No / Maybe
3. **Organizer sees**: Count of confirmed, pending, declined
4. **Connected to bench**: Confirmed players enter bench queue

### 5.3 Vote Options

| Option | Meaning |
|--------|---------|
| **Yes** | Will attend - enters bench queue |
| **No** | Won't attend |
| **Maybe** | Might attend - enters bench but lower priority, requires written reason |

> **Note:** For API endpoints and vote response structure, see [API.md](./API.md#7-attendance-voting-system).

---

## 6. Scheduler Module (Recurring Events)

### 6.1 Purpose

Allow admin/organizer to configure recurring time blocks so players can add to their calendars.

### 6.2 Configuration

- **Admin**: Can create global recurring schedules
- **Organizer**: Can create schedule for their sessions
- **Pattern**: Weekly, bi-weekly, monthly
- **Day/Time**: e.g., "Every Saturday 4PM"

### 6.3 Auto-Match Generation

```
Recurring schedule created
    ↓
System auto-generates upcoming matches
    ↓
Players can add to personal calendar (ICS export)
    ↓
Attendance voting available for each generated match
```

> **Note:** For API endpoints and schedule configuration structure, see [API.md](./API.md#8-scheduler-module-recurring-events).

---

## 7. Events Module (Multimedia)

### 7.1 Purpose

Record memorable moments after playing - linked to event sessions, not individual matches.

### 7.2 Features

- **Video links**: YouTube or external URLs
- **Post-event**: Added after match day
- **Associated to**: Event/Session (group of matches)

### 7.3 Future Phase

This module is for later phase - not in MVP initial scope.

## 8. Flexible Season System

### 8.1 Purpose

Group matches for statistics and rankings.

### 8.2 Flexible Design

- **Naming**: Q1, Q2, Semester, Custom (group decides)
- **Duration**: Configurable (quarterly, monthly, etc.)
- **Stats per season**: Rankings, MVP, top scorers

### 8.3 Future Phase

Season management can be refined later based on user group preferences.

---

## 9. Security Model

### 9.1 Authentication

- **JWT Access Tokens**: 15-minute expiry
- **Refresh Tokens**: 7-day expiry, httpOnly cookie
- **Password**: Bcrypt hashing (12 rounds)

### 9.2 Authorization

| Role | Permissions |
|------|-------------|
| **Player** | View matches, join, chat, record scores |
| **Captain** | Above + manage team during match |
| **Organizer** | Above + create matches, manage payments, configure settings |
| **Admin** | Above + user management, platform settings |

### 9.3 Payment Security

- **QR Code**: Generated server-side, links to external payment
- **Status Tracking**: Platform records declaration, NOT processes funds
- **Confirmation**: Only organizer can mark as "Confirmed"
- **Audit Log**: All payment state changes logged with timestamp + actor

---

## 10. Real-Time Architecture

### 10.1 WebSocket Events

**Match Events (Server → Client)**
- `match:state` - Match state changed
- `match:score` - Goal scored
- `match:timer` - Timer tick (every second)
- `match:event` - Match event logged
- `match:rotation` - Team rotation

**Chat Events**
- `chat:message` - New message
- `chat:typing` - User typing

### 10.2 Connection Management

- **Authentication**: JWT in WebSocket handshake
- **Heartbeat**: 30-second ping/pong
- **Reconnection**: Client auto-reconnect with state sync
- **Rooms**: One room per match for efficient broadcasting

---

## 11. Data Flow

### 11.1 Match Lifecycle

```mermaid
sequenceDiagram
    participant Organizer
    participant Player
    participant API
    participant WebSocket
    participant DB

    Organizer->>API: POST /matches
    API->>DB: Create match (UPCOMING)
    DB-->>API: Match created
    API-->>Organizer: Match created
    
    Player->>API: POST /attendance
    API->>DB: Update attendance
    DB-->>API: Updated
    WebSocket-->>Player: match:state

    Organizer->>API: POST /start
    API->>DB: Update state (LIVE)
    API->>DB: Start timer
    loop Every second
        DB->>WebSocket: Timer tick
    end
    
    Player->>API: POST /events (goal)
    API->>DB: Update score, create undo buffer
    WebSocket-->>Player: match:score

    API->>DB: End match (COMPLETED)
    WebSocket-->>Player: match:state
```

### 11.2 Payment Flow (Separate Module)

```mermaid
sequenceDiagram
    participant MainPayer
    participant Player
    participant API
    participant DB

    MainPayer->>API: POST /payments (create period)
    API->>DB: Create payment period
    DB-->>API: Created
    API-->>MainPayer: Payment period created
    
    Player->>API: POST /confirm (mark paid + upload photo)
    API->>DB: Create confirmation (pending)
    DB-->>API: Created
    API-->>Player: Marked as paid
    
    MainPayer->>API: PATCH /confirmations/:userId (confirm)
    API->>DB: Update confirmation (confirmed)
    DB-->>API: Updated
    API-->>MainPayer: Confirmed
```

---

## 12. Offline Strategy

### 12.1 Offline Capabilities

| Feature | Offline Support | Sync Method |
|---------|----------------|-------------|
| **Live timer** | Cache last time | Sync on reconnect |
| **Score recording** | Queue events with timestamp | Batch sync when online |
| **Chat** | Queue messages | Sync when online |
| **Attendance** | Not offline - must be online | - |
| **Payment visibility** | Cache list | Background sync |

### 12.2 Conflict Resolution

### 12.3 Sync Architecture

### 12.4 Offline Detection

- Monitor navigator.onLine
- Show offline indicator in UI
- Queue actions automatically
- Auto-sync on reconnection

---

## 13. Environment Configuration

```
Development:
  - localhost:3000 (Next.js)
  - localhost:3001 (NestJS API)
  - localhost:5432 (PostgreSQL)
  - localhost:6379 (Redis)

Production:
  - Domain for web
  - Domain for API
  - PostgreSQL (managed)
  - Redis (managed)
```

---

## 14. Scalability Guidelines

### Current MVP (Scale When Needed)

| Metric | MVP | When to Scale |
|--------|-----|---------------|
| Concurrent matches | 1-10 | 50+ |
| Concurrent users | 30 | 500+ |
| WebSocket connections | 50 | 1000+ |
| Database records | Thousands | Millions |

### Scaling Triggers

1. **50+ concurrent matches** → Extract real-time to Go service
2. **1000+ WS connections** → Add Redis pub/sub for multi-instance
3. **Millions of records** → Read replicas, eventual consistency for stats
4. **Global latency** → CDN for static, edge deployment

---

## 16. Related Documents

- [API.md](./API.md) - Detailed API design, endpoints, WebSocket events
- [DATABASE.md](./DATABASE.md) - Data model, Drizzle schema
- [MOBILE.md](./MOBILE.md) - React Native architecture
- [WEB.md](./WEB.md) - React/Next.js architecture
