import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { scrypt as scryptCallback, randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';

const scrypt = promisify(scryptCallback);

@Injectable()
export class AuthService {
  constructor(private readonly usersService: UsersService) {}

  async register(input: RegisterDto) {
    const passwordHash = await hashPassword(input.password);

    try {
      const user = await this.usersService.createPendingUser({
        email: input.email,
        nickname: input.nickname,
        passwordHash,
      });

      return {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        status: 'pending_verification',
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('email or nickname already exists');
      }

      throw error;
    }
  }
}

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = (await scrypt(password, salt, 64)) as Buffer;

  return `${salt}:${derivedKey.toString('hex')}`;
}
