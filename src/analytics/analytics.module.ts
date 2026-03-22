/**
 * Analytics Module - Waitlist & Referral 数据分析模块
 * 版权声明：MIT License | Copyright (c) 2026 思捷娅科技 (SJYKJ)
 */
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { AdminModule } from '../admin/admin.module';

@Module({
  imports: [
    AdminModule,
    TypeOrmModule.forFeature(['waitlist', 'referral', 'user']),
  ],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
