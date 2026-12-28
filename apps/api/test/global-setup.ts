import pg from 'pg';

const TEST_DATABASE = 'pitchin_test';

export default async function setup(): Promise<void> {
  const client = new pg.Client(
    'postgres://pitchin:pitchin@localhost:5433/postgres',
  );
  await client.connect();
  try {
    await client.query(`DROP DATABASE IF EXISTS ${TEST_DATABASE} WITH (FORCE)`);
    await client.query(`CREATE DATABASE ${TEST_DATABASE}`);
  } finally {
    await client.end();
  }
}
