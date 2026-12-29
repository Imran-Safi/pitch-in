import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module.js';
import { envSchema, type Env } from './config/env.js';
import { EventsModule } from './events/events.module.js';
import { HealthController } from './health/health.controller.js';
import { CreateUsersAndSessions1798500000000 } from './migrations/1798500000000-create-users-and-sessions.js';
import { CreateEventsAndSlots1798600000000 } from './migrations/1798600000000-create-events-and-slots.js';
import { CreateSignups1798700000000 } from './migrations/1798700000000-create-signups.js';
import { SignupsModule } from './signups/signups.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // npm workspaces run the API from apps/api, but the .env file lives at the repo root.
      envFilePath: ['../../.env'],
      validate: (env) => envSchema.parse(env),
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        type: 'postgres',
        url: config.get('DATABASE_URL', { infer: true }),
        autoLoadEntities: true,
        synchronize: false,
        migrations: [
          CreateUsersAndSessions1798500000000,
          CreateEventsAndSlots1798600000000,
          CreateSignups1798700000000,
        ],
        migrationsRun: true,
      }),
    }),
    AuthModule,
    EventsModule,
    SignupsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
