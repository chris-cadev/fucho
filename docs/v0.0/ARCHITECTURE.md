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
│   └── Rules: Configurable (see 3.2.1)
├── TimerService
│   ├── Countdown: Configurable duration
│   ├── Sync: Server-authoritative
│   └── Broadcast: Every second via WebSocket
└── EventLogger
    ├── Append-only log
    ├── Event types: GOAL, FOUL, SHOT, SUBSTITUTION
    └── Immutable history
```

#### 3.2.1 Configurable Match Rules

Rules are stored per-match or per-field-session, allowing flexibility:

| Rule | Default | Description |
|------|---------|-------------|
| `duration` | 300s (5 min) | Match duration in seconds |
| `maxGoals` | 2 | Goals that end the match early |
| `winningTeamStays` | true | Winners stay on field for next match |
| `drawBehavior` | 'both_leave' | What happens on draw: 'both_leave', 'home_stays', 'away_stays', 'replay' |
| `goalScorerStays` | true | Scorer remains on field |
| `minPlayers` | 4 | Minimum players to start |
| `maxPlayersPerTeam` | - | e.g., 4-8, configured by organizer per event/field |
| `halfDuration` | null | If set, split match into halves |

**Default Rule Set (MVP):**
```typescript
const DEFAULT_MATCH_RULES: MatchRules = {
  duration: 300,              // 5 minutes
  maxGoals: 2,                // Match ends if a team scores 2 goals
  winningTeamStays: true,     // Winning team stays for next match
  drawBehavior: 'both_leave', // Both teams leave on draw
  goalScorerStays: true,      // Scorer stays on field
  minPlayers: 4,
  maxPlayersPerTeam: 6,       // Default placeholder, should be configured by organizer
  halfDuration: null,         // No halves by default
};
```

**Match End Conditions:**
1. Timer reaches `duration` → Check score
2. Team scores `maxGoals` → Match ends immediately
3. Organizer manually ends match

**Post-Match Behavior (based on score):**
```
Score: 2-0, 2-1 → Winning team stays, new challenger rotates in
Score: 1-0, 1-1 → Winning team stays (if applicable), or both leave
Score: 0-0     → Both teams rotate out
```

**Rule Override Levels:**
1. **Global default** - Platform-wide settings
2. **Field/Session** - Specific to a field or time slot
3. **Per-match** - Override for a specific match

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

#### 3.3.1 Bench System

| Concept | Description |
|---------|-------------|
| **Bench** | FIFO queue of players waiting to play |
| **Max wait** | 2 full teams = 2 matches; 1 full team = 1 match |
| **Bench access** | Can view live score, chat, and receive notifications |

#### 3.3.2 Team Generation Rules

1. **Auto-generation**: When match starts, system pulls players from bench
2. **Team balancing**: Follows matchmaking algorithm (skill-based)
3. **Variable sizes**: Can be 3v4, 4v5, etc. if players are arriving late
4. **Manual override**: Any player can adjust teams when match is `UPCOMING`

#### 3.3.3 Rotation Logic

```mermaid
flowchart TB
    A[Match N Ends] --> B{Outcome?}
    B -->|Winner stays| C[Winner players stay]
    C --> D[Bench players fill remaining]
    D --> E[Match N+1 formed]
    
    B -->|Both leave| F[Full rotation]
    F --> G[Bench players form new teams]
    G --> E
    
    B -->|Incomplete bench| H[Loser team chooses who stays]
    H --> E
```

#### 3.3.4 Auto-Next Match Creation

- Match N+1 is created automatically when Match N starts
- Teams are pre-generated from: winner + bench players
- Status remains `UPCOMING` until Match N ends
- When Match N ends, Match N+1 transitions to `LIVE`

#### 3.3.5 Manual Override

| Who | When | What |
|-----|------|------|
| Any player | Match is `UPCOMING` | Move players between teams, adjust team sizes |
| Any player | Match is `UPCOMING` | Reorder bench queue |
| System | Match starts | Auto-generates teams (cannot override during LIVE) |

**Audit trail**: All manual overrides logged with timestamp + user ID.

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

---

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

### 4.3 Payment Security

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
   → Organizer can revert or confirm
   → All changes logged

---

## 12. Payment Module (Separate from Matches)

### 12.1 Payment Flow

```mermaid
flowchart LR
    subgraph MainPayer["Main Payer (pays field rent)"]
        A1[Publishes amount]
        A2[Upload QR photo or account]
        A3[Set period]
    end

    subgraph Players["Players"]
        B1[Pay off-platform]
        B2[Mark as paid]
        B3[Upload evidence photo]
    end

    subgraph Confirm["Confirmation"]
        C1[One by one]
        C2[Bulk confirm all]
    end

    A1 --> A2 --> A3
    B1 --> B2 --> B3
    B3 --> C1
    B3 --> C2
```

### 12.2 Payment Timeline

- **No strict deadline** - Payments not blocking match start
- **Confirmation window**: Before day of play OR during event
- **Tracked by dates** - Not for ranking, just visibility

---

## 13. Offline Strategy

### 13.1 Offline Capabilities

| Feature | Offline Support | Sync Method |
|---------|----------------|-------------|
| **Live timer** | Cache last time | Sync on reconnect |
| **Score recording** | Queue events with timestamp | Batch sync when online |
| **Chat** | Queue messages | Sync when online |
| **Attendance** | Not offline - must be online | - |
| **Payment visibility** | Cache list | Background sync |

### 13.2 Conflict Resolution

### 13.3 Sync Architecture

### 13.4 Offline Detection

- Monitor navigator.onLine
- Show offline indicator in UI
- Queue actions automatically
- Auto-sync on reconnection

---

## 14. Environment Configuration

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

## 15. Scalability Guidelines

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
