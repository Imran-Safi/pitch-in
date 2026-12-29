import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { EventSignups, Shift as ShiftDto } from '@pitch-in/shared';
import { AuthGuard, CurrentUser } from '../auth/auth.guard.js';
import { Roles, RolesGuard } from '../auth/roles.guard.js';
import { uuidParam } from '../common/uuid-param.js';
import type { User } from '../users/user.entity.js';
import { SignupsService } from './signups.service.js';

const slotIdPipe = uuidParam('Slot not found');
const eventIdPipe = uuidParam('Event not found');

@Controller()
@UseGuards(AuthGuard, RolesGuard)
export class SignupsController {
  constructor(private readonly signups: SignupsService) {}

  @Post('slots/:slotId/signup')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(['volunteer'])
  signUp(
    @CurrentUser() volunteer: User,
    @Param('slotId', slotIdPipe) slotId: string,
  ): Promise<void> {
    return this.signups.signUp(volunteer, slotId);
  }

  @Delete('slots/:slotId/signup')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(['volunteer'])
  cancel(
    @CurrentUser() volunteer: User,
    @Param('slotId', slotIdPipe) slotId: string,
  ): Promise<void> {
    return this.signups.cancel(volunteer, slotId);
  }

  @Get('me/shifts')
  @Roles(['volunteer'])
  async upcomingShifts(@CurrentUser() volunteer: User): Promise<ShiftDto[]> {
    const signups = await this.signups.upcomingShifts(volunteer);
    return signups.map((signup) => signup.toShiftDto());
  }

  @Get('events/:eventId/signups')
  @Roles(['organizer'])
  signupsForEvent(
    @CurrentUser() organizer: User,
    @Param('eventId', eventIdPipe) eventId: string,
  ): Promise<EventSignups> {
    return this.signups.signupsForEvent(organizer, eventId);
  }
}
