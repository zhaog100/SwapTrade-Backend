/**
 * Leaderboard Controller - 排行榜接口
 * 版权声明：MIT License | Copyright (c) 2026 思捷娅科技 (SJYKJ)
 */
import {
  Controller,
  Get,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { LeaderboardService } from './leaderboard.service';

@Controller('api/waitlist')
export class LeaderboardController {
  constructor(
    private readonly leaderboardService: LeaderboardService,
  ) {}

  /**
   * GET /api/waitlist/leaderboard
   * 获取推荐排行榜（TOP 10 默认）
   */
  @Get('leaderboard')
  async getLeaderboard(
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    const leaderboard = await this.leaderboardService.getLeaderboard(limit);
    
    return {
      success: true,
      data: leaderboard,
      meta: {
        limit,
        total: leaderboard.length,
        updatedAt: new Date().toISOString(),
      },
    };
  }

  /**
   * GET /api/waitlist/leaderboard/stats
   * 获取排行榜统计信息
   */
  @Get('leaderboard/stats')
  async getLeaderboardStats() {
    const stats = await this.leaderboardService.getLeaderboardStats();
    
    return {
      success: true,
      data: stats,
    };
  }

  /**
   * GET /api/waitlist/leaderboard/user/:id
   * 获取用户排名
   */
  @Get('leaderboard/user/:userId')
  async getUserRank(@Query('userId', ParseIntPipe) userId: number) {
    const rank = await this.leaderboardService.getUserRank(userId);
    
    if (!rank) {
      return {
        success: false,
        error: '用户未在排行榜中',
      };
    }

    return {
      success: true,
      data: {
        userId,
        rank,
      },
    };
  }

  /**
   * GET /api/waitlist/leaderboard/user/:id/surrounding
   * 获取用户周围排行榜
   */
  @Get('leaderboard/user/:userId/surrounding')
  async getUserSurroundingLeaderboard(
    @Query('userId', ParseIntPipe) userId: number,
    @Query('range', new DefaultValuePipe(5), ParseIntPipe) range: number,
  ) {
    const leaderboard = await this.leaderboardService.getUserSurroundingLeaderboard(
      userId,
      range,
    );

    return {
      success: true,
      data: leaderboard,
      meta: {
        userId,
        range,
        total: leaderboard.length,
      },
    };
  }
}
