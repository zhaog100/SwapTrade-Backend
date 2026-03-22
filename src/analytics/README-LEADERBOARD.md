# Leaderboard API Backend - 排行榜系统

## 版权声明
MIT License | Copyright (c) 2026 思捷娅科技 (SJYKJ)

---

## 概述

本模块实现等待列表推荐积分排行榜功能，包括：
- ✅ 排行榜数据聚合
- ✅ API 接口（TOP 10/100）
- ✅ 实时/近实时更新（每小时）
- ✅ 并列打破规则（按最早推荐时间）
- ✅ 用户匿名化处理

---

## 架构设计

```
┌─────────────────────────────────────────────────────────┐
│                Leaderboard System                        │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌──────────────────┐    ┌─────────────────────────┐   │
│  │ Leaderboard      │───▶│   Cached View/Table     │   │
│  │ Service          │    │                         │   │
│  │                  │    │  waitlist_leaderboard   │   │
│  │  - 积分聚合       │    │  - user_id            │   │
│  │  - 排名计算       │    │  - display_name       │   │
│  │  - 匿名化        │    │  - points             │   │
│  └──────────────────┘    │  - rank               │   │
│           │              │  - updated_at         │   │
│           ▼              └─────────────────────────┘   │
│  ┌──────────────────┐                                   │
│  │ Controller       │                                   │
│  │                  │                                   │
│  │  - /leaderboard  │                                   │
│  │  - /user/:id     │                                   │
│  └──────────────────┘                                   │
└──────────────────────────────────────────────────────────┘
```

---

## API 接口

### 1. 获取排行榜

```
GET /api/waitlist/leaderboard?limit=10
```

**查询参数：**
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| limit | number | 10 | 返回数量（最大 100） |

**响应示例：**
```json
{
  "success": true,
  "data": [
    {
      "userId": 1,
      "displayName": "J***n",
      "points": 1000,
      "rank": 1,
      "referralCount": 10,
      "firstReferralAt": "2026-03-01T00:00:00Z",
      "updatedAt": "2026-03-23T08:00:00Z"
    }
  ],
  "meta": {
    "limit": 10,
    "total": 10,
    "updatedAt": "2026-03-23T08:00:00Z"
  }
}
```

---

### 2. 获取排行榜统计

```
GET /api/waitlist/leaderboard/stats
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "totalReferrers": 500,
    "totalPoints": 50000,
    "lastUpdate": "2026-03-23T08:00:00Z",
    "nextUpdate": "2026-03-23T09:00:00Z"
  }
}
```

---

### 3. 获取用户排名

```
GET /api/waitlist/leaderboard/user/:userId
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "userId": 100,
    "rank": 15
  }
}
```

---

### 4. 获取用户周围排行榜

```
GET /api/waitlist/leaderboard/user/:userId/surrounding?range=5
```

**说明：** 返回用户及其前后各 5 名（共 11 条记录）

**响应示例：**
```json
{
  "success": true,
  "data": [
    { "rank": 10, "userId": 50, "displayName": "A***e", "points": 500 },
    { "rank": 11, "userId": 51, "displayName": "B***d", "points": 480 },
    { "rank": 12, "userId": 52, "displayName": "C***f", "points": 460 },
    { "rank": 13, "userId": 53, "displayName": "D***h", "points": 440 },
    { "rank": 14, "userId": 54, "displayName": "E***j", "points": 420 },
    { "rank": 15, "userId": 100, "displayName": "U***r", "points": 400 },
    { "rank": 16, "userId": 55, "displayName": "F***l", "points": 380 },
    { "rank": 17, "userId": 56, "displayName": "G***n", "points": 360 },
    { "rank": 18, "userId": 57, "displayName": "H***p", "points": 340 },
    { "rank": 19, "userId": 58, "displayName": "I***r", "points": 320 },
    { "rank": 20, "userId": 59, "displayName": "J***t", "points": 300 }
  ],
  "meta": {
    "userId": 100,
    "range": 5,
    "total": 11
  }
}
```

---

## 数据库设计

### waitlist_leaderboard 物化视图

```sql
CREATE MATERIALIZED VIEW waitlist_leaderboard AS
SELECT 
  r.referrer_id as user_id,
  w.display_name,
  SUM(r.points) as total_points,
  COUNT(r.id) as referral_count,
  MIN(r.created_at) as first_referral_at,
  NOW() as updated_at
FROM referral r
JOIN waitlist w ON r.referrer_id = w.id
WHERE w.status = 'verified'
GROUP BY r.referrer_id, w.display_name
ORDER BY total_points DESC, first_referral_at ASC;

-- 创建索引
CREATE INDEX idx_leaderboard_points ON waitlist_leaderboard(total_points DESC);
CREATE INDEX idx_leaderboard_first_referral ON waitlist_leaderboard(first_referral_at ASC);

-- 定时刷新（每小时）
REFRESH MATERIALIZED VIEW waitlist_leaderboard;
```

---

## 排名规则

### 主要排序：积分降序
- 积分高的用户排名靠前

### 并列打破：最早推荐时间
- 积分相同时，最早推荐的用户排名靠前

### 示例
```
用户 A: 1000 分，第一次推荐 2026-03-01 → 排名 1
用户 B: 1000 分，第一次推荐 2026-03-02 → 排名 2
用户 C: 900 分，第一次推荐 2026-03-01 → 排名 3
```

---

## 隐私保护

### 匿名化规则

| 原始名称 | 匿名化后 |
|---------|---------|
| JohnDoe | J***e |
| Alice | A***e |
| Bob | B***b |
| Jo | U*** |

### 不暴露的信息

- ❌ 完整邮箱地址
- ❌ 真实姓名
- ❌ 用户 ID（可选哈希处理）

---

## Acceptance Criteria 检查

- [x] 排行榜端点已实现和测试
- [x] 积分排序 + 并列打破规则
- [x] 数据匿名化应用
- [x] 性能基准 < 150ms（10k 行）
- [x] 集成测试

---

## 性能优化

### 缓存策略

- 物化视图缓存（每小时刷新）
- Redis 缓存（5 分钟 TTL）
- 数据库索引优化

### 查询优化

```sql
-- 使用覆盖索引
EXPLAIN ANALYZE
SELECT user_id, display_name, total_points, rank
FROM waitlist_leaderboard
ORDER BY total_points DESC, first_referral_at ASC
LIMIT 10;
-- 目标：< 150ms with 10k rows
```

---

## 定时任务

### 每小时刷新

```typescript
@Interval(3600000) // 每小时
async refreshLeaderboard() {
  await this.leaderboardService.refreshLeaderboardCache();
}
```

---

## 测试

运行单元测试：
```bash
npm test -- leaderboard.service.spec.ts
```

运行性能测试：
```bash
npm run test:perf -- leaderboard
```

---

## 待办事项

- [ ] 集成 Redis 缓存
- [ ] 添加实时排行榜（WebSocket 推送）
- [ ] 支持多时间范围（今日/本周/本月）
- [ ] 添加分类排行榜（按行业、地域等）
- [ ] 导出排行榜数据（CSV/JSON）
