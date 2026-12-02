import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

// Body of POST /api/auth/register (contract: docs/api/auth.md).
// An invalid body is rejected with a 400 by the global ValidationPipe.
export class RegisterDto {
  @IsEmail()
  @MaxLength(255)
  email: string;

  // bcrypt only uses the first 72 bytes of a password
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  firstName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  lastName: string;
}
