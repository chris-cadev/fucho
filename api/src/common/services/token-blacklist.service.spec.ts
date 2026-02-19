import { Test, TestingModule } from '@nestjs/testing';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { TokenBlacklistService } from './token-blacklist.service';

describe('TokenBlacklistService', () => {
  let service: TokenBlacklistService;
  let cacheManager: any;

  const mockCacheManager = {
    get: jest.fn(),
    set: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TokenBlacklistService,
        { provide: CACHE_MANAGER, useValue: mockCacheManager },
      ],
    }).compile();

    service = module.get<TokenBlacklistService>(TokenBlacklistService);
    cacheManager = module.get(CACHE_MANAGER);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('addToBlacklist', () => {
    it('should add token to blacklist with correct key and ttl', async () => {
      await service.addToBlacklist('user-uuid', 'token-uuid', 60000);

      expect(cacheManager.set).toHaveBeenCalledWith(
        'blacklist:user-uuid:token-uuid',
        true,
        60000,
      );
    });
  });

  describe('isBlacklisted', () => {
    it('should return true if token is blacklisted', async () => {
      mockCacheManager.get.mockResolvedValue(true);

      const result = await service.isBlacklisted('user-uuid', 'token-uuid');

      expect(result).toBe(true);
      expect(cacheManager.get).toHaveBeenCalledWith('blacklist:user-uuid:token-uuid');
    });

    it('should return false if token is not blacklisted', async () => {
      mockCacheManager.get.mockResolvedValue(undefined);

      const result = await service.isBlacklisted('user-uuid', 'token-uuid');

      expect(result).toBe(false);
    });

    it('should return false if cache returns null', async () => {
      mockCacheManager.get.mockResolvedValue(null);

      const result = await service.isBlacklisted('user-uuid', 'token-uuid');

      expect(result).toBe(false);
    });
  });

  describe('blacklistAllUserTokens', () => {
    it('should add user blacklist entry with timestamp', async () => {
      await service.blacklistAllUserTokens('user-uuid');

      expect(cacheManager.set).toHaveBeenCalledWith(
        'blacklist:user:user-uuid',
        expect.any(Number),
        7 * 24 * 60 * 60 * 1000,
      );
    });
  });

  describe('getUserBlacklistTimestamp', () => {
    it('should return timestamp if user has blacklist entry', async () => {
      const timestamp = Date.now();
      mockCacheManager.get.mockResolvedValue(timestamp);

      const result = await service.getUserBlacklistTimestamp('user-uuid');

      expect(result).toBe(timestamp);
      expect(cacheManager.get).toHaveBeenCalledWith('blacklist:user:user-uuid');
    });

    it('should return null if user has no blacklist entry', async () => {
      mockCacheManager.get.mockResolvedValue(undefined);

      const result = await service.getUserBlacklistTimestamp('user-uuid');

      expect(result).toBeNull();
    });

    it('should return null if cache returns null', async () => {
      mockCacheManager.get.mockResolvedValue(null);

      const result = await service.getUserBlacklistTimestamp('user-uuid');

      expect(result).toBeNull();
    });
  });
});
