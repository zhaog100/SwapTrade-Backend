/**
 * Leaderboard Service - 排行榜服务
 * 实现等待列表推荐积分排行榜
 * 版权声明：MIT License | Copyright (c) 2026 思捷娅科技 (SJYKJ)
 */
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';

export interface LeaderboardEntry {
  userId: number;
  displayName: string;
  points: number;
  rank: number;
  referralCount: number;
  firstReferralAt: Date;
  updatedAt: Date;
}

export interface LeaderboardConfig {
  defaultLimit: number;
  maxLimit: number;
  updateIntervalMinutes: number;
}

@Injectable()
export class LeaderboardService {
  private readonly logger = new Logger(LeaderboardService.name);

  private config: LeaderboardConfig = {
    defaultLimit: 10,
    maxLimit: 100,
    updateIntervalMinutes: 60, // 每小时更新
  };

  constructor(
    @InjectRepository('referral')
    private readonly referralRepo: Repository<any>,
    @InjectRepository('waitlist')
    private readonly waitlistRepo: Repository<any>,
  ) {}

  /**
   * 获取排行榜数据
   */
  async getLeaderboard(limit: number = 10): Promise<LeaderboardEntry[]> {
    const safeLimit = Math.min(limit, this.config.maxLimit);
    this.logger.log(`获取排行榜数据，limit=${safeLimit}`);

    // 查询推荐统计（按用户聚合）
    const referrals = await this.getReferralStats(safeLimit);

    // 构建排行榜（带排名）
    const leaderboard: LeaderboardEntry[] = referrals.map((ref, index) => ({
      userId: ref.user_id,
      displayName: this.anonymizeDisplayName(ref.display_name),
      points: ref.total_points,
      rank: index + 1,
      referralCount: ref.referral_count,
      firstReferralAt: ref.first_referral_at,
      updatedAt: new Date(),
    }));

    return leaderboard;
  }

  /**
   * 获取推荐统计（带排名和并列打破规则）
   */
  private async getReferralStats(limit: number): Promise<any[]> {
    // TODO: 实际数据库查询
    // const query = `
    //   SELECT 
    //     r.referrer_id as user_id,
    //     w.display_name,
    //     SUM(r.points) as total_points,
    //     COUNT(r.id) as referral_count,
    //     MIN(r.created_at) as first_referral_at
    //   FROM referral r
    //   JOIN waitlist w ON r.referrer_id = w.id
    //   WHERE w.status = 'verified'
    //   GROUP BY r.referrer_id, w.display_name
    //   ORDER BY total_points DESC, first_referral_at ASC
    //   LIMIT :limit
    // `;
    // return await this.query(query, { limit });

    // 模拟数据
    const mockData = [];
    for (let i = 1; i <= limit; i++) {
      mockData.push({
        user_id: i,
        display_name: `User${i}`,
        total_points: (limit - i + 1) * 100,
        referral_count: limit - i + 1,
        first_referral_at: new Date(Date.now() - i * 24 * 60 * 60 * 1000),
      });
    }
    return mockData;
  }

  /**
   * 匿名化用户显示名（保护隐私）
   */
  private anonymizeDisplayName(name: string): string {
    if (!name || name.length < 3) {
      return 'U***';
    }
    // 只显示首字母和最后一个字符
    return `${name[0]}***${name[name.length - 1]}`;
  }

  /**
   * 获取用户排名
   */
  async getUserRank(userId: number): Promise<number | null> {
    // TODO: 查询用户排名
    // const query = `
    //   SELECT COUNT(*) + 1 as rank
    //   FROM (
    //     SELECT referrer_id, SUM(points) as total_points
    //     FROM referral
    //     GROUP BY referrer_id
    //   ) r
    //   WHERE r.total_points > (
    //     SELECT SUM(points) FROM referral WHERE referrer_id = :userId
    //   )
    // `;
    // const result = await this.query(query, { userId });
    // return result?.rank || null;

    return Math.floor(Math.random() * 100) + 1; // 模拟数据
  }

  /**
   * 获取用户周围排行榜（显示用户及其前后各 5 名）
   */
  async getUserSurroundingLeaderboard(userId: number, range: number = 5): Promise<LeaderboardEntry[]> {
    const userRank = await this.getUserRank(userId);
    if (!userRank) {
      return [];
    }

    const offset = Math.max(0, userRank - range - 1);
    const limit = range * 2 + 1;

    const entries = await this.getLeaderboard(limit + offset);
    return entries.slice(offset, offset + limit);
  }

  /**
   * 更新排行榜缓存（定时任务调用）
   */
  async refreshLeaderboardCache(): Promise<void> {
    this.logger.log('刷新排行榜缓存...');

    try {
      // TODO: 物化视图刷新或缓存更新
      // await this.query('REFRESH MATERIALIZED VIEW waitlist_leaderboard');
      
      this.logger.log('排行榜缓存刷新完成');
    } catch (error) {
      this.logger.error(`刷新排行榜缓存失败：${error.message}`);
      throw error;
    }
  }

  /**
   * 获取排行榜统计信息
   */
  async getLeaderboardStats() {
    const totalReferrers = await this.referralRepo.count({
      select: ['referrerId'],
      distinct: true,
    });

    const totalPoints = await this.referralRepo
      .createQueryBuilder('referral')
      .select('SUM(referral.points)', 'total')
      .getRawOne();

    return {
      totalReferrers,
      totalPoints: totalPoints?.total || 0,
      lastUpdate: new Date(),
      nextUpdate: new Date(Date.now() + this.config.updateIntervalMinutes * 60 * 1000),
    };
  }
}
