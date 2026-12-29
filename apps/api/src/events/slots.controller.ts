import { Controller, Get, Header, Param, Res } from '@nestjs/common';
import type { Response } from 'express';
import { buildIcs } from '../calendar/ics.js';
import { uuidParam } from '../common/uuid-param.js';
import { EventsService } from './events.service.js';

const slotIdPipe = uuidParam('Slot not found');

/** "Community iftar", "Set-up" -> "community-iftar-set-up.ics" */
function calendarFileName(...parts: string[]): string {
  const slug = parts
    .join(' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${slug || 'shift'}.ics`;
}

@Controller('slots')
export class SlotsController {
  constructor(private readonly events: EventsService) {}

  /** Public, like the event itself, so the link works from any calendar app or browser. */
  @Get(':slotId/calendar.ics')
  @Header('Content-Type', 'text/calendar; charset=utf-8')
  async calendar(
    @Param('slotId', slotIdPipe) slotId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<string> {
    const slot = await this.events.findSlot(slotId);
    res.attachment(calendarFileName(slot.event.title, slot.title));
    return buildIcs({
      uid: `${slot.id}@pitch-in`,
      title: `${slot.title} – ${slot.event.title}`,
      location: slot.event.location,
      description: slot.event.description,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
      stamp: new Date(),
    });
  }
}
