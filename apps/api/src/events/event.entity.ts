import type {
  Event as EventDto,
  EventSummary as EventSummaryDto,
} from '@pitch-in/shared';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../users/user.entity.js';
import { Slot } from './slot.entity.js';

@Entity('events')
export class Event {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organizer_id' })
  organizer: User;

  @Column()
  title: string;

  @Column()
  description: string;

  @Column()
  location: string;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt: Date;

  @Column({ name: 'ends_at', type: 'timestamptz' })
  endsAt: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  // cascade lets one save() insert the event and its slots together, inside a single transaction.
  @OneToMany(() => Slot, (slot) => slot.event, { cascade: ['insert'] })
  slots: Slot[];

  /** Needs `organizer`, `slots` and each slot's `signupCount` loaded. */
  toSummaryDto(): EventSummaryDto {
    return {
      id: this.id,
      title: this.title,
      location: this.location,
      startsAt: this.startsAt.toISOString(),
      endsAt: this.endsAt.toISOString(),
      organizerName: this.organizer.name,
      slotCount: this.slots.length,
      volunteersNeeded: this.slots.reduce(
        (total, slot) => total + slot.capacity,
        0,
      ),
      spotsLeft: this.slots.reduce((total, slot) => total + slot.spotsLeft, 0),
    };
  }

  /** Needs `organizer`, `slots` and each slot's `signupCount` loaded. */
  toDto(): EventDto {
    return {
      ...this.toSummaryDto(),
      description: this.description,
      organizerId: this.organizer.id,
      slots: [...this.slots]
        .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
        .map((slot) => slot.toDto()),
    };
  }
}
