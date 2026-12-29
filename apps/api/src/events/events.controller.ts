import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  createEventSchema,
  type CreateEventInput,
  type Event as EventDto,
  type EventSummary as EventSummaryDto,
} from '@pitch-in/shared';
import { AuthGuard, CurrentUser } from '../auth/auth.guard.js';
import { Roles, RolesGuard } from '../auth/roles.guard.js';
import { uuidParam } from '../common/uuid-param.js';
import type { User } from '../users/user.entity.js';
import { EventsService } from './events.service.js';

const eventIdPipe = uuidParam('Event not found');

@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Post()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(['organizer'])
  async create(
    @CurrentUser() organizer: User,
    @Body({ schema: createEventSchema }) body: CreateEventInput,
  ): Promise<EventDto> {
    const event = await this.events.create(organizer, body);
    return event.toDto();
  }

  @Get()
  async listUpcoming(): Promise<EventSummaryDto[]> {
    const events = await this.events.listUpcoming();
    return events.map((event) => event.toSummaryDto());
  }

  @Get(':id')
  async findOne(@Param('id', eventIdPipe) id: string): Promise<EventDto> {
    const event = await this.events.findOne(id);
    return event.toDto();
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(['organizer'])
  delete(
    @CurrentUser() organizer: User,
    @Param('id', eventIdPipe) id: string,
  ): Promise<void> {
    return this.events.delete(organizer, id);
  }
}
