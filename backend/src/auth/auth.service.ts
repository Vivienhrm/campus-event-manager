import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { PublicUser, toPublicUser } from '../users/public-user.js';
import { UsersService } from '../users/users.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

const BCRYPT_ROUNDS = 10;

// What the token carries: the user id (standard "sub" claim), the role
// and the user's tokenVersion at login time (see logout)
export interface JwtPayload {
  sub: number;
  role: PublicUser['role'];
  ver: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  // US03: create an account (role MEMBER by default)
  async register(dto: RegisterDto): Promise<PublicUser> {
    // Same address whatever the case: "Marie@Univ-Pau.fr" = "marie@univ-pau.fr"
    const email = dto.email.trim().toLowerCase();

    if (await this.usersService.findByEmail(email)) {
      throw new ConflictException('Email already in use'); // 409
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = await this.usersService.create({
      email,
      passwordHash,
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
    });

    return toPublicUser(user);
  }

  // US04: check the credentials and return a JWT
  async login(dto: LoginDto): Promise<{ accessToken: string; user: PublicUser }> {
    const user = await this.usersService.findByEmail(dto.email.trim().toLowerCase());

    // Same 401 for an unknown email and a wrong password:
    // the API never reveals which emails have an account.
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload: JwtPayload = { sub: user.id, role: user.role, ver: user.tokenVersion };
    const accessToken = await this.jwtService.signAsync(payload);

    return { accessToken, user: toPublicUser(user) };
  }

  // Logout: incrementing tokenVersion revokes every token of this user (AuthGuard checks it)
  async logout(userId: number): Promise<void> {
    await this.usersService.incrementTokenVersion(userId);
  }
}
