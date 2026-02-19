import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy as OAuth2Strategy } from 'passport-oauth2';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { AuthService } from '../auth.service';
import { AuthProvider } from '../../users/entities/user.entity';

@Injectable()
export class InstagramStrategy extends PassportStrategy(OAuth2Strategy, 'instagram') {
  constructor(
    private configService: ConfigService,
    private authService: AuthService,
  ) {
    super({
      authorizationURL: 'https://api.instagram.com/oauth/authorize',
      tokenURL: 'https://api.instagram.com/oauth/access_token',
      clientID: configService.get<string>('instagram.clientID') || 'placeholder',
      clientSecret: configService.get<string>('instagram.clientSecret') || 'placeholder',
      callbackURL: configService.get<string>('instagram.callbackURL') || 'http://localhost:3001/auth/instagram/callback',
    });
  }

  async validate(accessToken: string, done: any) {
    try {
      const userInfoResponse = await axios.get('https://graph.instagram.com/me', {
        params: {
          fields: 'id,username,account_type,media_count',
          access_token: accessToken,
        },
      });

      const { id, username } = userInfoResponse.data;

      const user = await this.authService.findOrCreateOAuthUser(
        AuthProvider.INSTAGRAM,
        {
          email: `${username}@instagram.user`,
          firstName: username,
          avatarUrl: `https://graph.instagram.com/${id}/picture`,
          providerId: id,
        },
      );

      done(null, user);
    } catch (error) {
      done(error, null);
    }
  }
}
