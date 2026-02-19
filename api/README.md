# Fucho API

> NestJS application for the Fucho platform. See [docs/v0.0/API.md](../docs/v0.0/API.md) for endpoint specifications.

## Quick Start

```bash
cd api

# Install dependencies
bun install

# Copy environment file
cp .env.example .env

# Start development server
bun run start:dev
```

API runs at `http://localhost:3001/api/v1`

## Prerequisites

| Requirement | Version |
|-------------|---------|
| Bun | >= 1.0 |
| Node.js | >= 20 (for tooling) |
| PostgreSQL | >= 14 |
| Redis | >= 6 |

## Project Structure

```
api/
├── src/
│   ├── main.ts              # Entry point
│   ├── app.module.ts        # Root module
│   ├── config/              # Configuration
│   │   ├── configuration.ts # Env variables
│   │   └── typeorm.config.ts
│   ├── common/              # Shared utilities
│   │   ├── decorators/
│   │   ├── filters/
│   │   ├── guards/
│   │   ├── interceptors/
│   │   └── services/
│   └── modules/             # Feature modules
│       ├── auth/
│       ├── users/
│       └── health/
├── test/
├── package.json
├── tsconfig.json
└── nest-cli.json
```

## Module Structure

Each module follows NestJS conventions:

```
modules/{feature}/
├── {feature}.module.ts
├── {feature}.controller.ts
├── {feature}.service.ts
├── {feature}.controller.spec.ts
├── {feature}.service.spec.ts
├── dto/
│   ├── create-{feature}.dto.ts
│   └── update-{feature}.dto.ts
├── entities/
│   └── {feature}.entity.ts
└── strategies/          # For auth modules
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 3001 | Server port |
| `NODE_ENV` | development | Environment |
| `DATABASE_HOST` | localhost | PostgreSQL host |
| `DATABASE_PORT` | 5432 | PostgreSQL port |
| `DATABASE_USER` | fucho | Database user |
| `DATABASE_PASSWORD` | fucho | Database password |
| `DATABASE_NAME` | fucho | Database name |
| `REDIS_HOST` | localhost | Redis host |
| `REDIS_PORT` | 6379 | Redis port |
| `JWT_SECRET` | - | JWT signing secret |
| `JWT_EXPIRES_IN` | 15m | Access token expiry |
| `JWT_REFRESH_SECRET` | - | Refresh token secret |
| `JWT_REFRESH_EXPIRES_IN` | 7d | Refresh token expiry |
| `GOOGLE_CLIENT_ID` | - | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | - | Google OAuth secret |
| `INSTAGRAM_CLIENT_ID` | - | Instagram OAuth client ID |
| `INSTAGRAM_CLIENT_SECRET` | - | Instagram OAuth secret |

## Scripts

| Command | Description |
|---------|-------------|
| `bun run start` | Start server |
| `bun run start:dev` | Start with watch mode |
| `bun run start:debug` | Start with debugger |
| `bun run start:prod` | Start production server |
| `bun run build` | Build to `dist/` |
| `bun run lint` | Run ESLint |
| `bun run format` | Format with Prettier |
| `bun run test` | Run tests |
| `bun run test:watch` | Run tests in watch mode |
| `bun run test:cov` | Run tests with coverage |
| `bun run migration:generate` | Generate TypeORM migration |
| `bun run migration:run` | Run migrations |

## Key Technologies

| Package | Purpose |
|---------|---------|
| `@nestjs/core` | Framework core |
| `@nestjs/typeorm` | PostgreSQL ORM integration |
| `@nestjs/jwt` | JWT authentication |
| `@nestjs/passport` | Auth strategies |
| `@nestjs/websockets` | WebSocket support |
| `@nestjs/throttler` | Rate limiting |
| `@nestjs/cache-manager` | Caching with Redis |
| `class-validator` | DTO validation |
| `class-transformer` | DTO transformation |
| `bcryptjs` | Password hashing |

## Architecture Patterns

### Dependency Injection

```typescript
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}
}
```

### Guards

```typescript
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {}
```

### Interceptors

Global interceptors for logging, transformation, and error handling are in `src/common/interceptors/`.

### Validation

DTOs use `class-validator` decorators:

```typescript
export class CreateUserDto {
  @IsString()
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;
}
```

Global validation pipe configured in `main.ts`:
- `whitelist: true` - Strip non-whitelisted properties
- `forbidNonWhitelisted: true` - Throw error on extra properties
- `transform: true` - Auto-transform payloads

## Database

### TypeORM Configuration

Configured in `src/config/typeorm.config.ts` with:
- Entity auto-loading
- Migration support
- Synchronization disabled in production

### Migrations

```bash
# Generate migration after entity changes
bun run migration:generate src/database/migrations/MigrationName

# Run pending migrations
bun run migration:run
```

## Authentication

### JWT Strategy

- Access tokens: 15 minutes
- Refresh tokens: 7 days
- Strategies: Local, JWT, Google, Instagram

### Protected Routes

Use `@UseGuards(JwtAuthGuard)` decorator:

```typescript
@Get('profile')
@UseGuards(JwtAuthGuard)
getProfile(@Request() req) {
  return req.user;
}
```

## WebSocket

Socket.io integrated via `@nestjs/websockets`. See [docs/v0.0/API.md](../docs/v0.0/API.md) for event specifications.

## Error Handling

Exception filters in `src/common/filters/` handle:
- HTTP exceptions
- Validation errors
- Database errors

Standard error response:

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request"
}
```

## Testing

### Unit Tests

```typescript
describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [UsersService],
    }).compile();

    service = module.get(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
```

### E2E Tests

Located in `test/` directory using `supertest`.

## CORS

Configured for development origins:
- `http://localhost:3000` (Web)
- `http://localhost:8081` (Mobile)

Production origins via `CORS_ORIGIN` environment variable.

## API Versioning

Global prefix: `/api/v1`

Future versions will use:
- URI versioning: `/api/v2/`
- Or header-based: `Accept: application/vnd.fucho.v2+json`

## Related Documentation

- [API.md](../docs/v0.0/API.md) - Endpoint specifications
- [ARCHITECTURE.md](../docs/v0.0/ARCHITECTURE.md) - System overview
- [DATABASE.md](../docs/v0.0/DATABASE.md) - Data model

## Development Workflow

1. Create feature branch from `main`
2. Implement feature with tests
3. Run `bun run lint` and `bun run test`
4. Submit pull request

## Troubleshooting

### Port already in use

```bash
lsof -i :3001
kill -9 <PID>
```

### Database connection failed

1. Verify PostgreSQL is running
2. Check credentials in `.env`
3. Ensure database exists: `createdb fucho`

### Redis connection failed

1. Verify Redis is running: `redis-cli ping`
2. Check host/port in `.env`
