import type { Slot as SlotDto } from '@pitch-in/shared';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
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

  toDto(): SlotDto {
    return {
      id: this.id,
      title: this.title,
      startsAt: this.startsAt.toISOString(),
      endsAt: this.endsAt.toISOString(),
      capacity: this.capacity,
    };
  }
}
