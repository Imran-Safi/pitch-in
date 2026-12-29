import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { Signup } from './signup.entity.js';
import { SignupsController } from './signups.controller.js';
import { SignupsService } from './signups.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Signup]), AuthModule],
  controllers: [SignupsController],
  providers: [SignupsService],
})
export class SignupsModule {}
