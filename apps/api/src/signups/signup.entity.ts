import type { Shift as ShiftDto } from '@pitch-in/shared';
import {
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Slot } from '../events/slot.entity.js';
import { User } from '../users/user.entity.js';

@Entity('signups')
export class Signup {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Slot, (slot) => slot.signups, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'slot_id' })
  slot: Relation<Slot>;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'volunteer_id' })
  volunteer: User;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  /** Needs `slot` and `slot.event` loaded. */
  toShiftDto(): ShiftDto {
    const { slot } = this;
    return {
      slotId: slot.id,
      title: slot.title,
      startsAt: slot.startsAt.toISOString(),
      endsAt: slot.endsAt.toISOString(),
      event: {
        id: slot.event.id,
        title: slot.event.title,
        location: slot.event.location,
      },
    };
  }
}
