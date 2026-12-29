import type { Slot as SlotDto } from '@pitch-in/shared';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  VirtualColumn,
  type Relation,
} from 'typeorm';
import { Signup } from '../signups/signup.entity.js';
import { Event } from './event.entity.js';

@Entity('slots')
export class Slot {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Event, (event) => event.slots, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'event_id' })
  // Relation<> stops decorator metadata touching Event while the two modules import each other.
  event: Relation<Event>;

  @Column()
  title: string;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt: Date;

  @Column({ name: 'ends_at', type: 'timestamptz' })
  endsAt: Date;

  @Column({ type: 'integer' })
  capacity: number;

  @OneToMany(() => Signup, (signup) => signup.slot)
  signups: Relation<Signup[]>;

  @VirtualColumn({
    type: 'integer',
    query: (alias) =>
      `SELECT count(*) FROM signups WHERE signups.slot_id = ${alias}.id`,
    // Postgres returns count(*) as a bigint, which the driver hands back as a string.
    transformer: {
      from: (value: string) => Number(value),
      to: () => undefined,
    },
  })
  signupCount: number;

  get spotsLeft(): number {
    return Math.max(this.capacity - this.signupCount, 0);
  }

  toDto(): SlotDto {
    return {
      id: this.id,
      title: this.title,
      startsAt: this.startsAt.toISOString(),
      endsAt: this.endsAt.toISOString(),
      capacity: this.capacity,
      spotsLeft: this.spotsLeft,
    };
  }
}
