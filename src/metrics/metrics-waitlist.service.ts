/**
 * Waitlist & Referral Prometheus Metrics
 * 扩展 MetricsService，添加 waitlist 和 referral 专用指标
 * 版权声明：MIT License | Copyright (c) 2026 思捷娅科技 (SJYKJ)
 */
import { Injectable } from '@nestjs/common';
import { Counter, Gauge, Registry } from 'prom-client';

@Injectable()
export class WaitlistMetricsService {
  private readonly registry = new Registry();

  // ========== Waitlist 指标 ==========

  /**
   * 等待列表注册总数
   */
  readonly waitlistSignupsTotal = new Counter({
    name: 'waitlist_signups_total',
    help: 'Total number of waitlist signups',
    labelNames: ['source'],
    registers: [this.registry],
  });

  /**
   * 已验证的等待列表用户数
   */
  readonly waitlistVerifiedTotal = new Gauge({
    name: 'waitlist_verified_total',
    help: 'Total number of verified waitlist users',
    registers: [this.registry],
  });

  /**
   * 待处理的等待列表用户数
   */
  readonly waitlistPendingTotal = new Gauge({
    name: 'waitlist_pending_total',
    help: 'Total number of pending waitlist users',
    registers: [this.registry],
  });

  /**
   * 等待列表转化率
   */
  readonly waitlistConversionRate = new Gauge({
    name: 'waitlist_conversion_rate',
    help: 'Waitlist conversion rate (verified / total * 100)',
    registers: [this.registry],
  });

  // ========== Referral 指标 ==========

  /**
   * 推荐总数
   */
  readonly referralsTotal = new Counter({
    name: 'referrals_total',
    help: 'Total number of referrals',
    labelNames: ['status'],
    registers: [this.registry],
  });

  /**
   * 成功的推荐转化数
   */
  readonly referralsConvertedTotal = new Gauge({
    name: 'referrals_converted_total',
    help: 'Total number of successful referral conversions',
    registers: [this.registry],
  });

  /**
   * 推荐的总积分
   */
  readonly referralPointsTotal = new Gauge({
    name: 'referral_points_total',
    help: 'Total points awarded through referrals',
    registers: [this.registry],
  });

  /**
   * 推荐转化率
   */
  readonly referralConversionRate = new Gauge({
    name: 'referral_conversion_rate',
    help: 'Referral conversion rate (converted / total * 100)',
    registers: [this.registry],
  });

  // ========== 每日统计指标 ==========

  /**
   * 每日等待列表注册数
   */
  readonly waitlistDailySignups = new Gauge({
    name: 'waitlist_daily_signups',
    help: 'Daily waitlist signups count',
    labelNames: ['date'],
    registers: [this.registry],
  });

  /**
   * 每日推荐数
   */
  readonly referralDailyCount = new Gauge({
    name: 'referral_daily_count',
    help: 'Daily referral count',
    labelNames: ['date'],
    registers: [this.registry],
  });

  // ========== 记录方法 ==========

  recordWaitlistSignup(source: string = 'direct'): void {
    this.waitlistSignupsTotal.labels(source).inc();
  }

  recordReferral(status: string = 'pending'): void {
    this.referralsTotal.labels(status).inc();
  }

  recordReferralConversion(): void {
    this.referralsTotal.labels('completed').inc();
  }

  /**
   * 更新所有指标（定时调用）
   */
  async updateMetrics(analyticsService: any): Promise<void> {
    try {
      const waitlistStats = await analyticsService.getWaitlistStats();
      const referralStats = await analyticsService.getReferralStats();

      // 更新 Waitlist 指标
      this.waitlistVerifiedTotal.set(waitlistStats.verifiedUsers);
      this.waitlistPendingTotal.set(waitlistStats.pendingUsers);
      this.waitlistConversionRate.set(waitlistStats.conversionRate);

      // 更新 Referral 指标
      this.referralsConvertedTotal.set(referralStats.successfulConversions);
      this.referralPointsTotal.set(referralStats.totalPointsAwarded);
      this.referralConversionRate.set(referralStats.conversionRate);

      // 更新每日统计
      waitlistStats.dailySignups.forEach((metric: any) => {
        this.waitlistDailySignups.labels(metric.date).set(metric.count);
      });

      referralStats.dailyReferrals.forEach((metric: any) => {
        this.referralDailyCount.labels(metric.date).set(metric.count);
      });
    } catch (error) {
      console.error('更新指标失败:', error);
    }
  }

  /**
   * 获取所有指标
   */
  async getMetrics(): Promise<string> {
    return this.registry.metrics();
  }

  /**
   * 获取内容类型
   */
  getContentType(): string {
    return this.registry.contentType;
  }
}
