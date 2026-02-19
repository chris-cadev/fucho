import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { User, AuthProvider, UserRole } from '../users/entities/user.entity';
import { TokenBlacklistService } from '../../common/services';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const mockBcrypt = {
  compare: jest.fn(),
  hash: jest.fn(),
};

jest.mock('bcryptjs', () => mockBcrypt);

describe('AuthService', () => {
  let service: AuthService;
  let usersRepository: Repository<User>;
  let jwtService: JwtService;
  let tokenBlacklistService: TokenBlacklistService;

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
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
  };

  const mockJwtService = {
    sign: jest.fn(),
  };

  const mockTokenBlacklistService = {
    addToBlacklist: jest.fn(),
    isBlacklisted: jest.fn(),
    blacklistAllUserTokens: jest.fn(),
    getUserBlacklistTimestamp: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: mockUsersRepository },
        { provide: JwtService, useValue: mockJwtService },
        { provide: TokenBlacklistService, useValue: mockTokenBlacklistService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    usersRepository = module.get<Repository<User>>(getRepositoryToken(User));
    jwtService = module.get<JwtService>(JwtService);
    tokenBlacklistService = module.get<TokenBlacklistService>(TokenBlacklistService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('validateUser', () => {
    it('should return user if credentials are valid', async () => {
      mockUsersRepository.findOne.mockResolvedValue(mockUser);
      mockBcrypt.compare.mockResolvedValue(true);

      const result = await service.validateUser('test@example.com', 'password123');

      expect(result).toEqual(mockUser);
      expect(mockUsersRepository.findOne).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
      });
    });

    it('should return null if user not found', async () => {
      mockUsersRepository.findOne.mockResolvedValue(null);

      const result = await service.validateUser('nonexistent@example.com', 'password123');

      expect(result).toBeNull();
    });

    it('should return null if password is invalid', async () => {
      mockUsersRepository.findOne.mockResolvedValue(mockUser);
      mockBcrypt.compare.mockResolvedValue(false);

      const result = await service.validateUser('test@example.com', 'wrongpassword');

      expect(result).toBeNull();
    });

    it('should return null if user has no password', async () => {
      const userWithoutPassword = { ...mockUser, password: null };
      mockUsersRepository.findOne.mockResolvedValue(userWithoutPassword);

      const result = await service.validateUser('test@example.com', 'password123');

      expect(result).toBeNull();
    });
  });

  describe('login', () => {
    const loginDto: LoginDto = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should return tokens and user on successful login', async () => {
      jest.spyOn(service, 'validateUser').mockResolvedValue(mockUser);
      mockJwtService.sign.mockReturnValueOnce('access-token').mockReturnValueOnce('refresh-token');
      mockUsersRepository.update.mockResolvedValue({ affected: 1 });

      const result = await service.login(loginDto);

      expect(result.user).toBeDefined();
      expect(result.accessToken).toBe('access-token');
      expect(result.refreshToken).toBe('refresh-token');
      expect(result.tokenId).toBeDefined();
    });

    it('should throw UnauthorizedException if credentials are invalid', async () => {
      jest.spyOn(service, 'validateUser').mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('register', () => {
    const registerDto: RegisterDto = {
      email: 'new@example.com',
      username: 'newuser',
      password: 'password123',
      firstName: 'New',
      lastName: 'User',
    };

    it('should register a new user and return tokens', async () => {
      mockUsersRepository.findOne.mockResolvedValue(null);
      mockBcrypt.hash.mockResolvedValue('hashed-password');
      mockUsersRepository.create.mockReturnValue(mockUser);
      mockUsersRepository.save.mockResolvedValue(mockUser);
      mockJwtService.sign.mockReturnValueOnce('access-token').mockReturnValueOnce('refresh-token');

      const result = await service.register(registerDto);

      expect(result.user).toBeDefined();
      expect(result.accessToken).toBe('access-token');
      expect(result.refreshToken).toBe('refresh-token');
    });

    it('should throw ConflictException if email already exists', async () => {
      mockUsersRepository.findOne.mockResolvedValue(mockUser);

      await expect(service.register(registerDto)).rejects.toThrow(ConflictException);
    });
  });

  describe('refreshTokens', () => {
    it('should return new tokens', async () => {
      mockUsersRepository.findOne.mockResolvedValue(mockUser);
      mockTokenBlacklistService.isBlacklisted.mockResolvedValue(false);
      mockTokenBlacklistService.getUserBlacklistTimestamp.mockResolvedValue(null);
      mockJwtService.sign.mockReturnValueOnce('new-access-token').mockReturnValueOnce('new-refresh-token');

      const result = await service.refreshTokens('user-uuid', 'token-id');

      expect(result.accessToken).toBe('new-access-token');
      expect(result.refreshToken).toBe('new-refresh-token');
    });

    it('should throw UnauthorizedException if user not found', async () => {
      mockUsersRepository.findOne.mockResolvedValue(null);

      await expect(service.refreshTokens('nonexistent-uuid')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if token is blacklisted', async () => {
      mockUsersRepository.findOne.mockResolvedValue(mockUser);
      mockTokenBlacklistService.isBlacklisted.mockResolvedValue(true);

      await expect(service.refreshTokens('user-uuid', 'token-id')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if user session is invalidated', async () => {
      mockUsersRepository.findOne.mockResolvedValue(mockUser);
      mockTokenBlacklistService.isBlacklisted.mockResolvedValue(false);
      mockTokenBlacklistService.getUserBlacklistTimestamp.mockResolvedValue(Date.now());

      await expect(service.refreshTokens('user-uuid', 'token-id')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('should add token to blacklist', async () => {
      mockTokenBlacklistService.addToBlacklist.mockResolvedValue(undefined);

      const result = await service.logout('user-uuid', 'token-id');

      expect(mockTokenBlacklistService.addToBlacklist).toHaveBeenCalledWith(
        'user-uuid',
        'token-id',
        7 * 24 * 60 * 60 * 1000,
      );
      expect(result.message).toBe('Logged out successfully');
    });
  });

  describe('logoutAll', () => {
    it('should blacklist all user tokens', async () => {
      mockTokenBlacklistService.blacklistAllUserTokens.mockResolvedValue(undefined);

      const result = await service.logoutAll('user-uuid');

      expect(mockTokenBlacklistService.blacklistAllUserTokens).toHaveBeenCalledWith('user-uuid');
      expect(result.message).toBe('Logged out from all devices successfully');
    });
  });

  describe('findOrCreateOAuthUser', () => {
    const profile = {
      email: 'oauth@example.com',
      firstName: 'OAuth',
      lastName: 'User',
      avatarUrl: 'https://example.com/avatar.jpg',
      providerId: 'provider-123',
    };

    it('should return existing user with same provider', async () => {
      mockUsersRepository.findOne.mockResolvedValueOnce(mockUser);
      mockUsersRepository.update.mockResolvedValue({ affected: 1 });
      mockJwtService.sign.mockReturnValueOnce('access-token').mockReturnValueOnce('refresh-token');

      const result = await service.findOrCreateOAuthUser(AuthProvider.GOOGLE, profile);

      expect(result.user).toBeDefined();
      expect(result.accessToken).toBe('access-token');
    });

    it('should link existing user with new provider', async () => {
      const existingUser = { ...mockUser, provider: AuthProvider.LOCAL, providerId: null };
      mockUsersRepository.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(existingUser);
      mockUsersRepository.save.mockResolvedValue(existingUser);
      mockJwtService.sign.mockReturnValueOnce('access-token').mockReturnValueOnce('refresh-token');

      const result = await service.findOrCreateOAuthUser(AuthProvider.GOOGLE, profile);

      expect(result.user).toBeDefined();
    });

    it('should create new user if not found', async () => {
      mockUsersRepository.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce(null);
      mockUsersRepository.create.mockReturnValue(mockUser);
      mockUsersRepository.save.mockResolvedValue(mockUser);
      mockUsersRepository.update.mockResolvedValue({ affected: 1 });
      mockJwtService.sign.mockReturnValueOnce('access-token').mockReturnValueOnce('refresh-token');

      const result = await service.findOrCreateOAuthUser(AuthProvider.GOOGLE, profile);

      expect(result.user).toBeDefined();
    });
  });
});
