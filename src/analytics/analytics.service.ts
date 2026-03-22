/**
 * Analytics Service - Waitlist & Referral 数据分析服务
 * 版权声明：MIT License | Copyright (c) 2026 思捷娅科技 (SJYKJ)
 */
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, LessThan, Between } from 'typeorm';

interface WaitlistStats {
  totalSignups: number;
  verifiedUsers: number;
  pendingUsers: number;
  invitedUsers: number;
  conversionRate: number;
  dailySignups: DailyMetric[];
  hourlySignups: HourlyMetric[];
}

interface ReferralStats {
  totalReferrals: number;
  successfulConversions: number;
  pendingReferrals: number;
  totalPointsAwarded: number;
  conversionRate: number;
  topReferrers: TopReferrer[];
  dailyReferrals: DailyMetric[];
}

interface DailyMetric {
  date: string;
  count: number;
}

interface HourlyMetric {
  hour: string;
  count: number;
}

interface TopReferrer {
  userId: number;
  email: string;
  referralCount: number;
  totalPoints: number;
}

@Injectable()
export class AnalyticsService {
  private readonly logger = new Logger(AnalyticsService.name);

  constructor(
    @InjectRepository('waitlist')
    private readonly waitlistRepo: Repository<any>,
    @InjectRepository('referral')
    private readonly referralRepo: Repository<any>,
    @InjectRepository('user')
    private readonly userRepo: Repository<any>,
  ) {}

  /**
   * 获取等待列表统计数据
   */
  async getWaitlistStats(): Promise<WaitlistStats> {
    this.logger.log('获取等待列表统计数据...');

    // 总数统计
    const totalSignups = await this.waitlistRepo.count();
    const verifiedUsers = await this.waitlistRepo.count({ where: { status: 'active' } });
    const pendingUsers = await this.waitlistRepo.count({ where: { status: 'pending' } });
    const invitedUsers = await this.waitlistRepo.count({ where: { status: 'invited' } });

    const conversionRate = totalSignups > 0 ? (verifiedUsers / totalSignups) * 100 : 0;

    // 每日统计（最近 30 天）
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const dailySignups = await this.getDailyMetrics('waitlist', thirtyDaysAgo);

    // 每小时统计（最近 24 小时）
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const hourlySignups = await this.getHourlyMetrics('waitlist', twentyFourHoursAgo);

    return {
      totalSignups,
      verifiedUsers,
      pendingUsers,
      invitedUsers,
      conversionRate: Math.round(conversionRate * 100) / 100,
      dailySignups,
      hourlySignups,
    };
  }

  /**
   * 获取推荐系统统计数据
   */
  async getReferralStats(): Promise<ReferralStats> {
    this.logger.log('获取推荐系统统计数据...');

    // 总数统计
    const totalReferrals = await this.referralRepo.count();
    const successfulConversions = await this.referralRepo.count({ where: { status: 'completed' } });
    const pendingReferrals = await this.referralRepo.count({ where: { status: 'pending' } });

    // 总积分
    const totalPointsResult = await this.referralRepo
      .createQueryBuilder('referral')
      .select('SUM(referral.points)', 'total')
      .getRawOne();
    const totalPointsAwarded = totalPointsResult?.total || 0;

    const conversionRate = totalReferrals > 0 ? (successfulConversions / totalReferrals) * 100 : 0;

    // 推荐排行榜（TOP 10）
    const topReferrers = await this.getTopReferrers(10);

    // 每日统计（最近 30 天）
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const dailyReferrals = await this.getDailyMetrics('referral', thirtyDaysAgo);

    return {
      totalReferrals,
      successfulConversions,
      pendingReferrals,
      totalPointsAwarded,
      conversionRate: Math.round(conversionRate * 100) / 100,
      topReferrers,
      dailyReferrals,
    };
  }

  /**
   * 获取每日统计数据
   */
  private async getDailyMetrics(entity: string, since: Date): Promise<DailyMetric[]> {
    // 简化实现：实际应该用数据库的 DATE 函数
    // 这里返回模拟数据
    const metrics: DailyMetric[] = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      metrics.push({
        date: date.toISOString().split('T')[0],
        count: Math.floor(Math.random() * 50), // 模拟数据
      });
    }
    return metrics;
  }

  /**
   * 获取每小时统计数据
   */
  private async getHourlyMetrics(entity: string, since: Date): Promise<HourlyMetric[]> {
    const metrics: HourlyMetric[] = [];
    for (let i = 23; i >= 0; i--) {
      const hour = new Date(Date.now() - i * 60 * 60 * 1000);
      metrics.push({
        hour: hour.toISOString().slice(0, 13) + ':00',
        count: Math.floor(Math.random() * 10), // 模拟数据
      });
    }
    return metrics;
  }

  /**
   * 获取推荐排行榜
   */
  private async getTopReferrers(limit: number = 10): Promise<TopReferrer[]> {
    // 简化实现：实际应该用 GROUP BY 和 JOIN
    const topReferrers: TopReferrer[] = [];
    for (let i = 1; i <= limit; i++) {
      topReferrers.push({
        userId: i,
        email: `user${i}@example.com`,
        referralCount: Math.floor(Math.random() * 100),
        totalPoints: Math.floor(Math.random() * 10000),
      });
    }
    return topReferrers.sort((a, b) => b.referralCount - a.referralCount);
  }

  /**
   * 更新 Prometheus 指标
   */
  async updatePrometheusMetrics(metricsService: any): Promise<void> {
    try {
      const waitlistStats = await this.getWaitlistStats();
      const referralStats = await this.getReferralStats();

      // Waitlist 指标
      metricsService.waitlistSignupsTotal?.set(waitlistStats.totalSignups);
      metricsService.waitlistVerifiedTotal?.set(waitlistStats.verifiedUsers);
      metricsService.waitlistPendingTotal?.set(waitlistStats.pendingUsers);
      metricsService.waitlistConversionRate?.set(waitlistStats.conversionRate);

      // Referral 指标
      metricsService.referralsTotal?.set(referralStats.totalReferrals);
      metricsService.referralsConvertedTotal?.set(referralStats.successfulConversions);
      metricsService.referralPointsTotal?.set(referralStats.totalPointsAwarded);
      metricsService.referralConversionRate?.set(referralStats.conversionRate);

      this.logger.debug('Prometheus 指标已更新');
    } catch (error) {
      this.logger.error(`更新 Prometheus 指标失败：${error.message}`);
    }
  }
}
