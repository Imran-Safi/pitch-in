import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { CreateEventInput } from '@pitch-in/shared';
import { MoreThan, Repository } from 'typeorm';
import type { User } from '../users/user.entity.js';
import { Event } from './event.entity.js';
import { Slot } from './slot.entity.js';

const UPCOMING_LIMIT = 50;

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(Event) private readonly events: Repository<Event>,
    @InjectRepository(Slot) private readonly slots: Repository<Slot>,
  ) {}

  async create(organizer: User, input: CreateEventInput): Promise<Event> {
    const event = this.events.create({
      organizer,
      title: input.title,
      description: input.description ?? '',
      location: input.location,
      startsAt: new Date(input.startsAt),
      endsAt: new Date(input.endsAt),
      slots: input.slots.map((slot) =>
        Object.assign(new Slot(), {
          title: slot.title,
          startsAt: new Date(slot.startsAt),
          endsAt: new Date(slot.endsAt),
          capacity: slot.capacity,
        }),
      ),
    });
    const saved = await this.events.save(event);
    return this.findOne(saved.id);
  }

  /** Events that haven't finished yet, soonest first. Ongoing events are included. */
  listUpcoming(): Promise<Event[]> {
    return this.events.find({
      where: { endsAt: MoreThan(new Date()) },
      relations: { organizer: true, slots: true },
      order: { startsAt: 'ASC' },
      take: UPCOMING_LIMIT,
    });
  }

  async findOne(id: string): Promise<Event> {
    const event = await this.events.findOne({
      where: { id },
      relations: { organizer: true, slots: true },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    return event;
  }

  async findSlot(id: string): Promise<Slot> {
    const slot = await this.slots.findOne({
      where: { id },
      relations: { event: true },
    });
    if (!slot) {
      throw new NotFoundException('Slot not found');
    }
    return slot;
  }

  async delete(organizer: User, id: string): Promise<void> {
    // Scoped to the organizer, so someone else's event looks the same as one that doesn't exist.
    const result = await this.events.delete({
      id,
      organizer: { id: organizer.id },
    });
    if (!result.affected) {
      throw new NotFoundException('Event not found');
    }
  }
}
