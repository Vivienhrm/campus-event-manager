import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { UsersModule } from '../users/users.module.js';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';

@Module({
  imports: [
    // UsersService (exported by UsersModule) is used to find and create accounts
    UsersModule,
    // JwtService signs and verifies tokens with the secret from .env
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        // Lifetime of a token : 3600s = 1h
        signOptions: { expiresIn: Number(config.get('JWT_EXPIRES_IN', 3600)) },
      }),
    }),
  ],
  providers: [AuthService],
  controllers: [AuthController],
})
export class AuthModule {}
