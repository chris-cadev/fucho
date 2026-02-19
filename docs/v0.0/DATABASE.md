# Database Design Document

## 1. Entity Relationship Diagram

```mermaid
erDiagram
    USER {
        int id PK
        varchar email UK
        varchar password
        varchar name
        varchar nickname
        varchar phone
        varchar role
        varchar skill_level
        varchar avatar_url
        timestamp created_at
        timestamp updated_at
    }

    MATCH {
        int id PK
        int organizer_id FK
        int field_id FK
        varchar field_name
        varchar field_address
        timestamp scheduled_at
        varchar status
        int home_score
        int away_score
        int duration
        int current_timer
        int max_players
        int price
        jsonb weather
        jsonb rules
        varchar outcome
        int next_match_id FK
        int prev_match_id FK
        jsonb bench_order
        jsonb team_sizes
        varchar notes
        timestamp created_at
        timestamp updated_at
        timestamp started_at
        timestamp completed_at
    }

    TEAM {
        int id PK
        int match_id FK
        varchar name
        varchar side
        varchar color
        int score
        int order_num
    }

    MATCH_PLAYER {
        int id PK
        int match_id FK
        int team_id FK
        int user_id FK
        varchar team_side
        varchar position
        boolean is_captain
        varchar attendance_status
        varchar payment_status
        int bench_position
        int bench_wait_matches
        timestamp joined_at
    }

    MATCH_EVENT {
        int id PK
        int match_id FK
        int team_id FK
        int player_id FK
        varchar event_type
        int minute
        int second
        jsonb metadata
        timestamp created_at
        timestamp undone_at
        int undone_by FK
    }

    PAYMENT_PERIOD {
        int id PK
        int main_payer_id FK
        int amount
        varchar period
        varchar field_name
        varchar field_address
        text payment_photo_url
        varchar bank_account
        varchar bank_name
        varchar status
        timestamp created_at
        timestamp updated_at
    }

    PAYMENT_CONFIRMATION {
        int id PK
        int payment_period_id FK
        int user_id FK
        int amount
        text evidence_photo_url
        timestamp marked_as_paid_at
        timestamp confirmed_at
        int confirmed_by FK
        timestamp created_at
    }

    CHAT_MESSAGE {
        int id PK
        int match_id FK
        int user_id FK
        varchar content
        varchar type
        timestamp created_at
    }

    REFRESH_TOKEN {
        int id PK
        int user_id FK
        varchar token UK
        timestamp expires_at
        timestamp created_at
    }

    TEAM_OVERRIDE {
        int id PK
        int match_id FK
        int user_id FK
        jsonb previous_config
        jsonb new_config
        varchar reason
        timestamp created_at
    }

    USER ||--o{ MATCH : organizes
    USER ||--o{ MATCH_PLAYER : plays
    USER ||--o{ MATCH_EVENT : creates
    USER ||--o{ CHAT_MESSAGE : sends
    USER ||--o{ PAYMENT_PERIOD : pays
    USER ||--o{ PAYMENT_CONFIRMATION : confirms
    USER ||--o{ REFRESH_TOKEN : has
    USER ||--o{ TEAM_OVERRIDE : makes

    MATCH ||--o{ TEAM : has
    MATCH ||--o{ MATCH_PLAYER : includes
    MATCH ||--o{ MATCH_EVENT : has
    MATCH ||--o{ CHAT_MESSAGE : has
    MATCH ||--o{ TEAM_OVERRIDE : tracks

    TEAM ||--o{ MATCH_PLAYER : has

    MATCH_PLAYER }o--|| TEAM : belongs_to
    MATCH_PLAYER }o--|| USER : is

    MATCH_EVENT }o--|| TEAM : scored_by
    MATCH_EVENT }o--|| USER : created_by

    PAYMENT_PERIOD ||--o{ PAYMENT_CONFIRMATION : has
    PAYMENT_CONFIRMATION }o--|| USER : from

    ATTENDANCE_VOTE {
        int id PK
        int match_id FK
        int user_id FK
        varchar status
        timestamp created_at
        timestamp updated_at
    }

    RECURRING_SCHEDULE {
        int id PK
        int created_by FK
        varchar name
        varchar field_name
        int day_of_week
        varchar time
        varchar pattern
        int duration_weeks
        int max_players
        int price
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    EVENT_SESSION {
        int id PK
        varchar name
        date event_date
        varchar field_name
        int schedule_id FK
        timestamp created_at
    }

    EVENT_VIDEO {
        int id PK
        int event_id FK
        int uploaded_by FK
        varchar title
        varchar url
        timestamp created_at
    }

    SEASON {
        int id PK
        varchar name
        varchar period_type
        date start_date
        date end_date
        boolean is_active
        timestamp created_at
    }

    SEASON_STATS {
        int id PK
        int season_id FK
        int user_id FK
        int matches_played
        int goals
        int assists
        int mvp_count
    }

    USER ||--o{ ATTENDANCE_VOTE : votes
    MATCH ||--o{ ATTENDANCE_VOTE : has
    USER ||--o{ RECURRING_SCHEDULE : creates
    USER ||--o{ EVENT_VIDEO : uploads
    EVENT_SESSION ||--o{ EVENT_VIDEO : has
    SEASON ||--o{ SEASON_STATS : has
```
       │     │   RefreshToken   │
       │     ├──────────────────┤
       │     │ id                │
       │────<│ userId            │
       │     │ token             │
       │     │ expiresAt         │
       │     │ createdAt         │
       │     └──────────────────┘
```

---

## 2. Drizzle Schema

### 2.1 Users

```typescript
// database/schema/users.ts
import { pgTable, serial, varchar, text, timestamp, integer, pgEnum } from 'drizzle-orm/pg-core';

export const roleEnum = pgEnum('role', ['player', 'captain', 'organizer', 'admin']);
export const skillLevelEnum = pgEnum('skill_level', ['beginner', 'intermediate', 'advanced', 'professional']);

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  password: varchar('password', { length: 255 }).notNull(),
  name: varchar('name', { length: 100 }).notNull(),
  nickname: varchar('nickname', { length: 50 }),
  phone: varchar('phone', { length: 20 }),
  role: roleEnum('role').notNull().default('player'),
  skillLevel: skillLevelEnum('skill_level').default('intermediate'),
  avatarUrl: varchar('avatar_url', { length: 500 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
```

### 2.2 Matches

```typescript
// database/schema/matches.ts
import { pgTable, serial, varchar, timestamp, integer, boolean, pgEnum, jsonb } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const matchStatusEnum = pgEnum('match_status', ['upcoming', 'live', 'paused', 'completed', 'cancelled']);

export const matches = pgTable('matches', {
  id: serial('id').primaryKey(),
  organizerId: integer('organizer_id').notNull().references(() => users.id),
  fieldId: integer('field_id'), // Optional reference to fields table
  fieldName: varchar('field_name', { length: 200 }),
  fieldAddress: varchar('field_address', { length: 500 }),
  scheduledAt: timestamp('scheduled_at').notNull(),
  status: matchStatusEnum('status').notNull().default('upcoming'),
  homeScore: integer('home_score').default(0),
  awayScore: integer('away_score').default(0),
  duration: integer('duration').default(300), // 5 minutes in seconds
  currentTimer: integer('current_timer').default(0), // Current timer value in seconds
  maxPlayers: integer('max_players').default(16),
  price: integer('price').notNull().default(0), // In cents
  weather: jsonb('weather'), // { temperature, condition, icon }
  
  // Rules configuration (JSONB - allows flexible overrides)
  rules: jsonb('rules').$type<MatchRules>().default({
    duration: 300,
    maxGoals: 2,
    winningTeamStays: true,
    drawBehavior: 'both_leave',
    goalScorerStays: true,
    minPlayers: 4,
    maxPlayersPerTeam: 8,
    halfDuration: null,
  }),
  
  // Match outcome (determined at match end)
  outcome: varchar('outcome', { length: 20 }), // 'home_win', 'away_win', 'draw'
  
  // Rotation & bench tracking
  nextMatchId: integer('next_match_id'), // For rotation chain
  prevMatchId: integer('prev_match_id'), // Previous match in chain
  benchOrder: jsonb('bench_order').$type<number[]>().default([]), // Queue of user IDs waiting
  teamSizes: jsonb('team_sizes').$type<{ home: number; away: number }>().default({ home: 4, away: 4 }),
  
  notes: varchar('notes', { length: 500 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  startedAt: timestamp('started_at'),
  completedAt: timestamp('completed_at'),
});

// Type for rules (used in schema and API)
type MatchRules = {
  duration: number;
  maxGoals: number;
  winningTeamStays: boolean;
  drawBehavior: 'both_leave' | 'home_stays' | 'away_stays' | 'replay';
  goalScorerStays: boolean;
  minPlayers: number;
  maxPlayersPerTeam: number;
  halfDuration: number | null;
};

// Relations
export const matchesRelations = relations(matches, ({ many, one }) => ({
  organizer: one(users, {
    fields: [matches.organizerId],
    references: [users.id],
  }),
  players: many(matchPlayers),
  events: many(matchEvents),
  payments: many(payments),
  chatMessages: many(chatMessages),
  homeTeam: one(teams, { fields: [matches.id], references: [teams.matchId] }),
  awayTeam: one(teams, { fields: [matches.id], references: [teams.matchId] }),
}));
```

### 2.3 Teams

```typescript
// database/schema/teams.ts
export const teams = pgTable('teams', {
  id: serial('id').primaryKey(),
  matchId: integer('match_id').notNull().references(() => matches.id),
  name: varchar('name', { length: 50 }).notNull(), // e.g., "Team A", "Team Azul"
  side: varchar('side', { length: 10 }).notNull(), // 'home' or 'away'
  color: varchar('color', { length: 20 }), // Hex color
  score: integer('score').default(0),
  order: integer('order').default(0), // For rotation
});

export const teamsRelations = relations(teams, ({ one, many }) => ({
  match: one(matches, {
    fields: [teams.matchId],
    references: [matches.id],
  }),
  players: many(matchPlayers),
  events: many(matchEvents),
}));
```

### 2.4 MatchPlayers

```typescript
// database/schema/match-players.ts
export const attendanceStatusEnum = pgEnum('attendance_status', ['pending', 'confirmed', 'declined', 'maybe']);
export const teamSideEnum = pgEnum('team_side', ['home', 'away', 'bench']);

export const matchPlayers = pgTable('match_players', {
  id: serial('id').primaryKey(),
  matchId: integer('match_id').notNull().references(() => matches.id),
  teamId: integer('team_id').references(() => teams.id),
  userId: integer('user_id').notNull().references(() => users.id),
  teamSide: teamSideEnum('team_side'), // 'home', 'away', or 'bench'
  position: varchar('position', { length: 50 }), // e.g., "goalkeeper", "forward"
  isCaptain: boolean('is_captain').default(false),
  attendanceStatus: attendanceStatusEnum('attendance_status').default('pending'),
  paymentStatus: varchar('payment_status', { length: 20 }).default('pending'), // pending, marked_as_paid, confirmed, disputed
  
  // Bench tracking
  benchPosition: integer('bench_position'), // Position in bench queue (0 = first)
  benchWaitMatches: integer('bench_wait_matches').default(0), // How many matches waited
  
  joinedAt: timestamp('joined_at').defaultNow(),
});

export const matchPlayersRelations = relations(matchPlayers, ({ one }) => ({
  match: one(matches, {
    fields: [matchPlayers.matchId],
    references: [matches.id],
  }),
  team: one(teams, {
    fields: [matchPlayers.teamId],
    references: [teams.id],
  }),
  user: one(users, {
    fields: [matchPlayers.userId],
    references: [users.id],
  }),
}));
```

### 2.5 MatchEvents

```typescript
// database/schema/match-events.ts
export const eventTypeEnum = pgEnum('event_type', ['goal', 'foul', 'shot', 'substitution', 'yellow_card', 'red_card']);

export const matchEvents = pgTable('match_events', {
  id: serial('id').primaryKey(),
  matchId: integer('match_id').notNull().references(() => matches.id),
  teamId: integer('team_id').references(() => teams.id),
  playerId: integer('player_id').references(() => users.id),
  type: eventTypeEnum('event_type').notNull(),
  minute: integer('minute').notNull(), // Minute in match (0-5)
  second: integer('second').notNull(),  // Second in minute (0-59)
  metadata: jsonb('metadata'), // { assistPlayerId?, shotType?, etc }
  createdAt: timestamp('created_at').defaultNow().notNull(),
  undoneAt: timestamp('undone_at'), // If event was undone
  undoneBy: integer('undone_by').references(() => users.id),
});

export const matchEventsRelations = relations(matchEvents, ({ one }) => ({
  match: one(matches, {
    fields: [matchEvents.matchId],
    references: [matches.id],
  }),
  team: one(teams, {
    fields: [matchEvents.teamId],
    references: [teams.id],
  }),
  player: one(users, {
    fields: [matchEvents.playerId],
    references: [users.id],
  }),
}));
```

### 2.6 Payments (Separate from Matches)

Payment module is for field rent communication, not linked to matches.

```typescript
// database/schema/payments.ts

// Payment periods (e.g., "February 2026")
export const paymentPeriods = pgTable('payment_periods', {
  id: serial('id').primaryKey(),
  mainPayerId: integer('main_payer_id').notNull().references(() => users.id),
  
  // Field rent details
  amount: integer('amount').notNull(), // Total amount in cents
  period: varchar('period', { length: 50 }).notNull(), // e.g., "February 2026"
  fieldName: varchar('field_name', { length: 200 }),
  fieldAddress: varchar('field_address', { length: 500 }),
  
  // Payment info (photo or account)
  paymentPhotoUrl: text('payment_photo_url'), // QR code photo URL
  bankAccount: varchar('bank_account', { length: 200 }), // Account number
  bankName: varchar('bank_name', { length: 100 }),
  
  // Status
  status: varchar('status', { length: 20 }).default('active'), // active, closed
  
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Player confirmations (each player confirms they paid)
export const paymentConfirmations = pgTable('payment_confirmations', {
  id: serial('id').primaryKey(),
  paymentPeriodId: integer('payment_period_id').notNull().references(() => paymentPeriods.id),
  userId: integer('user_id').notNull().references(() => users.id),
  
  // Player marks self as paid
  amount: integer('amount').notNull(), // Amount player paid
  evidencePhotoUrl: text('evidence_photo_url'), // Screenshot proof
  markedAsPaidAt: timestamp('marked_as_paid_at').defaultNow(),
  
  // Main payer confirms
  confirmedAt: timestamp('confirmed_at'),
  confirmedBy: integer('confirmed_by').references(() => users.id),
  
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const paymentPeriodsRelations = relations(paymentPeriods, ({ many }) => ({
  confirmations: many(paymentConfirmations),
  mainPayer: one(users, {
    fields: [paymentPeriods.mainPayerId],
    references: [users.id],
  }),
}));

export const paymentConfirmationsRelations = relations(paymentConfirmations, ({ one }) => ({
  paymentPeriod: one(paymentPeriods, {
    fields: [paymentConfirmations.paymentPeriodId],
    references: [paymentPeriods.id],
  }),
  user: one(users, {
    fields: [paymentConfirmations.userId],
    references: [users.id],
  }),
  confirmer: one(users, {
    fields: [paymentConfirmations.confirmedBy],
    references: [users.id],
  }),
}));
```

### 2.7 Chat Messages

```typescript
// database/schema/chat-messages.ts
export const chatMessages = pgTable('chat_messages', {
  id: serial('id').primaryKey(),
  matchId: integer('match_id').notNull().references(() => matches.id),
  userId: integer('user_id').notNull().references(() => users.id),
  content: varchar('content', { length: 1000 }).notNull(),
  type: varchar('type', { length: 20 }).default('text'), // text, system
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  match: one(matches, {
    fields: [chatMessages.matchId],
    references: [matches.id],
  }),
  user: one(users, {
    fields: [chatMessages.userId],
    references: [users.id],
  }),
}));
```

### 2.8 Team Override Audit Log

```typescript
// database/schema/team-overrides.ts
export const teamOverrides = pgTable('team_overrides', {
  id: serial('id').primaryKey(),
  matchId: integer('match_id').notNull().references(() => matches.id),
  userId: integer('user_id').notNull().references(() => users.id), // Who made the change
  previousConfig: jsonb('previous_config'), // { homePlayers, awayPlayers, benchOrder }
  newConfig: jsonb('new_config'), // { homePlayers, awayPlayers, benchOrder }
  reason: varchar('reason', { length: 500 }), // Optional reason for override
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
```

### 2.9 Refresh Tokens

```typescript
// database/schema/refresh-tokens.ts
export const refreshTokens = pgTable('refresh_tokens', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id),
  token: varchar('token', { length: 500 }).notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
```

### 2.9 Attendance Votes

```typescript
// database/schema/attendance-votes.ts
export const voteStatusEnum = pgEnum('vote_status', ['yes', 'no', 'maybe']);

export const attendanceVotes = pgTable('attendance_votes', {
  id: serial('id').primaryKey(),
  matchId: integer('match_id').notNull().references(() => matches.id),
  userId: integer('user_id').notNull().references(() => users.id),
  status: voteStatusEnum('vote_status').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
```

### 2.10 Recurring Schedules

```typescript
// database/schema/schedules.ts
export const schedulePatternEnum = pgEnum('schedule_pattern', ['weekly', 'biweekly', 'monthly']);

export const recurringSchedules = pgTable('recurring_schedules', {
  id: serial('id').primaryKey(),
  createdBy: integer('created_by').notNull().references(() => users.id),
  name: varchar('name', { length: 100 }).notNull(),
  fieldName: varchar('field_name', { length: 200 }),
  dayOfWeek: integer('day_of_week').notNull(), // 0-6 (Sunday-Saturday)
  time: varchar('time', { length: 5 }).notNull(), // "16:00"
  pattern: schedulePatternEnum('pattern').notNull(),
  durationWeeks: integer('duration_weeks').default(4),
  maxPlayers: integer('max_players').default(16),
  price: integer('price').notNull(),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
```

### 2.11 Event Sessions

```typescript
// database/schema/events.ts
export const eventSessions = pgTable('event_sessions', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  eventDate: date('event_date').notNull(),
  fieldName: varchar('field_name', { length: 200 }),
  scheduleId: integer('schedule_id').references(() => recurringSchedules.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const eventVideos = pgTable('event_videos', {
  id: serial('id').primaryKey(),
  eventId: integer('event_id').notNull().references(() => eventSessions.id),
  uploadedBy: integer('uploaded_by').notNull().references(() => users.id),
  title: varchar('title', { length: 200 }),
  url: varchar('url', { length: 500 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
```

### 2.12 Seasons

```typescript
// database/schema/seasons.ts
export const seasonPeriodEnum = pgEnum('season_period', ['quarterly', 'monthly', 'custom']);

export const seasons = pgTable('seasons', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  periodType: seasonPeriodEnum('period_type').default('quarterly'),
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const seasonStats = pgTable('season_stats', {
  id: serial('id').primaryKey(),
  seasonId: integer('season_id').notNull().references(() => seasons.id),
  userId: integer('user_id').notNull().references(() => users.id),
  matchesPlayed: integer('matches_played').default(0),
  goals: integer('goals').default(0),
  assists: integer('assists').default(0),
  mvpCount: integer('mvp_count').default(0),
});
```

### 2.13 Full Schema Export

```typescript
// database/schema/index.ts
export';
export * from * from './users './matches';
export * from './teams';
export * from './match-players';
export * from './match-events';
export * from './payments';
export * from './chat-messages';
export * from './refresh-tokens';
```

---

## 3. Indexes

```typescript
// Add indexes to frequently queried columns
import { index } from 'drizzle-orm/pg-core';

// Matches
matches.status,
matches.scheduledAt,
matches.organizerId,

// Match Players
matchPlayers.matchId,
matchPlayers.userId,
matchPlayers.paymentStatus,

// Match Events
matchEvents.matchId,
matchEvents.type,
matchEvents.createdAt,

// Payments
payments.matchId,
payments.userId,
payments.status,

// Chat
chatMessages.matchId,
chatMessages.createdAt,
```

---

## 4. Redis Usage

### 4.1 Session Cache

```typescript
// Store active sessions
session:{userId} -> { accessToken, expiresAt }
```

### 4.2 Real-Time Match State

```typescript
// Current match state for fast reads
match:{matchId}:state -> { homeScore, awayScore, timer, status }
```

### 4.3 Pub/Sub for WebSocket Sync

```typescript
// Notify all instances of match updates
match:updates -> { matchId, event }
chat:updates -> { matchId, message }
```

---

## 5. Migrations Strategy

```
database/
├── migrations/
│   ├── 001_initial_schema.sql
│   ├── 002_add_match_events.sql
│   └── ...
└── schema.ts  # Drizzle schema definition
```

### Migration Commands

```bash
# Generate migration from schema changes
npm run db:generate

# Apply migrations
npm run db:migrate

# Reset database (dev only)
npm run db:reset

# Seed database
npm run db:seed
```

---

## 6. Type Exports

```typescript
// Types derived from schema
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Match = typeof matches.$inferSelect;
export type NewMatch = typeof matches.$inferInsert;
export type MatchEvent = typeof matchEvents.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type ChatMessage = typeof chatMessages.$inferSelect;
```
