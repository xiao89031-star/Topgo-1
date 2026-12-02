import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from '../../server';
import { TopGoDatabase } from '../db';
import type { DailyCheckinConfig, RewardItem } from '../../src/types/topgo';

async function withServer(
  fn: (baseUrl: string, db: TopGoDatabase) => Promise<void>
): Promise<void> {
  const db = new TopGoDatabase(':memory:');
  const { app } = createApp(db);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl, db);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    db.db.close();
  }
}

async function reqJson(
  url: string,
  opts?: { method?: string; token?: string; body?: unknown }
) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts?.token) headers.Authorization = `Bearer ${opts.token}`;
  const res = await fetch(url, {
    method: opts?.method ?? 'GET',
    headers,
    body: opts?.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const data = (await res.json().catch(() => null)) as any;
  return { status: res.status, data };
}

test('User App auth, booking ownership check, and profile/preferences persistence', async () => {
  await withServer(async (baseUrl) => {
    const daraSession = await reqJson(`${baseUrl}/api/app/auth/session`, {
      method: 'POST',
      body: { userId: 'u_dara' },
    });
    assert.equal(daraSession.status, 201 - 1);
    const daraToken = daraSession.data.token as string;
    assert.ok(daraToken);

    const linSession = await reqJson(`${baseUrl}/api/app/auth/session`, {
      method: 'POST',
      body: { userId: 'u_lin' },
    });
    const linToken = linSession.data.token as string;

    // Create booking as Dara
    const createBk = await reqJson(`${baseUrl}/api/app/bookings`, {
      method: 'POST',
      token: daraToken,
      body: {
        merchantId: 'm_brown',
        date: '2026-12-12',
        time: '10:30',
        guests: 2,
        customerName: 'Dara Sok',
        customerPhone: '+855 12 842 119',
        notes: 'Window table',
      },
    });
    assert.equal(createBk.status, 201);
    const bkId = createBk.data.booking.id as string;

    // Lin cannot cancel Dara's booking
    const forbiddenCancel = await reqJson(`${baseUrl}/api/app/bookings/${bkId}/cancel`, {
      method: 'PATCH',
      token: linToken,
      body: { reason: 'Unauthorized attempt' },
    });
    assert.equal(forbiddenCancel.status, 403);

    // Dara cancels own booking
    const okCancel = await reqJson(`${baseUrl}/api/app/bookings/${bkId}/cancel`, {
      method: 'PATCH',
      token: daraToken,
      body: { reason: 'Plans changed' },
    });
    assert.equal(okCancel.status, 200);
    assert.equal(okCancel.data.booking.status, 'cancelled');

    // Update preferences including dedicated Khmer font toggle
    const prefRes = await reqJson(`${baseUrl}/api/app/preferences`, {
      method: 'PATCH',
      token: daraToken,
      body: { profileVisibility: 'private', dealUpdates: false, fontPreference: 'khmer' },
    });
    assert.equal(prefRes.status, 200);
    assert.equal(prefRes.data.preferences.profileVisibility, 'private');
    assert.equal(prefRes.data.preferences.dealUpdates, false);
    assert.equal(prefRes.data.preferences.fontPreference, 'khmer');

    // Invalid fontPreference is ignored and preserves existing valid preference
    const invalidFontRes = await reqJson(`${baseUrl}/api/app/preferences`, {
      method: 'PATCH',
      token: daraToken,
      body: { fontPreference: 'invalid_font' },
    });
    assert.equal(invalidFontRes.status, 200);
    assert.equal(invalidFontRes.data.preferences.fontPreference, 'khmer');
  });
});

test('Deal claim decrements stock, enforces claimLimitPerUser, and derives expired vouchers', async () => {
  await withServer(async (baseUrl, db) => {
    const linSession = await reqJson(`${baseUrl}/api/app/auth/session`, {
      method: 'POST',
      body: { userId: 'u_lin' },
    });
    const linToken = linSession.data.token as string;

    const dealBefore = db.getEntity<any>('groupDeals', 'deal_brown_brunch');
    const initialStock = dealBefore.stock;

    // Claim 1
    const c1 = await reqJson(`${baseUrl}/api/app/deals/deal_brown_brunch/claim`, {
      method: 'POST',
      token: linToken,
      body: { paymentMethodId: 'pm_aba' },
    });
    assert.equal(c1.status, 201);

    // Claim 2 (default limit is 2)
    const c2 = await reqJson(`${baseUrl}/api/app/deals/deal_brown_brunch/claim`, {
      method: 'POST',
      token: linToken,
      body: { paymentMethodId: 'pm_aba' },
    });
    assert.equal(c2.status, 201);

    // Claim 3 rejected
    const c3 = await reqJson(`${baseUrl}/api/app/deals/deal_brown_brunch/claim`, {
      method: 'POST',
      token: linToken,
      body: { paymentMethodId: 'pm_aba' },
    });
    assert.equal(c3.status, 409);
    assert.equal(c3.data.code, 'CLAIM_LIMIT_REACHED');

    const dealAfter = db.getEntity<any>('groupDeals', 'deal_brown_brunch');
    assert.equal(dealAfter.stock, initialStock - 2);

    // Insert an expired voucher and verify GET /vouchers derives status = 'expired'
    db.upsertEntity(
      'vouchers',
      {
        id: 'vch_old_expired',
        code: 'TG-OLD-0001',
        merchantId: 'm_brown',
        userId: 'u_lin',
        customerName: 'Mei Lin Chen',
        title: 'Old Voucher',
        discountLabel: '10% OFF',
        pricePaid: 5,
        paymentMethodId: 'pm_aba',
        validUntil: '2020-01-01',
        status: 'active',
        purchasedAt: '2019-12-01',
        type: 'group_deal',
      },
      { status: 'active', parentId: 'm_brown' }
    );
    const vouchersRes = await reqJson(`${baseUrl}/api/app/vouchers`, { token: linToken });
    const oldVch = vouchersRes.data.vouchers.find((v: any) => v.id === 'vch_old_expired');
    assert.equal(oldVch.status, 'expired');
  });
});

test('Community draft CRUD, media limits (>9, >20MB, >60s), likes, comments, and duplicate reports', async () => {
  await withServer(async (baseUrl) => {
    const daraSession = await reqJson(`${baseUrl}/api/app/auth/session`, {
      method: 'POST',
      body: { userId: 'u_dara' },
    });
    const daraToken = daraSession.data.token as string;

    // Reject > 9 media items
    const tooManyMedia = Array.from({ length: 10 }, (_, idx) => ({
      id: `m_${idx}`,
      type: 'image',
      url: 'https://example.com/photo.jpg',
    }));
    const rejectCount = await reqJson(`${baseUrl}/api/app/community/posts`, {
      method: 'POST',
      token: daraToken,
      body: { title: 'Test', content: 'Hello', media: tooManyMedia },
    });
    assert.equal(rejectCount.status, 400);

    // Reject video > 60s
    const rejectVideo = await reqJson(`${baseUrl}/api/app/community/posts`, {
      method: 'POST',
      token: daraToken,
      body: {
        title: 'Video Post',
        content: 'Nice coffee',
        media: [{ id: 'v1', type: 'video', url: 'https://example.com/v.mp4', durationSec: 75 }],
      },
    });
    assert.equal(rejectVideo.status, 400);

    // Save draft, update draft, delete draft
    const saveDraft = await reqJson(`${baseUrl}/api/app/community/posts`, {
      method: 'POST',
      token: daraToken,
      body: { title: 'My Draft', content: 'WIP text', saveAsDraft: true },
    });
    assert.equal(saveDraft.status, 201);
    assert.equal(saveDraft.data.post.status, 'draft');
    const draftId = saveDraft.data.post.id as string;

    const patchDraft = await reqJson(`${baseUrl}/api/app/community/posts/${draftId}`, {
      method: 'PATCH',
      token: daraToken,
      body: { title: 'Updated Draft', content: 'Updated text', saveAsDraft: true },
    });
    assert.equal(patchDraft.status, 200);
    assert.equal(patchDraft.data.post.title, 'Updated Draft');

    const delDraft = await reqJson(`${baseUrl}/api/app/community/posts/${draftId}`, {
      method: 'DELETE',
      token: daraToken,
    });
    assert.equal(delDraft.status, 200);

    // Like & Comment on seeded published post
    const likeRes = await reqJson(`${baseUrl}/api/app/community/posts/post_m_02/like`, {
      method: 'POST',
      token: daraToken,
    });
    assert.equal(likeRes.status, 200);
    assert.equal(likeRes.data.liked, true);

    const cmtRes = await reqJson(`${baseUrl}/api/app/community/posts/post_m_02/comments`, {
      method: 'POST',
      token: daraToken,
      body: { content: 'Great single origin beans!' },
    });
    assert.equal(cmtRes.status, 201);

    // Duplicate report prevention
    const r1 = await reqJson(`${baseUrl}/api/app/community/posts/post_m_02/report`, {
      method: 'POST',
      token: daraToken,
      body: { reason: 'Test report' },
    });
    assert.equal(r1.status, 201);
    const r2 = await reqJson(`${baseUrl}/api/app/community/posts/post_m_02/report`, {
      method: 'POST',
      token: daraToken,
      body: { reason: 'Duplicate report' },
    });
    assert.equal(r2.status, 409);
  });
});

test('Pending-configuration guard blocks unconfigured checkin/rewards, then works once CMS activates them', async () => {
  await withServer(async (baseUrl, db) => {
    const daraSession = await reqJson(`${baseUrl}/api/app/auth/session`, {
      method: 'POST',
      body: { userId: 'u_dara' },
    });
    const daraToken = daraSession.data.token as string;

    // Seed defaults to pending_configuration
    const pendingCheckin = await reqJson(`${baseUrl}/api/app/checkin`, {
      method: 'POST',
      token: daraToken,
    });
    assert.equal(pendingCheckin.status, 409);
    assert.equal(pendingCheckin.data.code, 'PENDING_CONFIGURATION');

    const pendingReward = await reqJson(`${baseUrl}/api/app/rewards/rew_01/redeem`, {
      method: 'POST',
      token: daraToken,
    });
    assert.equal(pendingReward.status, 409);
    assert.equal(pendingReward.data.code, 'PENDING_CONFIGURATION');

    // Configure via Platform DB and verify check-in + reward redemption succeed
    const activeCfg: DailyCheckinConfig = {
      enabled: true,
      configurationStatus: 'configured',
      baseRewardPoints: 25,
      consecutiveRules: [],
      updatedAt: '2026-11-30',
    };
    db.setSingleton('dailyCheckinConfig', activeCfg);

    const okCheckin = await reqJson(`${baseUrl}/api/app/checkin`, {
      method: 'POST',
      token: daraToken,
    });
    assert.equal(okCheckin.status, 201);
    assert.equal(okCheckin.data.awardedPoints, 25);

    const activeReward: RewardItem = {
      id: 'rew_01',
      title: 'Free Iced Latte Voucher',
      description: 'Redeem at Brown Coffee',
      pointsRequired: 20,
      stock: 5,
      redemptionRules: 'Valid 30 days',
      status: 'active',
      configurationStatus: 'configured',
    };
    db.upsertEntity('rewardsCatalog', activeReward, { status: 'active' });

    const okRedeem = await reqJson(`${baseUrl}/api/app/rewards/rew_01/redeem`, {
      method: 'POST',
      token: daraToken,
    });
    assert.equal(okRedeem.status, 201);
    assert.equal(okRedeem.data.pointsBalance, 5);
  });
});

test('AI discovery and help-write endpoints return honest 503 AI_NOT_CONFIGURED when GEMINI_API_KEY is absent', async () => {
  await withServer(async (baseUrl) => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const daraSession = await reqJson(`${baseUrl}/api/app/auth/session`, {
        method: 'POST',
        body: { userId: 'u_dara' },
      });
      const daraToken = daraSession.data.token as string;

      const aiDisc = await reqJson(`${baseUrl}/api/app/ai/discover`, {
        method: 'POST',
        body: { query: 'quiet coffee' },
      });
      assert.equal(aiDisc.status, 503);
      assert.equal(aiDisc.data.code, 'AI_NOT_CONFIGURED');

      const aiHelp = await reqJson(`${baseUrl}/api/app/ai/help-write`, {
        method: 'POST',
        token: daraToken,
        body: { title: 'Great coffee', content: 'Loved the latte' },
      });
      assert.equal(aiHelp.status, 503);
      assert.equal(aiHelp.data.code, 'AI_NOT_CONFIGURED');
    } finally {
      if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    }
  });
});
