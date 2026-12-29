import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { Event } from './event.entity.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';
import { Slot } from './slot.entity.js';
import { SlotsController } from './slots.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([Event, Slot]), AuthModule],
  controllers: [EventsController, SlotsController],
  providers: [EventsService],
})
export class EventsModule {}
