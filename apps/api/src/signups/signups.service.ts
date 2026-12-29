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
import { User } from '../users/user.entity.js';
import { Signup } from './signup.entity.js';

@Injectable()
export class SignupsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Signup) private readonly signups: Repository<Signup>,
  ) {}

  /**
   * Takes a spot in a slot, if it has room and doesn't overlap the volunteer's other shifts.
   *
   * Two row locks keep those checks true until the new sign-up is committed:
   * - The volunteer's row, so one person's sign-ups (say, quick clicks on two overlapping slots) run one
   *   after another and the second sees the first.
   * - The slot's row, so two people asking for the last spot run one after another and the second sees
   *   it taken.
   * Every sign-up takes them in the same order, volunteer then slot, so two sign-ups can never each hold
   * one lock while waiting for the other.
   */
  async signUp(volunteer: User, slotId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      // FOR NO KEY UPDATE still queues this volunteer's sign-ups, but unlike FOR UPDATE it doesn't block
      // rows that only reference the user, such as a new session when they sign in on another device.
      await manager
        .getRepository(User)
        .createQueryBuilder('user')
        .setLock('for_no_key_update')
        .where('user.id = :id', { id: volunteer.id })
        .getOne();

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
      const clash = await signups
        .createQueryBuilder('signup')
        .innerJoinAndSelect('signup.slot', 'slot')
        .innerJoinAndSelect('slot.event', 'event')
        .where('signup.volunteer_id = :volunteerId', {
          volunteerId: volunteer.id,
        })
        // Two shifts overlap when each starts before the other ends, so back-to-back shifts are allowed.
        .andWhere('slot.startsAt < :endsAt AND slot.endsAt > :startsAt', {
          startsAt: slot.startsAt,
          endsAt: slot.endsAt,
        })
        .getOne();
      if (clash) {
        throw new ConflictException(
          `You already have a shift at that time: ${clash.slot.title} at ${clash.slot.event.title}`,
        );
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
