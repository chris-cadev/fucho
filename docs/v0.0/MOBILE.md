# Mobile Architecture Document

## 1. Technology Stack

| Component | Technology | Version |
|-----------|------------|---------|
| Framework | React Native (no Expo) | SDK 52+ |
| Language | TypeScript | 5.x |
| Navigation | React Navigation v7 | Bottom tabs + Stack |
| HTTP Client | Axios | 1.x |
| Server State | TanStack React Query | 5.x |
| WebSocket | socket.io-client | 4.x |
| Forms | React Hook Form | 7.x |
| Validation | Zod | 3.x |
| UI Components | Custom (based on HCI spec) | - |

---

## 2. Project Structure

```
mobile/
├── src/
│   ├── app/
│   │   ├── _layout.tsx           # Root layout
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   └── register/
│   │   └── (main)/
│   │       ├── _layout.tsx       # Tab navigator layout
│   │       ├── index.tsx         # Upcoming matches
│   │       ├── live/
│   │       │   └── [matchId].tsx # Live match screen
│   │       ├── history/
│   │       ├── chat/
│   │       │   └── [matchId].tsx # Match chat
│   │       └── profile/
│   │
│   ├── components/
│   │   ├── ui/                   # Base UI components
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Badge.tsx
│   │   │   └── Typography.tsx
│   │   ├── match/
│   │   │   ├── ScoreBoard.tsx    # Live score display
│   │   │   ├── Timer.tsx          # Match timer
│   │   │   ├── GoalButton.tsx     # Large goal button (HCI)
│   │   │   ├── TeamList.tsx
│   │   │   └── PlayerCard.tsx
│   │   ├── payment/
│   │   │   ├── PaymentStatus.tsx
│   │   │   └── QRDisplay.tsx
│   │   ├── weather/
│   │   │   ├── WeatherDisplay.tsx
│   │   │   └── WeatherCard.tsx
│   │   ├── voting/
│   │   │   ├── VoteButtons.tsx
│   │   │   └── VoteStatus.tsx
│   │   ├── scheduler/
│   │   │   ├── ScheduleCard.tsx
│   │   │   └── CalendarExport.tsx
│   │   └── chat/
│   │       ├── MessageList.tsx
│   │       └── MessageInput.tsx
│   │
│   ├── hooks/
│   │   ├── useAuth.ts            # Auth context
│   │   ├── useMatches.ts         # React Query hooks
│   │   ├── useSocket.ts          # WebSocket connection
│   │   └── useLiveMatch.ts       # Live match state
│   │
│   ├── services/
│   │   ├── api.ts                # Axios instance
│   │   ├── socket.ts             # Socket.io client
│   │   └── auth.ts               # Auth service
│   │
│   ├── stores/                   # (Minimal - use React Query)
│   │
│   ├── types/
│   │   ├── api.ts                # API response types
│   │   └── models.ts             # Domain models
│   │
│   ├── utils/
│   │   ├── constants.ts
│   │   ├── helpers.ts
│   │   └── theme.ts
│   │
│   └── config/
│       └── index.ts              # API URLs, env vars
│
├── App.tsx
├── app.json
└── package.json
```

---

## 3. Navigation Structure

### 3.1 Auth Flow

```
(auth) Stack Navigator
├── Login Screen
└── Register Screen
```

### 3.2 Main Flow

```
(main) Tab Navigator (Bottom Tabs)
├── Upcoming (Stack)
│   ├── Match List
│   ├── Match Detail
│   │   ├── Weather Display
│   │   └── Attendance Voting
│   └── Scheduler (Stack)
│       ├── Schedule List
│       └── Create Schedule (Admin)
│
├── Live (Stack)
│   ├── Active Match
│   └── Match Detail
│
├── History (Stack)
│   ├── Past Matches List
│   └── Match Summary
│
└── Profile (Stack)
    ├── User Profile
    ├── Settings
    └── My Stats
```

### 3.3 Nested Stacks

```
Match Detail Screen
├── Weather Display
├── Attendance Voting
├── Team Selection Modal
├── Payment Screen
├── Chat Screen
└── Attendance List
```

---

## 4. State Management

### 4.1 Server State (React Query)

```typescript
// hooks/useMatches.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

export function useMatches() {
  return useQuery({
    queryKey: ['matches', 'upcoming'],
    queryFn: () => api.get('/matches?status=upcoming'),
  });
}

export function useMatch(matchId: string) {
  return useQuery({
    queryKey: ['match', matchId],
    queryFn: () => api.get(`/matches/${matchId}`),
  });
}

export function useJoinMatch() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (matchId: string) => 
      api.post(`/matches/${matchId}/attendance`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matches'] });
    },
  });
}

export function usePaymentStatus(matchId: string, userId: string) {
  return useQuery({
    queryKey: ['payment', matchId, userId],
    queryFn: () => api.get(`/matches/${matchId}/payments/${userId}`),
  });
}
```

### 4.2 Live Match State (React Query + Optimistic Updates)

```typescript
// hooks/useLiveMatch.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSocket } from './useSocket';
import { useEffect, useState } from 'react';

export function useLiveMatch(matchId: string) {
  const { socket } = useSocket();
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);

  // Subscribe to match updates
  useEffect(() => {
    if (!socket) return;
    
    socket.emit('match:join', { matchId });
    
    socket.on('match:state', (state) => {
      queryClient.setQueryData(['match', matchId], state);
    });
    
    socket.on('match:score', (score) => {
      queryClient.setQueryData(['match', matchId], (old: any) => ({
        ...old,
        homeScore: score.homeScore,
        awayScore: score.awayScore,
      }));
    });
    
    socket.on('match:timer', (timer) => {
      queryClient.setQueryData(['match', matchId], (old: any) => ({
        ...old,
        currentTimer: timer.seconds,
        isRunning: timer.isRunning,
      }));
    });
    
    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));
    
    return () => {
      socket.emit('match:leave', { matchId });
    };
  }, [socket, matchId, queryClient]);

  return { isConnected };
}
```

### 4.3 Local UI State (useState)

```typescript
// In components - no global state needed
function MatchScreen() {
  const [showUndoConfirm, setShowUndoConfirm] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'details' | 'chat'>('details');
  // ... use React Query for server data
}
```

---

## 5. Key Screens

### 5.1 Upcoming Matches (Home)

```
┌─────────────────────────────┐
│  Upcoming Matches     [+]   │  Header
├─────────────────────────────┤
│  ┌─────────────────────┐    │
│  │ Tomorrow • 8:00 PM  │    │
│  │ Cancha Central      │    │
│  │ 12/16 players • $10  │    │
│  │ [Join] [Details]    │    │
│  └─────────────────────┘    │
│                             │
│  ┌─────────────────────┐    │
│  │ Saturday • 10:00 AM │    │
│  │ Cancha Norte        │    │
│  │ 8/16 players • $10  │    │
│  │ [Join] [Details]    │    │
│  └─────────────────────┘    │
│                             │
├─────────────────────────────┤
│ [Upcoming] [Live] [History]│  Bottom Tabs
└─────────────────────────────┘
```

### 5.2 Live Match (HCI-Compliant)

Per HCI spec: Large targets (≥56px), high contrast, minimal elements.

```
┌─────────────────────────────┐
│ ⏱ 03:45          [Pause]   │  Timer (large)
├─────────────────────────────┤
│                             │
│       2 - 1                │  Score (largest)
│    Home    Away             │  Element
│                             │
├─────────────────────────────┤
│  ┌────────┐   ┌────────┐   │
│  │  +GOAL │   │  +GOAL │   │  Buttons ≥20% width
│  │ (56px) │   │ (56px) │   │  ≥56px height
│  └────────┘   └────────┘   │
├─────────────────────────────┤
│  Team A          Team B    │
│  ⚽ Player1      ⚽ Player4 │
│  ⚽ Player2      ⚽ Player5 │
│  ⚽ Player3      ⚽ Player6 │
├─────────────────────────────┤
│ [Undo] [Chat]    [Settings]│
├─────────────────────────────┤
│ [Upcoming] [Live] [History]│
└─────────────────────────────┘
```

### 5.3 Payment Screen (Separate Module)

Payments are for field rent communication, not match-scoped.

```
┌─────────────────────────────┐
│  Field Rent Payment         │
├─────────────────────────────┤
│                             │
│  Period: February 2026       │
│  Field: Cancha Central      │
│  Total: $200.00             │
│                             │
│  ┌─────────────────────┐    │
│  │   QR Code Photo     │    │  Main payer uploads
│  │   or                │    │
│  │   Account: 123456   │    │
│  │   Bank: BBVA        │    │
│  └─────────────────────┘    │
│                             │
│  ─────────────────────────   │
│                             │
│  Your Confirmations:        │
│  ┌─────────────────────┐    │
│  │ ✅ $20 - Paid      │    │  You marked as paid
│  │   [Evidence Photo] │    │
│  └─────────────────────┘    │
│                             │
│  [Mark as Paid + Upload]   │  Primary action
│                             │
├─────────────────────────────┤
│ [Upcoming] [Live] [History]│
└─────────────────────────────┘
```

**Main Payer View (who pays field rent):**
```
┌─────────────────────────────┐
│  Field Rent Payment         │
├─────────────────────────────┤
│  Period: February 2026     │
│  Total: $200.00            │
│                             │
│  Confirmations (3 pending): │
│  ┌─────────────────────┐    │
│  │ ⏳ Juan - $20       │    │
│  │    [Evidence]      │    │
│  │ [✓ Confirm]        │    │
│  ├─────────────────────┤    │
│  │ ⏳ Pedro - $20      │    │
│  │    [Evidence]      │    │
│  │ [✓ Confirm]        │    │
│  └─────────────────────┘    │
│                             │
│  [Confirm All]              │  Bulk confirm
│                             │
├─────────────────────────────┤
│ [Upcoming] [Live] [History]│
└─────────────────────────────┘
```

### 5.4 Weather Display

Shown in match detail to help players decide attendance.

```
┌─────────────────────────────┐
│  ☀️ Sunny                  │
│  Temperature: 24°C          │
│  Humidity: 65%              │
│  Wind: 10 km/h             │
│  Precipitation: 10%        │
└─────────────────────────────┘
```

### 5.5 Attendance Voting

Players vote Yes/No/Maybe based on weather and other factors. "Maybe" requires a written reason.

```
┌─────────────────────────────┐
│  Will you attend?          │
│                             │
│  [Yes ✓] [No] [Maybe]      │
│                             │
│  If Maybe, explain:        │
│  ┌─────────────────────┐   │
│  │ Depends on work...  │   │  ← Required for Maybe
│  └─────────────────────┘   │
│                             │
│  Current votes:             │
│  ✅ Yes: 8                  │
│  ❌ No: 2                   │
│  ❓ Maybe: 3 (reasons: ...)│
└─────────────────────────────┘
```

### 5.6 Scheduler (Recurring Events)

Admin/Organizer creates recurring schedules.

```
┌─────────────────────────────┐
│  Recurring Schedules        │
├─────────────────────────────┤
│  ┌─────────────────────┐    │
│  │ Saturday Football   │    │
│  │ Every Saturday 4PM │    │
│  │ [Edit] [Delete]    │    │
│  └─────────────────────┘    │
│                             │
│  ┌─────────────────────┐    │
│  │ Wednesday Match     │    │
│  │ Every Wed 6PM      │    │
│  │ [Edit] [Delete]    │    │
│  └─────────────────────┘    │
│                             │
│  [+ Add Schedule]           │
└─────────────────────────────┘
```

---

## 6. WebSocket Integration

### 6.1 Connection Management

```typescript
// services/socket.ts
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../hooks/useAuth';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(CONFIG.API_URL, {
      auth: (cb) => {
        // Get token from storage
        const token = getAccessToken();
        cb({ token });
      },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });
  }
  return socket;
}

export function useSocket() {
  const [socket, setSocket] = useState<Socket | null>(null);
  
  useEffect(() => {
    const s = getSocket();
    setSocket(s);
    return () => {
      // Don't disconnect on unmount - keep alive
    };
  }, []);
  
  return { socket };
}
```

### 6.2 Event Handling

```typescript
// hooks/useSocketEvents.ts
export function useMatchSocketEvents(matchId: string) {
  const { socket } = useSocket();
  const queryClient = useQueryClient();
  
  useEffect(() => {
    if (!socket) return;
    
    socket.on('match:score', (data) => {
      // Optimistic update handled in useLiveMatch
      // Show success animation
      showGoalAnimation(data.team);
    });
    
    socket.on('match:timer', (timer) => {
      // Update timer display
    });
    
    socket.on('match:error', (error) => {
      showError(error.message);
    });
    
    return () => {
      socket.off('match:score');
      socket.off('match:timer');
      socket.off('match:error');
    };
  }, [socket, matchId]);
}
```

---

## 7. HCI Compliance Components

### 7.1 Large Goal Button

Per HCI spec: ≥56px height, ≥20% width, no gestures required.

```typescript
// components/match/GoalButton.tsx
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

interface GoalButtonProps {
  team: 'home' | 'away';
  onPress: () => void;
  disabled?: boolean;
}

export function GoalButton({ team, onPress, disabled }: GoalButtonProps) {
  return (
    <TouchableOpacity
      style={[
        styles.button,
        team === 'home' ? styles.homeButton : styles.awayButton,
        disabled && styles.disabled,
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <Text style={styles.buttonText}>+GOAL</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 56,
    flex: 1,
    marginHorizontal: 8,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  homeButton: { backgroundColor: '#2563EB' },
  awayButton: { backgroundColor: '#DC2626' },
  disabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
```

### 7.2 Timer Display

High contrast, large typography per HCI spec.

```typescript
// components/match/Timer.tsx
import { Text, View, StyleSheet } from 'react-native';

export function Timer({ seconds, isRunning }: { seconds: number; isRunning: boolean }) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  const timeString = `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  
  return (
    <View style={styles.container}>
      <Text style={[styles.timer, !isRunning && styles.paused]}>
        {timeString}
      </Text>
      <View style={[styles.indicator, isRunning ? styles.running : styles.paused]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timer: {
    fontSize: 64,
    fontWeight: '800',
    color: '#000',
    fontVariant: ['tabular-nums'],
  },
  paused: { color: '#6B7280' },
  indicator: { width: 12, height: 12, borderRadius: 6, marginLeft: 12 },
  running: { backgroundColor: '#10B981' },
  paused: { backgroundColor: '#F59E0B' },
});
```

---

## 8. Offline Handling

### 8.1 Offline Capabilities

| Feature | Offline Support | Notes |
|---------|----------------|-------|
| **Live timer** | Cache last time | Sync on reconnect |
| **Score recording** | Queue goals with timestamp | Batch sync when online |
| **Chat** | Queue messages | Sync when online |
| **Attendance** | Not offline | Must be online |
| **Payment visibility** | Cache list | Background sync |

### 8.2 Queue Actions

```typescript
// services/offlineQueue.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

type OfflineActionType = 'goal' | 'chat' | 'timer-correction';

interface QueuedAction {
  id: string;
  type: OfflineActionType;
  payload: any;
  timestamp: number;
}

export async function queueAction(action: QueuedAction) {
  const queue = await getQueue();
  queue.push(action);
  await AsyncStorage.setItem('actionQueue', JSON.stringify(queue));
}

export async function processQueue() {
  const queue = await getQueue();
  for (const action of queue) {
    try {
      switch (action.type) {
        case 'goal':
          await api.post(`/matches/${action.payload.matchId}/events`, action.payload);
          break;
        case 'chat':
          await api.post(`/chat/messages`, action.payload);
          break;
        case 'timer-correction':
          await api.post(`/matches/${action.payload.matchId}/timer/sync`, action.payload);
          break;
      }
      // Remove from queue on success
    } catch (e) {
      // Keep in queue on failure
    }
  }
}
```

### 8.3 Connection Detection

```typescript
// hooks/useOfflineStatus.ts
import NetInfo from '@react-native-community/netinfo';

export function useOfflineStatus() {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const offline = !state.isConnected;
      setIsOffline(offline);
      
      if (!offline) {
        // Auto-sync when back online
        processQueue();
      }
    });

    return () => unsubscribe();
  }, []);

  return { isOffline };
}
```

### 8.4 Conflict Resolution

When syncing offline events, conflicts may occur:

```typescript
// On reconnect - server is authoritative
async function syncAndReconcile(matchId: string) {
  const queuedGoals = await getQueuedGoals(matchId);
  
  // Send queued events to server
  const serverState = await api.post(`/matches/${matchId}/sync`, {
    events: queuedGoals,
  });
  
  // Server returns reconciled state
  // Update local cache
  queryClient.setQueryData(['match', matchId], serverState.match);
}
```

---

## 9. Environment Configuration

```typescript
// config/index.ts
export const CONFIG = {
  API_URL: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3001',
  WS_URL: process.env.EXPO_PUBLIC_WS_URL || 'http://localhost:3001',
  ENVIRONMENT: process.env.EXPO_PUBLIC_ENVIRONMENT || 'development',
};
```

---

## 10. Dependencies

```json
{
  "dependencies": {
    "expo": "^52.0.0",
    "@react-navigation/native": "^7.0.0",
    "@react-navigation/bottom-tabs": "^7.0.0",
    "@react-navigation/native-stack": "^7.0.0",
    "@tanstack/react-query": "^5.0.0",
    "axios": "^1.7.0",
    "socket.io-client": "^4.7.0",
    "react-hook-form": "^7.52.0",
    "zod": "^3.23.0",
    "@hookform/resolvers": "^3.4.0",
    "@react-native-async-storage/async-storage": "1.23.0"
  }
}
```
