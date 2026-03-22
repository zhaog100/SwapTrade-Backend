/**
 * Analytics Controller - Waitlist & Referral 数据分析接口
 * 版权声明：MIT License | Copyright (c) 2026 思捷娅科技 (SJYKJ)
 */
import {
  Controller,
  Get,
  UseGuards,
  Query,
  CacheControl,
} from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { AdminAuthGuard } from '../admin/guards/admin-auth.guard';

@Controller('api/analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  /**
   * GET /api/analytics/waitlist/stats
   * 获取等待列表统计数据
   */
  @Get('waitlist/stats')
  @UseGuards(AdminAuthGuard)
  @CacheControl({ ttl: 300 }) // 5 分钟缓存
  async getWaitlistStats() {
    const stats = await this.analyticsService.getWaitlistStats();
    return {
      success: true,
      data: stats,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * GET /api/analytics/referral/stats
   * 获取推荐系统统计数据
   */
  @Get('referral/stats')
  @UseGuards(AdminAuthGuard)
  @CacheControl({ ttl: 300 }) // 5 分钟缓存
  async getReferralStats() {
    const stats = await this.analyticsService.getReferralStats();
    return {
      success: true,
      data: stats,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * GET /api/analytics/combined/stats
   * 获取合并统计数据
   */
  @Get('combined/stats')
  @UseGuards(AdminAuthGuard)
  @CacheControl({ ttl: 300 }) // 5 分钟缓存
  async getCombinedStats() {
    const [waitlistStats, referralStats] = await Promise.all([
      this.analyticsService.getWaitlistStats(),
      this.analyticsService.getReferralStats(),
    ]);

    return {
      success: true,
      data: {
        waitlist: waitlistStats,
        referral: referralStats,
        summary: {
          totalUsers: waitlistStats.totalSignups,
          totalReferrals: referralStats.totalReferrals,
          overallConversionRate:
            (waitlistStats.conversionRate + referralStats.conversionRate) / 2,
        },
      },
      timestamp: new Date().toISOString(),
    };
  }
}
