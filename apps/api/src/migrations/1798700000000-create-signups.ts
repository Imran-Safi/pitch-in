import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSignups1798700000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE signups (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        slot_id uuid NOT NULL REFERENCES slots (id) ON DELETE CASCADE,
        volunteer_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT signups_once_per_slot UNIQUE (slot_id, volunteer_id)
      );

      CREATE INDEX signups_volunteer_id_idx ON signups (volunteer_id);
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE signups;`);
  }
}
