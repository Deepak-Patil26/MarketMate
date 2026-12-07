import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import request from 'supertest';
import { connectDatabase, disconnectDatabase } from '../server/config/db.ts';
import { createApp } from '../server/app.ts';
import {
  setAIProviderForTesting,
  resetAIProvider,
  AIProvider,
} from '../server/services/aiProvider.ts';
import { classifyCustomerRuleBased } from '../server/services/segmentationService.ts';
import { validateOfferCalculation } from '../server/services/offerService.ts';
import { Subscription } from '../server/models/Subscription.ts';

const mockAIProvider: AIProvider = {
  async generateMarketingContent(input) {
    return {
      variations: [
        {
          title: 'Warm Neighborhood Invite',
          body: `Visit ${input.businessName} for ${input.productName || 'our latest specials'}.`,
          hashtags: ['#LocalFavorites', '#SmallBusiness'],
          cta: 'Stop by today',
        },
      ],
      modelUsed: 'mock-gemini-provider',
    };
  },
  async generateCampaignPlan(input) {
    return {
      strategy: `Focus ${input.campaignName} on local repeat buyers.`,
      audienceRecommendation: input.targetAudience,
      suggestedPlatforms: input.platforms,
      contentIdeas: [
        {
          platform: input.platforms[0] || 'Instagram',
          hook: 'Fresh this weekend',
          caption: `Enjoy ${input.campaignName}`,
          cta: 'Visit in store',
        },
      ],
      postingSchedule: [
        { dayOrWindow: 'Day 1', platform: 'Instagram', action: 'Launch announcement' },
      ],
      budgetAllocation: [
        {
          channel: input.platforms[0] || 'Instagram',
          percentage: 100,
          amount: input.budget,
          rationale: 'Primary local discovery channel',
        },
      ],
      expectedKpis: [{ metric: 'CTR', target: '3% (estimate)', note: 'Planning benchmark' }],
      cta: 'Claim your bundle in-store',
      executionSteps: ['Publish launch post', 'Track clicks and conversions'],
      modelUsed: 'mock-gemini-provider',
    };
  },
  async generateOfferRecommendations() {
    return {
      offers: [
        {
          title: 'Safe Loyalty 15% Off',
          offerType: 'loyalty_reward',
          description: 'Reward repeat buyers while protecting margin.',
          discountType: 'percentage',
          discountValue: 15,
          suggestedDiscountLabel: '15% off',
          reason: 'Fits safely within profit margin limits.',
          estimatedImpact: 'Estimated +12% repeat visits (not guaranteed).',
        },
        {
          title: 'Excessive Loss-Making 80% Off',
          offerType: 'percentage_discount',
          description: 'Should be rejected by offer guardrails.',
          discountType: 'percentage',
          discountValue: 80,
          suggestedDiscountLabel: '80% off',
          reason: 'Test guardrail rejection.',
          estimatedImpact: 'N/A',
        },
      ],
      modelUsed: 'mock-gemini-provider',
    };
  },
  async analyzeCampaignPerformance() {
    return {
      title: 'Weekend Campaign Diagnostic',
      summary: 'Instagram drove strong impressions and conversions.',
      strengths: ['High conversion efficiency on Instagram'],
      weaknesses: ['Single-channel concentration'],
      underperformingPlatforms: [],
      audienceInsights: ['Local buyers respond well to morning bundles'],
      contentSuggestions: ['Test a short customer testimonial reel'],
      budgetOptimization: ['Keep 70% on top converting channel'],
      nextSteps: ['Launch follow-up weekend bundle'],
      alternativeContent: [
        {
          platform: 'WhatsApp',
          headline: 'Morning Combo',
          body: 'Grab your morning pastry + coffee combo.',
          cta: 'Reply to reserve',
        },
      ],
      futureCampaigns: [
        {
          name: 'VIP Loyalty Follow-up',
          objective: 'Increase customer retention',
          campaignType: 'Customer retention campaign',
          platforms: ['WhatsApp', 'Instagram'],
          rationale: 'Build on strong initial conversions.',
        },
      ],
      modelUsed: 'mock-gemini-provider',
    };
  },
};

describe('MarketMate AI Backend & Business Logic Suite', () => {
  let app: ReturnType<typeof createApp>;
  let ownerAToken = '';
  let ownerBToken = '';
  let adminToken = '';
  let productAId = '';
  let campaignAId = '';
  let insightId = '';

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await connectDatabase();
    setAIProviderForTesting(mockAIProvider);
    app = createApp();
  });

  afterAll(async () => {
    resetAIProvider();
    await disconnectDatabase();
  });

  describe('Pure Business Logic Unit Tests', () => {
    it('classifies customers with explainable rule-based segmentation', () => {
      const now = new Date('2026-12-01T00:00:00Z');
      expect(
        classifyCustomerRuleBased(
          { purchaseCount: 0, totalSpending: 0, lastPurchaseDate: null, purchaseHistory: [] },
          250,
          now
        ).segmentCode
      ).toBe('potential');

      expect(
        classifyCustomerRuleBased(
          {
            purchaseCount: 1,
            totalSpending: 35,
            lastPurchaseDate: new Date('2026-11-20T00:00:00Z'),
            purchaseHistory: [],
          },
          250,
          now
        ).segmentCode
      ).toBe('new');

      expect(
        classifyCustomerRuleBased(
          {
            purchaseCount: 5,
            totalSpending: 600,
            lastPurchaseDate: new Date('2026-11-25T00:00:00Z'),
            purchaseHistory: [],
          },
          250,
          now
        ).segmentCode
      ).toBe('high_value');

      expect(
        classifyCustomerRuleBased(
          {
            purchaseCount: 2,
            totalSpending: 120,
            lastPurchaseDate: new Date('2026-06-01T00:00:00Z'),
            purchaseHistory: [],
          },
          250,
          now
        ).segmentCode
      ).toBe('inactive');
    });

    it('enforces offer margin and discount guardrails', () => {
      const valid = validateOfferCalculation({
        basePrice: 100,
        discountType: 'percentage',
        discountValue: 15,
        maxDiscountPercent: 40,
        profitMarginPercent: 30,
      });
      expect(valid.discountedPrice).toBe(85);
      expect(valid.remainingMarginPercent).toBeGreaterThan(0);

      expect(() =>
        validateOfferCalculation({
          basePrice: 100,
          discountType: 'percentage',
          discountValue: 45,
          maxDiscountPercent: 40,
          profitMarginPercent: 50,
        })
      ).toThrow();

      expect(() =>
        validateOfferCalculation({
          basePrice: 100,
          discountType: 'percentage',
          discountValue: 35,
          maxDiscountPercent: 50,
          profitMarginPercent: 20,
        })
      ).toThrow();

      expect(() =>
        validateOfferCalculation({
          basePrice: 50,
          discountType: 'fixed',
          discountValue: 55,
          maxDiscountPercent: 50,
          profitMarginPercent: null,
        })
      ).toThrow();
    });
  });

  describe('Authentication, RBAC & Cross-Business Isolation', () => {
    it('returns health check', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.data.database).toBe('connected');
      expect(res.body.data.databaseMode).toBeTruthy();
    });

    it('registers owner A and ignores client-supplied role injection', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Baker',
        email: 'alice@bakery.test',
        password: 'Password123!',
        role: 'admin',
      });
      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('owner');
      ownerAToken = res.body.data.accessToken;
    });

    it('registers owner B and blocks access before business creation', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Bob Florist',
        email: 'bob@florist.test',
        password: 'Password123!',
      });
      expect(res.status).toBe(201);
      ownerBToken = res.body.data.accessToken;

      const blocked = await request(app)
        .get('/api/products')
        .set('Authorization', `Bearer ${ownerBToken}`);
      expect(blocked.status).toBe(403);
    });

    it('claims initial platform admin once and enforces RBAC', async () => {
      const claim = await request(app).post('/api/auth/admin/claim').send({
        name: 'Root Admin',
        email: 'admin@marketmate.test',
        password: 'AdminPassword123!',
      });
      expect(claim.status).toBe(201);
      expect(claim.body.data.user.role).toBe('admin');
      adminToken = claim.body.data.accessToken;

      // Second claim must fail
      const secondClaim = await request(app).post('/api/auth/admin/claim').send({
        name: 'Attacker',
        email: 'attacker@marketmate.test',
        password: 'Password123!',
      });
      expect(secondClaim.status).toBe(403);

      // Owner cannot access admin routes
      const ownerBlocked = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${ownerAToken}`);
      expect(ownerBlocked.status).toBe(403);
    });
  });

  describe('End-to-End Business Workflow & Data Isolation', () => {
    it('creates business profiles for Owner A and Owner B', async () => {
      const resA = await request(app)
        .post('/api/businesses')
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({
          name: 'Sunrise Bakery',
          category: 'Cafe',
          description: 'Artisanal sourdough and specialty espresso cafe.',
          location: 'Austin, TX',
          contactNumber: '555-0100',
          email: 'hello@sunrise.test',
          targetAudience: 'Local coffee lovers',
          businessSize: '2-10 employees',
          monthlyBudget: 400,
          preferredLanguage: 'English',
          currency: 'USD',
          operatingHours: '7am - 5pm',
          maxDiscountPercent: 30,
        });
      expect(resA.status).toBe(201);

      const resB = await request(app)
        .post('/api/businesses')
        .set('Authorization', `Bearer ${ownerBToken}`)
        .send({
          name: 'Petals Shop',
          category: 'Retail shop',
          description: 'Fresh seasonal bouquets and plant gifts.',
          location: 'Denver, CO',
          contactNumber: '555-0200',
          email: 'hello@petals.test',
          targetAudience: 'Gift buyers',
          businessSize: 'Solo',
          monthlyBudget: 200,
          preferredLanguage: 'English',
          currency: 'USD',
          operatingHours: '9am - 6pm',
          maxDiscountPercent: 25,
        });
      expect(resB.status).toBe(201);
    });

    it('creates product for Owner A, validates negative pricing, and isolates from Owner B', async () => {
      const invalid = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({
          name: 'Bad Item',
          description: 'Invalid negative price',
          category: 'Coffee',
          price: -5,
        });
      expect(invalid.status).toBe(400);

      const valid = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({
          name: 'Espresso Roast Bag',
          description: '250g whole bean single-origin espresso.',
          category: 'Coffee',
          price: 18,
          originalPrice: 22,
          profitMargin: 45,
        });
      expect(valid.status).toBe(201);
      productAId = valid.body.data.product._id;

      // Owner B cannot delete Owner A's product
      const crossDelete = await request(app)
        .delete(`/api/products/${productAId}`)
        .set('Authorization', `Bearer ${ownerBToken}`);
      expect(crossDelete.status).toBe(404);
    });

    it('generates AI content and saves to Content Library', async () => {
      const gen = await request(app)
        .post('/api/content/generate')
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({
          productId: productAId,
          platform: 'Instagram',
          contentType: 'Social media captions',
          tone: 'Friendly',
          language: 'English',
          objective: 'Promote morning roast',
          targetAudience: 'Coffee commuters',
        });
      expect(gen.status).toBe(201);
      expect(gen.body.data.content.variations.length).toBeGreaterThan(0);

      const contentId = gen.body.data.content._id;
      const save = await request(app)
        .patch(`/api/content/${contentId}`)
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({ isSaved: true });
      expect(save.status).toBe(200);
      expect(save.body.data.content.isSaved).toBe(true);
    });

    it('creates campaign with AI plan, activates it, and enforces isolation', async () => {
      const res = await request(app)
        .post('/api/campaigns')
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({
          name: 'Morning Espresso Launch',
          objective: 'Increase sales',
          campaignType: 'Product launch',
          productId: productAId,
          targetAudience: 'Neighborhood commuters',
          platforms: ['Instagram', 'WhatsApp'],
          budget: 120,
          startDate: '2026-12-01',
          endDate: '2026-12-15',
          tone: 'Friendly',
          generateWithAi: true,
        });
      expect(res.status).toBe(201);
      campaignAId = res.body.data.campaign._id;
      expect(res.body.data.campaign.aiPlan.strategy).toContain('Morning Espresso Launch');

      const activate = await request(app)
        .patch(`/api/campaigns/${campaignAId}/status`)
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({ status: 'active' });
      expect(activate.status).toBe(200);
      expect(activate.body.data.campaign.status).toBe('active');

      // Owner B cannot view Owner A's campaign
      const crossView = await request(app)
        .get(`/api/campaigns/${campaignAId}`)
        .set('Authorization', `Bearer ${ownerBToken}`);
      expect(crossView.status).toBe(404);
    });

    it('imports customers via CSV and computes segments', async () => {
      const csv = [
        'name,email,phone,location,totalSpending,purchaseCount,lastPurchaseDate,source,consentMarketing',
        'Elena Gomez,elena@test.com,555-1111,Downtown,420,5,2026-11-28,Walk-in,true',
        'Sam Lee,sam@test.com,555-2222,Midtown,0,0,,Instagram,false',
      ].join('\n');

      const imp = await request(app)
        .post('/api/customers/import-csv')
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({ csvText: csv });
      expect(imp.status).toBe(201);
      expect(imp.body.data.importedCount).toBe(2);

      const segs = await request(app)
        .get('/api/segments')
        .set('Authorization', `Bearer ${ownerAToken}`);
      expect(segs.status).toBe(200);
      expect(segs.body.data.totalCustomers).toBe(2);
    });

    it('filters out unsafe AI offers exceeding guardrails and keeps safe offers', async () => {
      const res = await request(app)
        .post('/api/offers/generate')
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({
          productId: productAId,
          targetSegment: 'Loyal customers',
          objective: 'Increase repeat visits',
          budget: 80,
        });
      expect(res.status).toBe(201);
      expect(res.body.data.offers.length).toBe(1);
      expect(res.body.data.filteredByGuardrails.length).toBe(1);
    });

    it('handles insufficient data in AI Insights, then analyzes real recorded metrics and applies to draft', async () => {
      // Insufficient data first
      const emptyInsight = await request(app)
        .post('/api/insights/analyze')
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({});
      expect(emptyInsight.status).toBe(201);
      expect(emptyInsight.body.data.recommendation.dataSufficient).toBe(false);

      // Record real campaign metric
      const logRes = await request(app)
        .post('/api/analytics/metrics')
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({
          campaignId: campaignAId,
          platform: 'Instagram',
          date: '2026-12-03',
          impressions: 2000,
          clicks: 120,
          conversions: 15,
          engagement: 180,
          spend: 50,
          revenue: 270,
          source: 'manual',
        });
      expect(logRes.status).toBe(201);

      // Verify analytics aggregation
      const summary = await request(app)
        .get('/api/analytics/summary')
        .set('Authorization', `Bearer ${ownerAToken}`);
      expect(summary.status).toBe(200);
      expect(summary.body.data.kpis.ctr).toBe(6);
      expect(summary.body.data.kpis.roas).toBe(5.4);

      // Run AI Insights now that real metrics exist
      const insight = await request(app)
        .post('/api/insights/analyze')
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({ campaignId: campaignAId });
      expect(insight.status).toBe(201);
      expect(insight.body.data.recommendation.dataSufficient).toBe(true);
      insightId = insight.body.data.recommendation._id;

      // Apply insight to new campaign draft
      const apply = await request(app)
        .post(`/api/insights/${insightId}/apply`)
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({ futureCampaignIndex: 0 });
      expect(apply.status).toBe(201);
      expect(apply.body.data.campaign.status).toBe('draft');
    });

    it('allows platform admin to view platform stats and businesses', async () => {
      const stats = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(stats.status).toBe(200);
      expect(stats.body.data.stats.totalBusinesses).toBe(2);
    });

    it('rotates refresh tokens, detects token reuse, and clears session on logout', async () => {
      const agent = request.agent(app);
      const login = await agent.post('/api/auth/login').send({
        email: 'alice@bakery.test',
        password: 'Password123!',
      });
      expect(login.status).toBe(200);
      const initialSetCookie = login.headers['set-cookie'];
      expect(initialSetCookie).toBeDefined();
      const oldCookieHeader = Array.isArray(initialSetCookie)
        ? initialSetCookie[0].split(';')[0]
        : String(initialSetCookie).split(';')[0];

      // Rotate token once via agent
      const rotated = await agent.post('/api/auth/refresh').send({});
      expect(rotated.status).toBe(200);
      expect(rotated.body.data.accessToken).toBeTruthy();

      // Replaying the old revoked refresh cookie must trigger reuse detection (401 TOKEN_REUSED)
      const replay = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', oldCookieHeader)
        .send({});
      expect(replay.status).toBe(401);
      expect(replay.body.error.code).toBe('TOKEN_REUSED');

      // Logout revokes current session
      const logout = await agent.post('/api/auth/logout').send({});
      expect(logout.status).toBe(200);
    });

    it('reports honest SMTP configuration status on forgot-password and rejects invalid reset token', async () => {
      const forgot = await request(app).post('/api/auth/forgot-password').send({
        email: 'alice@bakery.test',
      });
      expect(forgot.status).toBe(200);
      expect(forgot.body.data.emailDeliveryConfigured).toBe(false);

      const badReset = await request(app).post('/api/auth/reset-password').send({
        token: '0123456789abcdef0123456789abcdef',
        newPassword: 'NewPassword123!',
      });
      expect(badReset.status).toBe(400);
      expect(badReset.body.error.code).toBe('INVALID_RESET_TOKEN');
    });

    it('exports customer CSV, isolates customer deletion across businesses, and deletes permanently', async () => {
      const list = await request(app)
        .get('/api/customers')
        .set('Authorization', `Bearer ${ownerAToken}`);
      expect(list.status).toBe(200);
      const customerId = list.body.data.items[0]._id;

      const exportRes = await request(app)
        .get('/api/customers/export')
        .set('Authorization', `Bearer ${ownerAToken}`);
      expect(exportRes.status).toBe(200);
      expect(exportRes.headers['content-type']).toContain('text/csv');
      expect(exportRes.text).toContain('Elena Gomez');

      // Owner B cannot delete Owner A's customer
      const crossDelete = await request(app)
        .delete(`/api/customers/${customerId}`)
        .set('Authorization', `Bearer ${ownerBToken}`);
      expect(crossDelete.status).toBe(404);

      // Owner A permanently deletes customer
      const del = await request(app)
        .delete(`/api/customers/${customerId}`)
        .set('Authorization', `Bearer ${ownerAToken}`);
      expect(del.status).toBe(200);

      const afterList = await request(app)
        .get('/api/customers')
        .set('Authorization', `Bearer ${ownerAToken}`);
      expect(afterList.body.data.pagination.total).toBe(1);
    });

    it('propagates real AI service errors without fabricating fake AI content', async () => {
      setAIProviderForTesting({
        ...mockAIProvider,
        async generateMarketingContent() {
          throw new Error('Gemini API quota exceeded');
        },
      });

      const failed = await request(app)
        .post('/api/content/generate')
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({
          productId: productAId,
          platform: 'Instagram',
          contentType: 'Social media captions',
          tone: 'Friendly',
          language: 'English',
          objective: 'Test failure handling',
          targetAudience: 'Locals',
        });

      expect(failed.status).toBeGreaterThanOrEqual(400);
      expect(failed.body.success).toBe(false);
      setAIProviderForTesting(mockAIProvider);
    });

    it('allows published AI Studio custom-domain and same-host origins without 500 CORS errors', async () => {
      const aiStudioRes = await request(app)
        .get('/api/health')
        .set('Origin', 'https://marketmate-ai-3388.ai.studio');
      expect(aiStudioRes.status).toBe(200);
      expect(aiStudioRes.headers['access-control-allow-origin']).toBe(
        'https://marketmate-ai-3388.ai.studio'
      );

      const sameHostRes = await request(app)
        .get('/api/health')
        .set('Host', 'custom.example.org')
        .set('Origin', 'https://custom.example.org');
      expect(sameHostRes.status).toBe(200);

      const untrustedRes = await request(app)
        .get('/api/health')
        .set('Origin', 'https://untrusted.example.net');
      expect(untrustedRes.status).toBe(403);
      expect(untrustedRes.body.error.code).toBe('CORS_FORBIDDEN');
    });

    it('neutralizes CSV spreadsheet formula payloads on customer export', async () => {
      const created = await request(app)
        .post('/api/customers')
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({
          name: "=CMD|'/C calc'!A0",
          email: 'formula@test.com',
          source: '@evil',
          location: '=SUM(1,2)',
          totalSpending: 10,
          purchaseCount: 1,
          consentMarketing: true,
        });
      expect(created.status).toBe(201);

      const exportRes = await request(app)
        .get('/api/customers/export')
        .set('Authorization', `Bearer ${ownerAToken}`);
      expect(exportRes.status).toBe(200);
      expect(exportRes.text).toContain("'=CMD|'/C calc'!A0");
      expect(exportRes.text).toContain("'@evil");
      expect(exportRes.text).toContain('"\'=SUM(1,2)"');
    });

    it('rejects unsafe javascript/data URLs in product imageUrl and business socialLinks', async () => {
      const badProduct = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({
          name: 'Unsafe Link Item',
          description: 'Item testing URL validation rules',
          category: 'Test',
          price: 12,
          imageUrl: 'javascript:alert(1)',
        });
      expect(badProduct.status).toBe(400);

      const badSocial = await request(app)
        .put('/api/businesses/me')
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({
          socialLinks: {
            instagram: 'javascript:alert(1)',
          },
        });
      expect(badSocial.status).toBe(400);
    });

    it('enforces monthly AI quota limits with 429 AI_QUOTA_LIMIT_REACHED', async () => {
      const meB = await request(app)
        .get('/api/businesses/me')
        .set('Authorization', `Bearer ${ownerBToken}`);
      const businessBId = meB.body.data.business._id;

      await Subscription.updateOne(
        { businessId: businessBId },
        { $set: { aiGenerationsUsed: 25, monthlyAiLimit: 25 } }
      );

      const blocked = await request(app)
        .post('/api/content/generate')
        .set('Authorization', `Bearer ${ownerBToken}`)
        .send({
          platform: 'Instagram',
          contentType: 'Social media captions',
          tone: 'Friendly',
          language: 'English',
          objective: 'Test quota cap',
          targetAudience: 'Local shoppers',
        });

      expect(blocked.status).toBe(429);
      expect(blocked.body.error.code).toBe('AI_QUOTA_LIMIT_REACHED');
    });

    it('blocks cross-site cookie refresh requests and rejects NoSQL operator injection', async () => {
      const corsBlocked = await request(app)
        .post('/api/auth/refresh')
        .set('Origin', 'https://attacker.example.com')
        .send({});
      expect(corsBlocked.status).toBe(403);
      expect(corsBlocked.body.error.code).toBe('CORS_FORBIDDEN');

      const csrfBlocked = await request(app)
        .post('/api/auth/refresh')
        .set('Sec-Fetch-Site', 'cross-site')
        .send({});
      expect(csrfBlocked.status).toBe(403);
      expect(csrfBlocked.body.error.code).toBe('CSRF_BLOCKED');

      const nosqlBlocked = await request(app)
        .post('/api/auth/login')
        .send({
          email: { $gt: '' },
          password: 'Password123!',
        });
      expect(nosqlBlocked.status).toBe(400);
      expect(nosqlBlocked.body.error.code).toBe('UNSAFE_INPUT');
    });
  });
});
