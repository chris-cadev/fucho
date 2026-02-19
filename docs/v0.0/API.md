# API Design Document

## 1. Module Structure

```
src/modules/
├── auth/
│   ├── auth.controller.ts
│   ├── auth.service.ts
│   ├── auth.guard.ts
│   ├── strategies/
│   │   ├── jwt.strategy.ts
│   │   └── local.strategy.ts
│   └── dto/
│       ├── login.dto.ts
│       └── register.dto.ts
│
├── users/
│   ├── users.controller.ts
│   ├── users.service.ts
│   ├── users.entity.ts
│   └── dto/
│       ├── update-profile.dto.ts
│       └── user-response.dto.ts
│
├── matches/
│   ├── matches.controller.ts
│   ├── matches.service.ts
│   ├── matches.gateway.ts        # WebSocket
│   ├── matches.entity.ts
│   ├── dto/
│   │   ├── create-match.dto.ts
│   │   ├── update-match.dto.ts
│   │   ├── score-event.dto.ts
│   │   └── match-response.dto.ts
│   └── engines/
│       ├── match.engine.ts       # State machine
│       └── timer.engine.ts       # Timer logic
│
├── payments/                   # Field rent (separate from matches)
│   ├── payments.controller.ts
│   ├── payments.service.ts
│   ├── payments.entity.ts
│   └── dto/
│       ├── create-payment.dto.ts
│       ├── payment-evidence.dto.ts
│       └── payment-confirm.dto.ts
│
├── chat/
│   ├── chat.gateway.ts           # WebSocket
│   ├── chat.service.ts
│   └── chat.entity.ts
│
├── weather/                 # Weather API integration
│   ├── weather.controller.ts
│   ├── weather.service.ts
│   └── weather.entity.ts
│
├── scheduler/               # Recurring schedules
│   ├── scheduler.controller.ts
│   ├── scheduler.service.ts
│   └── scheduler.entity.ts
│
├── events/                 # Event sessions, video links
│   ├── events.controller.ts
│   ├── events.service.ts
│   └── events.entity.ts
│
└── stats/
    ├── stats.controller.ts
    └── stats.service.ts
```

---

## 2. REST Endpoints

### 2.1 Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/auth/register` | Register new user | Public |
| POST | `/auth/login` | Login, returns tokens | Public |
| POST | `/auth/refresh` | Refresh access token | Refresh Token |
| POST | `/auth/logout` | Invalidate refresh token | Access Token |

### 2.2 Users

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/users/me` | Get current user profile | Access Token |
| PATCH | `/users/me` | Update profile | Access Token |
| GET | `/users/:id` | Get user by ID | Access Token |
| GET | `/users/:id/history` | Get user's match history | Access Token |

### 2.3 Matches

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/matches` | List upcoming matches | Public |
| GET | `/matches/:id` | Get match details | Public |
| POST | `/matches` | Create new match | Access Token |
| PATCH | `/matches/:id` | Update match | Organizer |
| DELETE | `/matches/:id` | Cancel match | Organizer |
| POST | `/matches/:id/start` | Start match (UPCOMING→LIVE) | Organizer |
| POST | `/matches/:id/end` | End match (LIVE→COMPLETED) | Organizer |
| POST | `/matches/:id/pause` | Pause timer | Organizer |
| POST | `/matches/:id/resume` | Resume timer | Organizer |
| POST | `/matches/:id/attendance` | Confirm attendance | Access Token |
| POST | `/matches/:id/leave` | Leave match | Access Token |

### 2.4 Match Events & Teams

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/matches/:id/events` | Record event (goal, foul, shot) | Access Token |
| POST | `/matches/:id/events/:eventId/undo` | Undo event (1min window) | Access Token |

> **Note:** Full event types enum (goal, foul, shot, substitution, yellow_card, red_card) defined in DATABASE.md

### 2.5 Team Management (Manual Override)

| Method | Endpoint | Description | Auth | When |
|--------|----------|-------------|------|------|
| GET | `/matches/:id/teams` | Get current teams + bench | Access Token | Any |
| POST | `/matches/:id/teams/generate` | Auto-generate teams from bench | Any Player | UPCOMING |
| PUT | `/matches/:id/teams` | Manual override teams | Any Player | UPCOMING |
| PUT | `/matches/:id/teams/bench` | Reorder bench queue | Any Player | UPCOMING |
| POST | `/matches/:id/teams/rotate` | Trigger rotation manually | Any Player | COMPLETED |

**Note**: All manual team changes are logged for audit (user ID + timestamp + changes).

### 2.6 Bench Management

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/matches/:id/bench` | Get bench queue | Access Token |
| POST | `/matches/:id/join` | Join bench (first time) | Access Token |
| POST | `/matches/:id/leave` | Leave bench | Access Token |

### 2.7 Payments (Separate Module - Not Match Scoped)

Payments are for field rent communication, independent of matches.

#### Main Payer (creates payment request)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/payments` | Create payment request (main payer) | Access Token |
| GET | `/payments` | List all payment periods | Access Token |
| GET | `/payments/:id` | Get payment details | Access Token |
| PATCH | `/payments/:id` | Update payment info (amount, photo) | Main Payer |
| POST | `/payments/:id/evidence` | Upload QR/photo | Main Payer |

#### Player Payments

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/payments/:id/confirm` | Mark self as paid + upload evidence | Access Token |
| GET | `/payments/:id/confirmations` | List all confirmations | Access Token |

#### Main Payer Confirmations

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| PATCH | `/payments/:id/confirmations/:userId` | Confirm one player | Main Payer |
| POST | `/payments/:id/confirmations/bulk` | Bulk confirm all pending | Main Payer |

### 2.8 Chat

Chat is handled via WebSocket. See WebSocket Events section.

### 2.9 Stats

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/stats/rankings` | Global rankings | Public |
| GET | `/stats/season/:id` | Season stats | Public |
| GET | `/stats/mvp` | MVP leaderboard | Public |
| GET | `/stats/top-scorers` | Goal leaderboard | Public |
| GET | `/stats/top-assists` | Assist leaderboard | Public |

### 2.10 Weather

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/weather/forecast` | Get forecast for location | Public |
| GET | `/weather/match/:matchId` | Get weather for match time | Public |

### 2.11 Attendance Voting

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/matches/:id/votes` | Get attendance votes | Access Token |
| POST | `/matches/:id/votes` | Vote Yes/No (Maybe requires reason) | Access Token |
| PATCH | `/matches/:id/votes/:voteId` | Update vote | Access Token |
| DELETE | `/matches/:id/votes/:voteId` | Remove vote | Access Token |

> **Note:** When voting "Maybe", a `reason` field is required to explain attendance uncertainty.

### 2.12 Scheduler (Recurring Events)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/schedules` | List recurring schedules | Access Token |
| POST | `/schedules` | Create recurring schedule | Admin/Organizer |
| GET | `/schedules/:id` | Get schedule details | Access Token |
| PATCH | `/schedules/:id` | Update schedule | Admin/Organizer |
| DELETE | `/schedules/:id` | Delete schedule | Admin/Organizer |
| POST | `/schedules/:id/generate` | Generate next matches | System/Admin |

### 2.13 Events (Multimedia - Future Phase)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/events/:id/videos` | List videos for event | Public |
| POST | `/events/:id/videos` | Add video link | Access Token |
| DELETE | `/events/:id/videos/:videoId` | Remove video | Access Token |

---

## 3. WebSocket Events

### 3.1 Connection

```typescript
// Client connects with JWT
const socket = io('http://api:3001', {
  auth: { token: 'jwt_access_token' }
});
```

### 3.2 Match Gateway

**Client → Server**

| Event | Payload | Description |
|-------|---------|-------------|
| `match:join` | `{ matchId: string }` | Join match room |
| `match:leave` | `{ matchId: string }` | Leave match room |
| `match:event` | `{ matchId, eventType, data }` | Emit event |
| `match:request-sync` | `{ matchId }` | Request full state |

**Server → Client**

| Event | Payload | Description |
|-------|---------|-------------|
| `match:state` | `{ matchId, state, score, timer }` | State changed |
| `match:score` | `{ matchId, homeScore, awayScore, scorer }` | Goal scored |
| `match:timer` | `{ matchId, seconds, isRunning }` | Timer tick |
| `match:event` | `{ matchId, event }` | Event logged |
| `match:rotation` | `{ matchId, teams }` | Teams rotated |
| `match:error` | `{ code, message }` | Error occurred |

### 3.3 Chat Gateway

**Client → Server**

| Event | Payload | Description |
|-------|---------|-------------|
| `chat:join` | `{ matchId: string }` | Join chat room |
| `chat:leave` | `{ matchId: string }` | Leave chat room |
| `chat:message` | `{ matchId, content }` | Send message |

**Server → Client**

| Event | Payload | Description |
|-------|---------|-------------|
| `chat:message` | `{ id, matchId, userId, content, timestamp }` | New message |
| `chat:error` | `{ code, message }` | Error occurred |

### 3.4 Offline Sync

When client reconnects after being offline, it syncs queued actions:

**Client → Server**

| Event | Payload | Description |
|-------|---------|-------------|
| `sync:goals` | `{ events: MatchEvent[] }` | Replay offline goals |
| `sync:chat` | `{ messages: ChatMessage[] }` | Replay offline chat messages |
| `sync:timer-correct` | `{ matchId, timestamp }` | Request timer sync |

**Server → Client**

| Event | Payload | Description |
|-------|---------|-------------|
| `sync:state` | `{ match: MatchState }` | Full state after reconciliation |
| `sync:conflict` | `{ events: MatchEvent[] }` | Events that were modified |

---

## 4. Match Engine

### 4.1 State Machine

```mermaid
stateDiagram-v2
    [*] --> UPCOMING
    UPCOMING --> LIVE : start()
    LIVE --> PAUSED : pause()
    PAUSED --> LIVE : resume()
    LIVE --> COMPLETED : end()
    UPCOMING --> CANCELLED : cancel()
    COMPLETED --> [*]
```

### 4.2 State Transitions

| From | To | Trigger | Validation |
|------|----|---------|------------|
| UPCOMING | LIVE | `start()` | Min players reached, organizer confirmed |
| LIVE | PAUSED | `pause()` | Match in progress |
| PAUSED | LIVE | `resume()` | Match was paused |
| LIVE | COMPLETED | `end()` | Timer ended, 2 goals, or manual |
| UPCOMING | CANCELLED | `cancel()` | Organizer only |

### 4.3 Rules Enforcement (Configurable)

```typescript
interface MatchRules {
  // Duration
  duration: number;            // seconds (default: 300 = 5 min)
  
  // Win conditions
  maxGoals: number;             // goals to end match early (default: 2)
  winningTeamStays: boolean;    // winners stay for next match (default: true)
  
  // Draw behavior
  drawBehavior: 'both_leave' | 'home_stays' | 'away_stays' | 'replay';
  
  // Player behavior
  goalScorerStays: boolean;     // scorer stays on field (default: true)
  
  // Player limits
  minPlayers: number;             // to start match (default: 4)
  maxPlayersPerTeam: number;     // e.g., 4-8, configured by organizer per event/field
  
  // Optional halves
  halfDuration: number | null;  // if set, split into halves (e.g., 150)
}

// Default MVP rules
const DEFAULT_RULES: MatchRules = {
  duration: 300,
  maxGoals: 2,
  winningTeamStays: true,
  drawBehavior: 'both_leave',
  goalScorerStays: true,
  minPlayers: 4,
  maxPlayersPerTeam: 6, // Default placeholder, should be configured by organizer
  halfDuration: null,
};
```

#### Rule Override Hierarchy

1. **Global** - Platform defaults (admin configurable)
2. **Field/Session** - Applied to all matches at a specific field
3. **Per-match** - Specific to one match

#### Match End Triggers

| Trigger | Condition |
|---------|-----------|
| Timer expiry | `currentTime >= duration` |
| Max goals | `homeScore >= maxGoals` or `awayScore >= maxGoals` |
| Manual end | Organizer calls `end()` |

#### Post-Match Outcome Logic

```
After match ends:
├── Score 2-0, 2-1 → WINNING_TEAM_STAYS
├── Score 1-0     → WINNING_TEAM_STAYS  
├── Score 0-0    → BOTH_LEAVE (rotate both)
└── Score 1-1   → BOTH_LEAVE (draw)
```

The rotation manager uses these outcomes to automatically suggest next teams.

### 4.4 Bench & Rotation System

#### Bench Queue

Players joining a match enter the bench (waiting queue):
- **Order**: FIFO (first in, first out)
- **View**: Bench players can view live score, chat, and receive notifications
- **Max wait**: 2 full teams = 2 matches; 1 full team = 1 match

#### Rotation Flow

```
Match N starts:
1. System creates Match N+1 (upcoming)
2. Teams generated from: winner + bench players
3. Match N ends → Outcome determines rotation:
   
   WINNER_STAYS:
   - Winning players stay on field
   - Bench players fill remaining spots
   - New players join bench
   
   BOTH_LEAVE:
   - All bench players rotate in
   - New teams auto-generated
   
   INCOMPLETE_BENCH:
   - Not enough waiting players
   - Loser team chooses who stays
```

#### Manual Override

Any player can manually adjust teams when match is `UPCOMING`:

```typescript
// PUT /matches/:id/teams
interface TeamOverrideDto {
  homePlayers: number[];   // user IDs
  awayPlayers: number[];   // user IDs
  benchOrder: number[];    // reordered bench queue
  teamSizes: {
    home: number;
    away: number;
  };
}
```

All overrides are logged with:
- User ID who made the change
- Timestamp
- Previous vs new configuration

#### Notifications

Bench players receive notifications when:
- Match starts (their turn is coming)
- They're moved from bench to active team
- Match ends (rotation complete)

### 4.4 Undo Buffer

- Events can be undone within **1 minute**
- Only one undo per event
- Undo creates a reverse event in the log
- Score recalculated automatically

---

## 5. Matchmaking Engine

### 5.1 Team Balancing

```typescript
interface TeamBalancerOptions {
  algorithm: 'draft' | 'snake' | 'random';
  maxPlayersPerTeam: number;
  skillWeight: number;      // 0-1, how much skill affects placement
}

// Snake draft example:
// Round 1: Team A picks
// Round 2: Team B picks (2 players)
// Round 3: Team A picks (2 players)
// ...continues alternating
```

### 5.2 Rotation Logic

- Players rotate positions every match
- Fatigue tracked per player
- Substitutions tracked and logged

---

## 6. Weather Module

### 5.1 Purpose

Help players decide to attend based on weather conditions before match.

### 5.2 Data Source

- Integration with external weather API (OpenWeatherMap, WeatherAPI, etc.)
- Cached for performance
- Updated periodically for upcoming matches

### 5.3 Data Returned

```typescript
interface WeatherForecast {
  temperature: number;      // Celsius
  condition: string;       // sunny, cloudy, rain, etc.
  icon: string;            // icon code
  humidity: number;        // percentage
  windSpeed: number;       // km/h
  precipitation: number;   // probability %
}
```

---

## 7. Attendance Voting System

### 7.1 Vote Options

| Option | Meaning | Bench Priority |
|--------|---------|----------------|
| **Yes** | Will attend | High - enters bench queue |
| **No** | Won't attend | Removed from bench |
| **Maybe** | Might attend - requires written reason | Low - enters bench but lower priority |

### 7.2 Connected to Weather

- Weather displayed before voting
- Players can make informed decision

### 7.3 Vote Response

```typescript
interface VoteDto {
  matchId: string;
  status: 'yes' | 'no' | 'maybe';
  reason?: string; // Required when status is 'maybe'
}
```

---

## 8. Scheduler Module (Recurring Events)

### 7.1 Schedule Configuration

```typescript
interface RecurringSchedule {
  id: string;
  name: string;                    // e.g., "Saturday Football"
  fieldName: string;
  dayOfWeek: number;               // 0-6 (Sunday-Saturday)
  time: string;                    // e.g., "16:00"
  pattern: 'weekly' | 'biweekly' | 'monthly';
  duration: number;                // weeks to generate ahead
  maxPlayers: number;
  price: number;
  createdBy: string;               // user ID
  isActive: boolean;
}
```

### 7.2 Auto-Match Generation

- System generates upcoming matches based on schedule
- Players can add to personal calendar (ICS export)
- Connected to attendance voting

---

## 9. Payment Flow

### 6.1 Payment States

```
PENDING → MARKED_AS_PAID → CONFIRMED
    ↑           ↓               ↓
    └───────────┴── DISPUTED ←─┘
```

### 6.2 State Descriptions

| State | Description | Who Can Set |
|-------|-------------|-------------|
| PENDING | Player hasn't paid | System |
| MARKED_AS_PAID | Player declared payment | Player |
| CONFIRMED | Organizer verified | Organizer |
| DISPUTED | Player disputes status | Player |

---

## 10. Error Handling

### 7.1 HTTP Error Codes

| Code | Usage |
|------|-------|
| 400 | Bad request, validation error |
| 401 | Unauthorized, invalid token |
| 403 | Forbidden, insufficient role |
| 404 | Resource not found |
| 409 | Conflict (e.g., match already started) |
| 422 | Business logic error |
| 500 | Internal server error |

### 7.2 Error Response Format

```typescript
{
  "statusCode": 400,
  "message": "Match already in progress",
  "error": "MATCH_IN_PROGRESS"
}
```

---

## 11. Validation

### 8.1 DTO Validation (class-validator)

```typescript
// create-match.dto.ts
export class CreateMatchDto {
  @IsDateString()
  scheduledAt: string;

  @IsNumber()
  @Min(2)
  @Max(100)
  maxPlayers: number;

  @IsString()
  @IsOptional()
  location?: string;

  @IsNumber()
  @Min(0)
  price: number;
}
```

---

## 12. Pagination

List endpoints support pagination:

```typescript
GET /matches?page=1&limit=20&status=upcoming

Response:
{
  "data": [...],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

---

## 13. Rate Limiting

| Endpoint | Limit |
|----------|-------|
| Auth (login) | 5/minute |
| Match events | 5/second |
| Chat messages | 1/second |
| Other | 100/minute |

---

## 14. API Versioning

```
/api/v1/matches
/api/v1/users

// Header-based (alternative)
Accept: application/vnd.fucho.v1+json
```
