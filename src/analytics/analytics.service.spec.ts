/**
 * Analytics Service 单元测试
 * 版权声明：MIT License | Copyright (c) 2026 思捷娅科技 (SJYKJ)
 */
import { Test, TestingModule } from '@nestjs/testing';
import { AnalyticsService } from './analytics.service';
import { getRepositoryToken } from '@nestjs/typeorm';

describe('AnalyticsService', () => {
  let service: AnalyticsService;

  const mockWaitlistRepo = {
    count: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockReferralRepo = {
    count: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockUserRepo = {
    count: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        {
          provide: getRepositoryToken('waitlist'),
          useValue: mockWaitlistRepo,
        },
        {
          provide: getRepositoryToken('referral'),
          useValue: mockReferralRepo,
        },
        {
          provide: getRepositoryToken('user'),
          useValue: mockUserRepo,
        },
      ],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);
  });

  it('应该被定义', () => {
    expect(service).toBeDefined();
  });

  describe('getWaitlistStats', () => {
    it('应该返回等待列表统计数据', async () => {
      mockWaitlistRepo.count
        .mockResolvedValueOnce(1000) // total
        .mockResolvedValueOnce(600)  // verified
        .mockResolvedValueOnce(300)  // pending
        .mockResolvedValueOnce(100); // invited

      const stats = await service.getWaitlistStats();

      expect(stats).toHaveProperty('totalSignups');
      expect(stats).toHaveProperty('verifiedUsers');
      expect(stats).toHaveProperty('pendingUsers');
      expect(stats).toHaveProperty('invitedUsers');
      expect(stats).toHaveProperty('conversionRate');
      expect(stats).toHaveProperty('dailySignups');
      expect(stats).toHaveProperty('hourlySignups');
    });
  });

  describe('getReferralStats', () => {
    it('应该返回推荐系统统计数据', async () => {
      mockReferralRepo.count
        .mockResolvedValueOnce(500)  // total
        .mockResolvedValueOnce(300)  // completed
        .mockResolvedValueOnce(200); // pending

      mockReferralRepo.createQueryBuilder.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue({ total: 50000 }),
      });

      const stats = await service.getReferralStats();

      expect(stats).toHaveProperty('totalReferrals');
      expect(stats).toHaveProperty('successfulConversions');
      expect(stats).toHaveProperty('pendingReferrals');
      expect(stats).toHaveProperty('totalPointsAwarded');
      expect(stats).toHaveProperty('conversionRate');
      expect(stats).toHaveProperty('topReferrers');
      expect(stats).toHaveProperty('dailyReferrals');
    });
  });
});
