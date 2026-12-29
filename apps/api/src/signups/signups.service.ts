import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EventSignups } from '@pitch-in/shared';
import { DataSource, Repository } from 'typeorm';
import { Event } from '../events/event.entity.js';
import { Slot } from '../events/slot.entity.js';
import type { User } from '../users/user.entity.js';
import { Signup } from './signup.entity.js';

@Injectable()
export class SignupsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Signup) private readonly signups: Repository<Signup>,
  ) {}

  /**
   * Takes a spot in a slot. Two volunteers can ask for the last spot at the same moment; without a lock
   * both would count the same free spot and both be saved. Locking the slot's row makes concurrent
   * sign-ups for one slot run one after another, so the count is always current when it is checked.
   */
  async signUp(volunteer: User, slotId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const slot = await manager
        .getRepository(Slot)
        .createQueryBuilder('slot')
        .setLock('pessimistic_write')
        .where('slot.id = :slotId', { slotId })
        .getOne();
      if (!slot) {
        throw new NotFoundException('Slot not found');
      }
      if (slot.startsAt <= new Date()) {
        throw new ConflictException('This slot has already started');
      }

      const signups = manager.getRepository(Signup);
      const alreadySignedUp = await signups.existsBy({
        slot: { id: slotId },
        volunteer: { id: volunteer.id },
      });
      if (alreadySignedUp) {
        throw new ConflictException('You are already signed up for this slot');
      }
      const taken = await signups.countBy({ slot: { id: slotId } });
      if (taken >= slot.capacity) {
        throw new ConflictException('This slot is full');
      }

      await signups.insert({ slot, volunteer });
    });
  }

  async cancel(volunteer: User, slotId: string): Promise<void> {
    const result = await this.signups.delete({
      slot: { id: slotId },
      volunteer: { id: volunteer.id },
    });
    if (!result.affected) {
      throw new NotFoundException('You are not signed up for this slot');
    }
  }

  /** The volunteer's shifts that haven't finished yet, soonest first. */
  upcomingShifts(volunteer: User): Promise<Signup[]> {
    return this.signups
      .createQueryBuilder('signup')
      .innerJoinAndSelect('signup.slot', 'slot')
      .innerJoinAndSelect('slot.event', 'event')
      .where('signup.volunteer_id = :volunteerId', {
        volunteerId: volunteer.id,
      })
      .andWhere('slot.endsAt > now()')
      .orderBy('slot.startsAt', 'ASC')
      .getMany();
  }

  /**
   * The volunteers in each slot of an organizer's own event, in the order they signed up. Someone else's
   * event gets the same 404 as one that doesn't exist.
   */
  async signupsForEvent(
    organizer: User,
    eventId: string,
  ): Promise<EventSignups> {
    const event = await this.dataSource.getRepository(Event).findOne({
      where: { id: eventId, organizer: { id: organizer.id } },
      relations: { slots: true },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    const signups = await this.signups.find({
      where: { slot: { event: { id: eventId } } },
      relations: { slot: true, volunteer: true },
      order: { createdAt: 'ASC' },
    });
    return [...event.slots]
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
      .map((slot) => ({
        slotId: slot.id,
        volunteers: signups
          .filter((signup) => signup.slot.id === slot.id)
          .map(({ volunteer }) => ({
            name: volunteer.name,
            email: volunteer.email,
          })),
      }));
  }
}
