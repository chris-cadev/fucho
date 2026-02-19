import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { TokenBlacklistService } from '../../../common/services';

@Injectable()
export class RefreshJwtStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private configService: ConfigService,
    private tokenBlacklistService: TokenBlacklistService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('jwt.refreshSecret') || 'your-refresh-secret',
    });
  }

  async validate(payload: { sub: string; email: string; role: string; jti?: string }) {
    const user = await this.usersRepository.findOne({ where: { id: payload.sub } });
    
    if (!user || !user.isActive) {
      throw new UnauthorizedException('User not found or inactive');
    }

    if (payload.jti) {
      const isBlacklisted = await this.tokenBlacklistService.isBlacklisted(payload.sub, payload.jti);
      if (isBlacklisted) {
        throw new UnauthorizedException('Token has been revoked');
      }
    }

    const userBlacklistTs = await this.tokenBlacklistService.getUserBlacklistTimestamp(payload.sub);
    if (userBlacklistTs) {
      throw new UnauthorizedException('Session has been invalidated');
    }

    return {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
      username: user.username,
      jti: payload.jti,
    };
  }
}
