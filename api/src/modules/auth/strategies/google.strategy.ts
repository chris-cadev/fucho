import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback } from 'passport-google-oauth20';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service';
import { AuthProvider } from '../../users/entities/user.entity';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    private configService: ConfigService,
    private authService: AuthService,
  ) {
    super({
      clientID: configService.get<string>('google.clientID') || 'placeholder',
      clientSecret: configService.get<string>('google.clientSecret') || 'placeholder',
      callbackURL: configService.get<string>('google.callbackURL') || 'http://localhost:3001/auth/google/callback',
      scope: ['email', 'profile'],
    });
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: any,
    done: VerifyCallback,
  ): Promise<any> {
    const { emails, name, photos, id } = profile;
    
    const user = await this.authService.findOrCreateOAuthUser(
      AuthProvider.GOOGLE,
      {
        email: emails[0].value,
        firstName: name?.givenName,
        lastName: name?.familyName,
        avatarUrl: photos[0]?.value,
        providerId: id,
      },
    );

    done(null, user);
  }
}
