# Web Architecture Document

## 1. Technology Stack

| Component | Technology | Version |
|-----------|------------|---------|
| Framework | Next.js 15 | App Router |
| Language | TypeScript | 5.x |
| UI Library | React | 19.x |
| Styling | Tailwind CSS | 3.x |
| State (Server) | TanStack React Query | 5.x |
| Forms | React Hook Form | 7.x |
| Validation | Zod | 3.x |
| WebSocket | socket.io-client | 4.x |
| Auth | NextAuth.js | 5.x |
| Charts | Recharts | 2.x |

---

## 2. Project Structure

```
web/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   │   └── page.tsx
│   │   │   └── register/
│   │   │       └── page.tsx
│   │   │
│   │   ├── (main)/
│   │   │   ├── layout.tsx         # Main layout with nav
│   │   │   ├── page.tsx          # Dashboard / Upcoming
│   │   │   ├── matches/
│   │   │   │   ├── page.tsx      # Matches list
│   │   │   │   └── [id]/
│   │   │   │       ├── page.tsx  # Match detail
│   │   │   │       └── live/     # Live match
│   │   │   │           └── page.tsx
│   │   │   ├── history/
│   │   │   │   └── page.tsx
│   │   │   ├── chat/
│   │   │   │   └── [matchId]/
│   │   │   │       └── page.tsx
│   │   │   ├── stats/
│   │   │   │   └── page.tsx
│   │   │   └── profile/
│   │   │       └── page.tsx
│   │   │
│   │   ├── api/
│   │   │   └── auth/
│   │   │       └── [...nextauth]/
│   │   │           └── route.ts
│   │   │
│   │   ├── layout.tsx             # Root layout
│   │   └── globals.css
│   │
│   ├── components/
│   │   ├── ui/                    # Base UI components
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Badge.tsx
│   │   │   └── Modal.tsx
│   │   │
│   │   ├── layout/
│   │   │   ├── Header.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   └── BottomNav.tsx     # Mobile nav
│   │   │
│   │   ├── match/
│   │   │   ├── ScoreBoard.tsx
│   │   │   ├── Timer.tsx
│   │   │   ├── GoalButton.tsx
│   │   │   ├── TeamRoster.tsx
│   │   │   ├── MatchCard.tsx
│   │   │   └── MatchList.tsx
│   │   │
│   │   ├── payment/
│   │   │   ├── PaymentStatus.tsx
│   │   │   ├── PaymentList.tsx
│   │   │   ├── PaymentCard.tsx       # Field rent period card
│   │   │   └── PaymentConfirm.tsx   # Main payer confirmation
│   │   │
│   │   ├── weather/
│   │   │   ├── WeatherDisplay.tsx
│   │   │   └── WeatherCard.tsx
│   │   │
│   │   ├── voting/
│   │   │   ├── VoteButtons.tsx
│   │   │   ├── VoteStatus.tsx
│   │   │   └── AttendanceList.tsx
│   │   │
│   │   ├── scheduler/
│   │   │   ├── ScheduleList.tsx
│   │   │   ├── ScheduleForm.tsx
│   │   │   └── CalendarExport.tsx
│   │   │
│   │   ├── chat/
│   │   │   ├── ChatWindow.tsx
│   │   │   ├── MessageList.tsx
│   │   │   └── MessageInput.tsx
│   │   │
│   │   └── stats/
│   │       ├── RankingsTable.tsx
│   │       └── Leaderboard.tsx
│   │
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useMatches.ts
│   │   ├── useSocket.ts
│   │   └── useLiveMatch.ts
│   │
│   ├── lib/
│   │   ├── api.ts                 # Axios instance
│   │   ├── socket.ts             # Socket client
│   │   ├── auth.ts               # NextAuth config
│   │   └── utils.ts
│   │
│   ├── types/
│   │   ├── api.ts
│   │   └── models.ts
│   │
│   └── constants/
│       ├── config.ts
│       └── theme.ts
│
├── public/
├── next.config.js
├── tailwind.config.ts
├── postcss.config.js
├── package.json
└── tsconfig.json
```

---

## 3. Routing Structure

### 3.1 Route Groups

```
/                           → Redirect to /matches
/login                      → (auth) Login page
/register                   → (auth) Register page

/matches                    → (main) All matches
/matches/[id]               → Match detail (with weather + voting)
/matches/[id]/live         → Live match view
/matches/create             → Create match (organizer)

/scheduler                  → Recurring schedules
/scheduler/create           → Create schedule (admin/organizer)

/history                    → Past matches
/events                     → Event videos (future)
/events/[id]                → Event detail with videos

/stats                      → Rankings & stats
/stats/season/[id]          → Season stats

/chat/[matchId]             → Match chat
/profile                    → User profile
/admin                      → Admin panel (organizer/admin)
```

### 3.2 Middleware Protection

```typescript
// middleware.ts
import { withAuth } from 'next-auth/middleware';

export default withAuth({
  pages: {
    signIn: '/login',
  },
});

export const config = {
  matcher: [
    '/matches/:path*',
    '/history/:path*',
    '/stats/:path*',
    '/profile/:path*',
    '/chat/:path*',
  ],
};
```

---

## 4. Authentication (NextAuth.js)

### 4.1 Configuration

```typescript
// lib/auth.ts
import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { api } from './api';

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const res = await api.post('/auth/login', credentials);
        if (res.ok) return res.data;
        return null;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.accessToken = user.accessToken;
      return token;
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken as string;
      return session;
    },
  },
  pages: {
    signIn: '/login',
  },
});
```

### 4.2 API Client with Auth

```typescript
// lib/api.ts
import axios from 'axios';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
});

api.interceptors.request.use((config) => {
  const token = cookies().get('next-auth.session-token')?.value;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

---

## 5. Server State (React Query)

### 5.1 Query Provider Setup

```typescript
// app/providers.tsx
'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider } from 'next-auth/react';
import { useState } from 'react';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </SessionProvider>
  );
}
```

### 5.2 Match Queries

```typescript
// hooks/useMatches.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function useMatches(status?: 'upcoming' | 'live' | 'completed') {
  return useQuery({
    queryKey: ['matches', status],
    queryFn: () => api.get(`/matches${status ? `?status=${status}` : ''}`),
  });
}

export function useMatch(id: string) {
  return useQuery({
    queryKey: ['match', id],
    queryFn: () => api.get(`/matches/${id}`),
    enabled: !!id,
  });
}

export function useCreateMatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateMatchDto) => api.post('/matches', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matches'] });
    },
  });
}
```

---

## 6. Live Match Page

### 6.1 Page Component

```typescript
// app/(main)/matches/[id]/live/page.tsx
'use client';

import { useParams } from 'next/navigation';
import { ScoreBoard } from '@/components/match/ScoreBoard';
import { Timer } from '@/components/match/Timer';
import { GoalButton } from '@/components/match/GoalButton';
import { TeamRoster } from '@/components/match/TeamRoster';
import { ChatWidget } from '@/components/chat/ChatWidget';
import { useLiveMatch } from '@/hooks/useLiveMatch';

export default function LiveMatchPage() {
  const { id } = useParams();
  const { match, isConnected } = useLiveMatch(id as string);

  if (!match) return <div>Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header with timer */}
      <header className="bg-white shadow-sm p-4">
        <div className="flex justify-between items-center max-w-4xl mx-auto">
          <Timer seconds={match.currentTimer} isRunning={match.status === 'live'} />
          <div className="text-sm text-gray-500">
            {isConnected ? '🟢 Live' : '🔴 Reconnecting...'}
          </div>
        </div>
      </header>

      {/* Score Board - Largest element per HCI */}
      <main className="max-w-4xl mx-auto p-4">
        <ScoreBoard
          homeScore={match.homeScore}
          awayScore={match.awayScore}
        />

        {/* Goal Buttons - 56px height, 20% width each */}
        <div className="flex gap-4 mt-6">
          <GoalButton
            team="home"
            onPress={() => recordGoal('home')}
            className="flex-1"
          />
          <GoalButton
            team="away"
            onPress={() => recordGoal('away')}
            className="flex-1"
          />
        </div>

        {/* Team Rosters */}
        <div className="grid grid-cols-2 gap-4 mt-6">
          <TeamRoster team={match.homeTeam} />
          <TeamRoster team={match.awayTeam} />
        </div>
      </main>

      {/* Chat Widget */}
      <ChatWidget matchId={id as string} />
    </div>
  );
}
```

### 6.2 WebSocket Hook

```typescript
// hooks/useLiveMatch.ts
'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { socket } from '@/lib/socket';

export function useLiveMatch(matchId: string) {
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);

  // Fetch initial match data
  const { data: match, isLoading } = useQuery({
    queryKey: ['match', matchId],
    queryFn: () => fetch(`/api/matches/${matchId}`).then((r) => r.json()),
  });

  // Subscribe to real-time updates
  useEffect(() => {
    if (!matchId) return;

    socket.emit('match:join', { matchId });

    socket.on('match:score', (score) => {
      queryClient.setQueryData(['match', matchId], (old: any) => ({
        ...old,
        ...score,
      }));
    });

    socket.on('match:timer', (timer) => {
      queryClient.setQueryData(['match', matchId], (old: any) => ({
        ...old,
        currentTimer: timer.seconds,
        status: timer.isRunning ? 'live' : 'paused',
      }));
    });

    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));

    return () => {
      socket.emit('match:leave', { matchId });
    };
  }, [matchId, queryClient]);

  return { match, isLoading, isConnected };
}
```

---

## 7. Organizer Admin Panel

### 7.1 Match Management

```typescript
// app/(main)/admin/page.tsx
'use client';

import { useMatches } from '@/hooks/useMatches';
import { CreateMatchForm } from '@/components/admin/CreateMatchForm';
import { PaymentOverview } from '@/components/payment/PaymentOverview';

export default function AdminPage() {
  const { data: matches } = useMatches('upcoming');

  return (
    <div className="max-w-6xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Organizer Dashboard</h1>

      {/* Quick Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard title="Upcoming" value={matches?.length || 0} />
        <StatCard title="This Week" value={3} />
        <StatCard title="Pending Payments" value={5} />
        <StatCard title="Total Players" value={42} />
      </div>

      {/* Create Match */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-4">Create New Match</h2>
        <CreateMatchForm />
      </section>

      {/* Payment Management */}
      <section>
        <h2 className="text-lg font-semibold mb-4">Payment Status</h2>
        <PaymentOverview />
      </section>
    </div>
  );
}
```

---

## 8. Styling (Tailwind)

### 8.1 HCI-Compliant Components

```typescript
// Goal Button - Per HCI spec
// components/match/GoalButton.tsx
export function GoalButton({ team, onClick }: GoalButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'h-14 rounded-lg font-bold text-white text-lg',
        'transition-transform active:scale-95',
        'focus:outline-none focus:ring-2 focus:ring-offset-2',
        team === 'home' ? 'bg-blue-600' : 'bg-red-600',
        // Min height 56px per HCI
        // Min width 20% of container
      )}
    >
      +GOAL
    </button>
  );
}

// Timer - High contrast per HCI
// components/match/Timer.tsx
export function Timer({ seconds, isRunning }: TimerProps) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  
  return (
    <div className="flex items-center gap-2">
      <span className={cn(
        'text-7xl font-extrabold tracking-tight',
        isRunning ? 'text-black' : 'text-gray-500'
      )}>
        {mins.toString().padStart(2, '0')}:{secs.toString().padStart(2, '0')}
      </span>
      <span className={cn(
        'w-3 h-3 rounded-full',
        isRunning ? 'bg-green-500' : 'bg-yellow-500'
      )} />
    </div>
  );
}
```

### 8.2 Theme Configuration

```typescript
// tailwind.config.ts
export default {
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        },
        match: {
          home: '#2563eb',
          away: '#dc2626',
        },
      },
      minHeight: {
        'button': '56px', // HCI minimum for live mode
      },
    },
  },
};
```

---

## 9. Responsive Design

### 9.1 Mobile vs Desktop Layout

```typescript
// components/layout/Header.tsx
export function Header() {
  return (
    <header className="border-b bg-white">
      <div className="flex items-center justify-between px-4 h-14">
        {/* Desktop: Full nav */}
        <nav className="hidden md:flex gap-6">
          <Link href="/matches">Matches</Link>
          <Link href="/history">History</Link>
          <Link href="/stats">Stats</Link>
        </nav>
        
        {/* Mobile: Hamburger */}
        <button className="md:hidden p-2">
          <MenuIcon />
        </button>
        
        <Link href="/profile" className="p-2">
          <UserIcon />
        </Link>
      </div>
    </header>
  );
}
```

---

## 10. Dependencies

```json
{
  "dependencies": {
    "next": "15.1.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "next-auth": "^5.0.0-beta.0",
    "@tanstack/react-query": "^5.60.0",
    "axios": "^1.7.0",
    "socket.io-client": "^4.7.0",
    "react-hook-form": "^7.52.0",
    "@hookform/resolvers": "^3.4.0",
    "zod": "^3.23.0",
    "recharts": "^2.12.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.3.0"
  },
  "devDependencies": {
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "typescript": "^5.6.0"
  }
}
```

---

## 11. Environment Variables

```env
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_WS_URL=http://localhost:3001
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key
```

---

## 12. Build & Deployment

```bash
# Development
npm run dev

# Production build
npm run build
npm start

# Deploy to Vercel
vercel deploy
```

---

## 13. Offline Support

### 13.1 Offline Capabilities

Web app has limited offline support compared to mobile, but basic caching is available:

| Feature | Offline Support | Notes |
|---------|----------------|-------|
| **Viewing matches** | React Query cache | View cached data |
| **Live match** | Limited | Use mobile app for scoring |
| **Chat** | Queue messages | Send when online |

### 13.2 Service Worker (Future)

For PWA capabilities:

```typescript
// sw.ts (Service Worker)
self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('/api/')) {
    // Cache API responses
    event.respondWith(
      caches.open('api-cache').then((cache) => {
        return fetch(event.request)
          .then((response) => {
            cache.put(event.request, response.clone());
            return response;
          })
          .catch(() => cache.match(event.request));
      })
    );
  }
});
```

### 13.3 Connection Status

```typescript
// hooks/useOnlineStatus.ts
'use client';

import { useEffect, useState } from 'react';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return { isOnline };
}
```
