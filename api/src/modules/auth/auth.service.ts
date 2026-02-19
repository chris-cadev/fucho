import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { User, AuthProvider } from '../users/entities/user.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { TokenBlacklistService } from '../../common/services';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private jwtService: JwtService,
    private tokenBlacklistService: TokenBlacklistService,
  ) {}

  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.usersRepository.findOne({ where: { email } });
    if (user && user.password && await bcrypt.compare(password, user.password)) {
      return user;
    }
    return null;
  }

  async login(loginDto: LoginDto) {
    const user = await this.validateUser(loginDto.email, loginDto.password);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.generateTokens(user);
    await this.updateLastLogin(user.id);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async register(registerDto: RegisterDto) {
    const existingUser = await this.usersRepository.findOne({
      where: { email: registerDto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(registerDto.password, 12);
    
    const user = this.usersRepository.create({
      email: registerDto.email,
      username: registerDto.username,
      password: hashedPassword,
      firstName: registerDto.firstName,
      lastName: registerDto.lastName,
      provider: AuthProvider.LOCAL,
    });

    await this.usersRepository.save(user);

    const tokens = await this.generateTokens(user);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async refreshTokens(userId: string, tokenId?: string) {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (tokenId) {
      const isBlacklisted = await this.tokenBlacklistService.isBlacklisted(userId, tokenId);
      if (isBlacklisted) {
        throw new UnauthorizedException('Token has been revoked');
      }
    }

    const userBlacklistTs = await this.tokenBlacklistService.getUserBlacklistTimestamp(userId);
    if (userBlacklistTs) {
      throw new UnauthorizedException('Session has been invalidated');
    }

    const tokens = await this.generateTokens(user);
    return tokens;
  }

  async logout(userId: string, tokenId: string) {
    const ttlMs = 7 * 24 * 60 * 60 * 1000;
    await this.tokenBlacklistService.addToBlacklist(userId, tokenId, ttlMs);
    return { message: 'Logged out successfully' };
  }

  async logoutAll(userId: string) {
    await this.tokenBlacklistService.blacklistAllUserTokens(userId);
    return { message: 'Logged out from all devices successfully' };
  }

  async findOrCreateOAuthUser(
    provider: AuthProvider.GOOGLE | AuthProvider.INSTAGRAM,
    profile: {
      email: string;
      firstName?: string;
      lastName?: string;
      avatarUrl?: string;
      providerId: string;
    },
  ) {
    let user = await this.usersRepository.findOne({
      where: { provider, providerId: profile.providerId },
    });

    if (!user) {
      user = await this.usersRepository.findOne({
        where: { email: profile.email },
      });

      if (user) {
        user.provider = provider;
        user.providerId = profile.providerId;
        if (profile.avatarUrl) user.avatarUrl = profile.avatarUrl;
        await this.usersRepository.save(user);
      } else {
        user = this.usersRepository.create({
          email: profile.email,
          firstName: profile.firstName,
          lastName: profile.lastName,
          avatarUrl: profile.avatarUrl,
          provider,
          providerId: profile.providerId,
        });
        await this.usersRepository.save(user);
      }
    }

    await this.updateLastLogin(user.id);

    const tokens = await this.generateTokens(user);
    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  private async generateTokens(user: User) {
    const tokenId = randomUUID();
    const payload = { sub: user.id, email: user.email, role: user.role, jti: tokenId };

    return {
      accessToken: this.jwtService.sign(payload, { expiresIn: '15m' }),
      refreshToken: this.jwtService.sign(payload, { expiresIn: '7d', secret: process.env.JWT_REFRESH_SECRET }),
      tokenId,
    };
  }

  private async updateLastLogin(userId: string) {
    await this.usersRepository.update(userId, { lastLoginAt: new Date() });
  }

  private sanitizeUser(user: User) {
    const { password, ...result } = user;
    return result;
  }
}
