import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { LoginInput, RegisterInput } from '@pitch-in/shared';
import { createHash, randomBytes } from 'node:crypto';
import { MoreThan, QueryFailedError, Repository } from 'typeorm';
import { User } from '../users/user.entity.js';
import { hashPassword, verifyPassword } from './password.js';
import { Session } from './session.entity.js';

const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
const POSTGRES_UNIQUE_VIOLATION = '23505';

// Checked against when the email is unknown, so a wrong email takes as long as a wrong password and
// response times don't reveal which emails have accounts.
const unknownUserHash = hashPassword(randomBytes(16).toString('hex'));

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Session) private readonly sessions: Repository<Session>,
  ) {}

  async register({
    name,
    email,
    password,
    role,
  }: RegisterInput): Promise<User> {
    const user = this.users.create({
      name,
      email,
      role,
      passwordHash: await hashPassword(password),
    });
    try {
      return await this.users.save(user);
    } catch (error) {
      // Relies on the unique index rather than a lookup first, so two sign-ups racing with one email can't both succeed.
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code ===
          POSTGRES_UNIQUE_VIOLATION
      ) {
        throw new ConflictException(
          'An account with this email already exists',
        );
      }
      throw error;
    }
  }

  async login({ email, password }: LoginInput): Promise<User> {
    const user = await this.users.findOneBy({ email });
    const isValid = await verifyPassword(
      password,
      user?.passwordHash ?? (await unknownUserHash),
    );
    if (!user || !isValid) {
      throw new UnauthorizedException('Email or password is incorrect');
    }
    return user;
  }

  /** Returns the raw token for the cookie. Only its hash is stored, so a leaked database can't be used to log in. */
  async createSession(user: User): Promise<{ token: string; expiresAt: Date }> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);
    await this.sessions.insert({
      tokenHash: hashToken(token),
      user,
      expiresAt,
    });
    return { token, expiresAt };
  }

  async findUserBySessionToken(token: string): Promise<User | null> {
    const session = await this.sessions.findOne({
      where: { tokenHash: hashToken(token), expiresAt: MoreThan(new Date()) },
      relations: { user: true },
    });
    return session?.user ?? null;
  }

  async deleteSession(token: string): Promise<void> {
    await this.sessions.delete({ tokenHash: hashToken(token) });
  }
}
