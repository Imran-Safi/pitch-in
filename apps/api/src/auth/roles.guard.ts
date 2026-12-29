import {
  ForbiddenException,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@pitch-in/shared';
import type { Request } from 'express';
import type { User } from '../users/user.entity.js';

/** Limits a route to these roles. Use together with `AuthGuard`, listed first. */
export const Roles = Reflector.createDecorator<Role[]>();

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.get(Roles, context.getHandler());
    if (!roles) {
      return true;
    }
    const { user } = context
      .switchToHttp()
      .getRequest<Request & { user?: User }>();
    if (!user || !roles.includes(user.role)) {
      throw new ForbiddenException(
        `Only ${roles.join(' or ')} accounts can do this`,
      );
    }
    return true;
  }
}
