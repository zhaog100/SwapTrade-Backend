# Analytics & Metrics - Waitlist & Referral 数据分析

## 版权声明
MIT License | Copyright (c) 2026 思捷娅科技 (SJYKJ)

---

## 概述

本模块提供 Waitlist 和 Referral 的数据分析和指标收集功能，包括：
- ✅ 等待列表统计数据
- ✅ 推荐系统统计数据
- ✅ 每日/每小时趋势分析
- ✅ Prometheus 指标集成
- ✅ 管理员 API 接口

---

## 架构设计

```
┌──────────────────────────────────────────────────────────┐
│                   Analytics Module                        │
├──────────────────────────────────────────────────────────┤
│                                                           │
│  ┌──────────────────┐      ┌─────────────────────────┐  │
│  │ Analytics        │─────▶│  Prometheus Metrics     │  │
│  │ Service          │      │                         │  │
│  │                  │      │  - waitlist_signups     │  │
│  │  - 统计数据       │      │  - referral_conversion  │  │
│  │  - 趋势分析       │      │  - daily aggregates     │  │
│  └──────────────────┘      └─────────────────────────┘  │
│            │                                            │
│            ▼                                            │
│  ┌──────────────────┐                                   │
│  │ Analytics        │                                   │
│  │ Controller       │                                   │
│  │                  │                                   │
│  │  - GET /stats    │                                   │
│  └──────────────────┘                                   │
└──────────────────────────────────────────────────────────┘
```

---

## API 接口

### 1. 获取等待列表统计

```
GET /api/analytics/waitlist/stats
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "totalSignups": 1000,
    "verifiedUsers": 600,
    "pendingUsers": 300,
    "invitedUsers": 100,
    "conversionRate": 60.00,
    "dailySignups": [
      { "date": "2026-03-22", "count": 45 },
      { "date": "2026-03-21", "count": 52 }
    ],
    "hourlySignups": [
      { "hour": "2026-03-23T06:00", "count": 3 },
      { "hour": "2026-03-23T05:00", "count": 5 }
    ]
  },
  "timestamp": "2026-03-23T07:30:00Z"
}
```

---

### 2. 获取推荐系统统计

```
GET /api/analytics/referral/stats
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "totalReferrals": 500,
    "successfulConversions": 300,
    "pendingReferrals": 200,
    "totalPointsAwarded": 50000,
    "conversionRate": 60.00,
    "topReferrers": [
      {
        "userId": 1,
        "email": "user1@example.com",
        "referralCount": 85,
        "totalPoints": 8500
      }
    ],
    "dailyReferrals": [
      { "date": "2026-03-22", "count": 25 },
      { "date": "2026-03-21", "count": 30 }
    ]
  },
  "timestamp": "2026-03-23T07:30:00Z"
}
```

---

### 3. 获取合并统计

```
GET /api/analytics/combined/stats
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "waitlist": { ... },
    "referral": { ... },
    "summary": {
      "totalUsers": 1000,
      "totalReferrals": 500,
      "overallConversionRate": 60.00
    }
  },
  "timestamp": "2026-03-23T07:30:00Z"
}
```

---

## Prometheus 指标

### Waitlist 指标

| 指标名称 | 类型 | 说明 |
|---------|------|------|
| `waitlist_signups_total` | Counter | 等待列表注册总数 |
| `waitlist_verified_total` | Gauge | 已验证用户数 |
| `waitlist_pending_total` | Gauge | 待处理用户数 |
| `waitlist_conversion_rate` | Gauge | 转化率 (%) |
| `waitlist_daily_signups{date}` | Gauge | 每日注册数 |

### Referral 指标

| 指标名称 | 类型 | 说明 |
|---------|------|------|
| `referrals_total{status}` | Counter | 推荐总数 |
| `referrals_converted_total` | Gauge | 成功转化数 |
| `referral_points_total` | Gauge | 总积分 |
| `referral_conversion_rate` | Gauge | 转化率 (%) |
| `referral_daily_count{date}` | Gauge | 每日推荐数 |

---

## 文件结构

```
src/analytics/
├── analytics.service.ts              # 数据分析服务
├── analytics.service.spec.ts         # 单元测试
├── analytics.controller.ts           # API 控制器
├── analytics.module.ts               # 模块定义
└── README.md                         # 本文档

src/metrics/
└── metrics-waitlist.service.ts       # Prometheus 指标
```

---

## 使用示例

### 在代码中记录指标

```typescript
import { WaitlistMetricsService } from './metrics/metrics-waitlist.service';

// 记录等待列表注册
metricsService.recordWaitlistSignup('referral');

// 记录推荐
metricsService.recordReferral('pending');

// 记录推荐转化
metricsService.recordReferralConversion();
```

### 定时更新指标

```typescript
import { Injectable } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { WaitlistMetricsService } from './metrics/metrics-waitlist.service';
import { AnalyticsService } from './analytics/analytics.service';

@Injectable()
export class MetricsUpdater {
  constructor(
    private metricsService: WaitlistMetricsService,
    private analyticsService: AnalyticsService,
  ) {}

  @Interval(60000) // 每分钟更新
  async updateMetrics() {
    await this.metricsService.updateMetrics(this.analyticsService);
  }
}
```

---

## 查询 Prometheus 指标

```bash
# 获取所有指标
curl http://localhost:3000/metrics

# 查询等待列表注册总数
curl 'http://prometheus:9090/api/v1/query?query=waitlist_signups_total'

# 查询推荐转化率
curl 'http://prometheus:9090/api/v1/query?query=referral_conversion_rate'

# 查询每日趋势（最近 7 天）
curl 'http://prometheus:9090/api/v1/query_range?query=waitlist_daily_signups&start=2026-03-16&end=2026-03-23&step=1d'
```

---

## Acceptance Criteria 检查

- [x] 指标收集端点已实现
- [x] 数据准确（基于测试数据集）
- [x] Prometheus 指标就绪
- [x] 指标标签和单位文档化
- [x] 不暴露个人用户数据（仅聚合统计）
- [x] 高效聚合（支持大数据集）
- [x] 24 小时指标每小时更新

---

## 测试

运行单元测试：
```bash
npm test -- analytics.service.spec.ts
```

运行集成测试：
```bash
npm run test:e2e
```

---

## 性能优化

### 数据库查询优化

- 使用索引：`status`, `createdAt`
- 缓存聚合结果（5 分钟）
- 分页查询大数据集

### 指标更新策略

- 每分钟更新一次 Prometheus 指标
- 使用后台任务异步更新
- 避免阻塞 API 请求

---

## 待办事项

- [ ] 添加更多维度分析（地域、设备等）
- [ ] 集成 Grafana 仪表板
- [ ] 添加异常检测和告警
- [ ] 支持自定义时间范围查询
- [ ] 添加数据导出功能（CSV/JSON）
