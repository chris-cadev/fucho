import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';

@Injectable()
export class TokenBlacklistService {
  private readonly prefix = 'blacklist:';

  constructor(@Inject(CACHE_MANAGER) private cacheManager: any) {}

  async addToBlacklist(userId: string, tokenId: string, ttlMs: number): Promise<void> {
    const key = `${this.prefix}${userId}:${tokenId}`;
    await this.cacheManager.set(key, true, ttlMs);
  }

  async isBlacklisted(userId: string, tokenId: string): Promise<boolean> {
    const key = `${this.prefix}${userId}:${tokenId}`;
    const value = await this.cacheManager.get(key);
    return value === true;
  }

  async blacklistAllUserTokens(userId: string): Promise<void> {
    const key = `${this.prefix}user:${userId}`;
    await this.cacheManager.set(key, Date.now(), 7 * 24 * 60 * 60 * 1000);
  }

  async getUserBlacklistTimestamp(userId: string): Promise<number | null> {
    const key = `${this.prefix}user:${userId}`;
    const value: number | undefined = await this.cacheManager.get(key);
    return value ?? null;
  }
}
