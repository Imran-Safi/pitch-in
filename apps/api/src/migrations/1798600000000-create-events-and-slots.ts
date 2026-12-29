import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEventsAndSlots1798600000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE events (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organizer_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        title text NOT NULL,
        description text NOT NULL DEFAULT '',
        location text NOT NULL,
        starts_at timestamptz NOT NULL,
        ends_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT events_ends_after_start CHECK (ends_at > starts_at)
      );

      CREATE INDEX events_ends_at_idx ON events (ends_at);
      CREATE INDEX events_organizer_id_idx ON events (organizer_id);

      CREATE TABLE slots (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        event_id uuid NOT NULL REFERENCES events (id) ON DELETE CASCADE,
        title text NOT NULL,
        starts_at timestamptz NOT NULL,
        ends_at timestamptz NOT NULL,
        capacity integer NOT NULL,
        CONSTRAINT slots_ends_after_start CHECK (ends_at > starts_at),
        CONSTRAINT slots_capacity_positive CHECK (capacity > 0)
      );

      CREATE INDEX slots_event_id_idx ON slots (event_id);
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE slots;
      DROP TABLE events;
    `);
  }
}
