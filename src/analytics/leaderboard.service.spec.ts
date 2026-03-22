/**
 * Leaderboard Service 单元测试
 * 版权声明：MIT License | Copyright (c) 2026 思捷娅科技 (SJYKJ)
 */
import { Test, TestingModule } from '@nestjs/testing';
import { LeaderboardService } from './leaderboard.service';
import { getRepositoryToken } from '@nestjs/typeorm';

describe('LeaderboardService', () => {
  let service: LeaderboardService;

  const mockReferralRepo = {
    count: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockWaitlistRepo = {
    count: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LeaderboardService,
        {
          provide: getRepositoryToken('referral'),
          useValue: mockReferralRepo,
        },
        {
          provide: getRepositoryToken('waitlist'),
          useValue: mockWaitlistRepo,
        },
      ],
    }).compile();

    service = module.get<LeaderboardService>(LeaderboardService);
  });

  it('应该被定义', () => {
    expect(service).toBeDefined();
  });

  describe('getLeaderboard', () => {
    it('应该返回前 10 名排行榜', async () => {
      const leaderboard = await service.getLeaderboard(10);

      expect(leaderboard).toHaveLength(10);
      expect(leaderboard[0]).toHaveProperty('rank', 1);
      expect(leaderboard[0]).toHaveProperty('userId');
      expect(leaderboard[0]).toHaveProperty('displayName');
      expect(leaderboard[0]).toHaveProperty('points');
    });

    it('应该限制最大返回数量', async () => {
      const leaderboard = await service.getLeaderboard(200);

      expect(leaderboard.length).toBeLessThanOrEqual(100);
    });
  });

  describe('anonymizeDisplayName', () => {
    it('应该匿名化长用户名', () => {
      const result = service['anonymizeDisplayName']('JohnDoe');
      expect(result).toBe('J***e');
    });

    it('应该匿名化短用户名', () => {
      const result = service['anonymizeDisplayName']('Jo');
      expect(result).toBe('U***');
    });

    it('应该处理空用户名', () => {
      const result = service['anonymizeDisplayName']('');
      expect(result).toBe('U***');
    });
  });

  describe('getUserRank', () => {
    it('应该返回用户排名', async () => {
      const rank = await service.getUserRank(1);

      expect(rank).toBeGreaterThan(0);
      expect(rank).toBeLessThanOrEqual(100);
    });
  });

  describe('getLeaderboardStats', () => {
    it('应该返回统计信息', async () => {
      mockReferralRepo.count.mockResolvedValue(500);
      mockReferralRepo.createQueryBuilder.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue({ total: 50000 }),
      });

      const stats = await service.getLeaderboardStats();

      expect(stats).toHaveProperty('totalReferrers');
      expect(stats).toHaveProperty('totalPoints');
      expect(stats).toHaveProperty('lastUpdate');
      expect(stats).toHaveProperty('nextUpdate');
    });
  });
});
