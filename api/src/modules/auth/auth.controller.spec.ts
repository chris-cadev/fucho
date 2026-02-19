import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;
  let configService: ConfigService;

  const mockAuthService = {
    register: jest.fn(),
    login: jest.fn(),
    refreshTokens: jest.fn(),
    logout: jest.fn(),
    logoutAll: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn().mockReturnValue('http://localhost:3000'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should register a new user', async () => {
      const registerDto: RegisterDto = {
        email: 'test@example.com',
        username: 'testuser',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User',
      };

      const expectedResult = {
        user: { id: 'uuid', email: registerDto.email, username: registerDto.username },
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        tokenId: 'token-id',
      };

      mockAuthService.register.mockResolvedValue(expectedResult);

      const result = await controller.register(registerDto);

      expect(authService.register).toHaveBeenCalledWith(registerDto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('login', () => {
    it('should login a user and return tokens', async () => {
      const loginDto: LoginDto = {
        email: 'test@example.com',
        password: 'password123',
      };

      const expectedResult = {
        user: { id: 'uuid', email: loginDto.email },
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        tokenId: 'token-id',
      };

      mockAuthService.login.mockResolvedValue(expectedResult);

      const result = await controller.login(loginDto);

      expect(authService.login).toHaveBeenCalledWith(loginDto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('refresh', () => {
    it('should refresh tokens', async () => {
      const userId = 'user-uuid';
      const tokenId = 'token-uuid';

      const expectedResult = {
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
        tokenId: 'new-token-id',
      };

      mockAuthService.refreshTokens.mockResolvedValue(expectedResult);

      const result = await controller.refresh(userId, tokenId);

      expect(authService.refreshTokens).toHaveBeenCalledWith(userId, tokenId);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('logout', () => {
    it('should logout user', async () => {
      const userId = 'user-uuid';
      const tokenId = 'token-uuid';

      const expectedResult = { message: 'Logged out successfully' };

      mockAuthService.logout.mockResolvedValue(expectedResult);

      const result = await controller.logout(userId, tokenId);

      expect(authService.logout).toHaveBeenCalledWith(userId, tokenId);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('logoutAll', () => {
    it('should logout user from all devices', async () => {
      const userId = 'user-uuid';

      const expectedResult = { message: 'Logged out from all devices successfully' };

      mockAuthService.logoutAll.mockResolvedValue(expectedResult);

      const result = await controller.logoutAll(userId);

      expect(authService.logoutAll).toHaveBeenCalledWith(userId);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('googleAuth', () => {
    it('should initiate google auth', async () => {
      await controller.googleAuth();
    });
  });

  describe('googleAuthRedirect', () => {
    it('should redirect with tokens on successful google auth', async () => {
      const mockReq = {
        user: {
          accessToken: 'google-access-token',
          refreshToken: 'google-refresh-token',
          user: { id: 'user-id' },
        },
      };

      const result = await controller.googleAuthRedirect(mockReq as any);

      expect(result.url).toContain('accessToken=google-access-token');
      expect(result.url).toContain('refreshToken=google-refresh-token');
    });
  });

  describe('instagramAuth', () => {
    it('should initiate instagram auth', async () => {
      await controller.instagramAuth();
    });
  });

  describe('instagramAuthRedirect', () => {
    it('should redirect with tokens on successful instagram auth', async () => {
      const mockReq = {
        user: {
          accessToken: 'instagram-access-token',
          refreshToken: 'instagram-refresh-token',
        },
      };

      const result = await controller.instagramAuthRedirect(mockReq as any);

      expect(result.url).toContain('accessToken=instagram-access-token');
      expect(result.url).toContain('refreshToken=instagram-refresh-token');
    });
  });
});
