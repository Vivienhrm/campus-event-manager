import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

// Body of POST /api/auth/login (contract: docs/api/auth.md).
// No length rule on the password here: a wrong password must give a 401, not a 400.
export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}
