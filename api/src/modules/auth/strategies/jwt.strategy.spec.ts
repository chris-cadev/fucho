import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UnauthorizedException } from '@nestjs/common';
import { JwtStrategy } from './jwt.strategy';
import { User, UserRole, AuthProvider } from '../../users/entities/user.entity';
import { TokenBlacklistService } from '../../../common/services';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;
  let usersRepository: Repository<User>;
  let tokenBlacklistService: TokenBlacklistService;
  let configService: ConfigService;

  const mockUser: User = {
    id: 'user-uuid',
    email: 'test@example.com',
    username: 'testuser',
    password: 'hashed-password',
    firstName: 'Test',
    lastName: 'User',
    avatarUrl: '' as any,
    role: UserRole.PLAYER,
    provider: AuthProvider.LOCAL,
    providerId: '' as any,
    isActive: true,
    lastLoginAt: undefined as any,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockUsersRepository = {
    findOne: jest.fn(),
  };

  const mockTokenBlacklistService = {
    isBlacklisted: jest.fn(),
    getUserBlacklistTimestamp: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn().mockReturnValue('test-secret'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        { provide: getRepositoryToken(User), useValue: mockUsersRepository },
        { provide: TokenBlacklistService, useValue: mockTokenBlacklistService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    strategy = module.get<JwtStrategy>(JwtStrategy);
    usersRepository = module.get<Repository<User>>(getRepositoryToken(User));
    tokenBlacklistService = module.get<TokenBlacklistService>(TokenBlacklistService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('validate', () => {
    const payload = {
      sub: 'user-uuid',
      email: 'test@example.com',
      role: 'player',
      jti: 'token-uuid',
    };

    it('should return user object on valid payload', async () => {
      mockUsersRepository.findOne.mockResolvedValue(mockUser);
      mockTokenBlacklistService.isBlacklisted.mockResolvedValue(false);
      mockTokenBlacklistService.getUserBlacklistTimestamp.mockResolvedValue(null);

      const result = await strategy.validate(payload);

      expect(result).toEqual({
        id: payload.sub,
        email: payload.email,
        role: payload.role,
        username: mockUser.username,
        jti: payload.jti,
      });
    });

    it('should throw UnauthorizedException if user not found', async () => {
      mockUsersRepository.findOne.mockResolvedValue(null);

      await expect(strategy.validate(payload)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if user is inactive', async () => {
      mockUsersRepository.findOne.mockResolvedValue({ ...mockUser, isActive: false });

      await expect(strategy.validate(payload)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if token is blacklisted', async () => {
      mockUsersRepository.findOne.mockResolvedValue(mockUser);
      mockTokenBlacklistService.isBlacklisted.mockResolvedValue(true);

      await expect(strategy.validate(payload)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if user session is invalidated', async () => {
      mockUsersRepository.findOne.mockResolvedValue(mockUser);
      mockTokenBlacklistService.isBlacklisted.mockResolvedValue(false);
      mockTokenBlacklistService.getUserBlacklistTimestamp.mockResolvedValue(Date.now());

      await expect(strategy.validate(payload)).rejects.toThrow(UnauthorizedException);
    });

    it('should work without jti in payload', async () => {
      const payloadWithoutJti = {
        sub: 'user-uuid',
        email: 'test@example.com',
        role: 'player',
      };

      mockUsersRepository.findOne.mockResolvedValue(mockUser);
      mockTokenBlacklistService.getUserBlacklistTimestamp.mockResolvedValue(null);

      const result = await strategy.validate(payloadWithoutJti);

      expect(result).toEqual({
        id: payloadWithoutJti.sub,
        email: payloadWithoutJti.email,
        role: payloadWithoutJti.role,
        username: mockUser.username,
        jti: undefined,
      });
    });
  });
});
