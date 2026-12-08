import mongoose from 'mongoose';
import { Customer, ICustomer, SegmentCode } from '../models/Customer.ts';
import { CustomerSegment } from '../models/CustomerSegment.ts';

export interface SegmentDefinition {
  code: SegmentCode;
  name: string;
  description: string;
  criteriaSummary: string;
  suggestedCampaignAngle: string;
}

export const SEGMENT_DEFINITIONS: Record<SegmentCode, SegmentDefinition> = {
  high_value: {
    code: 'high_value',
    name: 'High-Value Customers',
    description: 'Customers whose cumulative spend places them in your top revenue tier with repeat orders.',
    criteriaSummary: '2+ purchases and total spend at or above the high-value threshold (top 20% or >= 250).',
    suggestedCampaignAngle: 'VIP early access, curated premium bundles, and personal thank-you notes.',
  },
  loyal: {
    code: 'loyal',
    name: 'Loyal Customers',
    description: 'Frequent repeat buyers who have purchased recently and consistently.',
    criteriaSummary: '4+ purchases with last purchase within the past 90 days.',
    suggestedCampaignAngle: 'Loyalty perks, referral rewards, and milestone appreciation offers.',
  },
  returning: {
    code: 'returning',
    name: 'Returning Customers',
    description: 'Repeat buyers building a habit with your business.',
    criteriaSummary: '2 to 3 purchases with activity within the past 90 days.',
    suggestedCampaignAngle: 'Cross-sell complementary items and repeat-purchase incentives.',
  },
  new: {
    code: 'new',
    name: 'New Customers',
    description: 'Recent first-time buyers within the past 45 days.',
    criteriaSummary: '1 recorded purchase within the past 45 days.',
    suggestedCampaignAngle: 'Welcome follow-up, product care tips, and second-visit incentive.',
  },
  inactive: {
    code: 'inactive',
    name: 'Inactive Customers',
    description: 'Past buyers who have not returned in over 90 days.',
    criteriaSummary: '1+ past purchases, with last purchase more than 90 days ago.',
    suggestedCampaignAngle: 'Win-back announcement featuring new arrivals or a limited-time return offer.',
  },
  price_sensitive: {
    code: 'price_sensitive',
    name: 'Price-Sensitive Customers',
    description: 'Repeat shoppers whose recorded history is heavily driven by discounted items.',
    criteriaSummary: '2+ purchases where more than half of recorded orders used a discount.',
    suggestedCampaignAngle: 'Value bundles, seasonal markdown alerts, and flash weekend deals.',
  },
  potential: {
    code: 'potential',
    name: 'Potential Customers',
    description: 'Contacts or inquiries captured in your database with no completed purchase yet.',
    criteriaSummary: '0 recorded purchases (or single older inquiry without repeat activity).',
    suggestedCampaignAngle: 'First-purchase welcome offer, social proof, and low-risk starter bundles.',
  },
};

export function classifyCustomerRuleBased(
  customer: Pick<
    ICustomer,
    'purchaseCount' | 'totalSpending' | 'lastPurchaseDate' | 'purchaseHistory'
  >,
  highValueThreshold: number,
  now = new Date()
): { segmentCode: SegmentCode; reason: string } {
  const count = customer.purchaseCount || 0;
  const spend = customer.totalSpending || 0;
  const lastDate = customer.lastPurchaseDate ? new Date(customer.lastPurchaseDate) : null;
  const daysSinceLast = lastDate
    ? Math.floor((now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24))
    : null;

  const history = customer.purchaseHistory || [];
  const discountedCount = history.filter((h) => h.discounted).length;
  const discountRatio = history.length > 0 ? discountedCount / history.length : 0;

  if (count === 0) {
    return {
      segmentCode: 'potential',
      reason: '0 recorded purchases; tracked as an interested lead or contact.',
    };
  }

  if (daysSinceLast !== null && daysSinceLast > 90) {
    return {
      segmentCode: 'inactive',
      reason: `${count} past purchase(s) totaling ${spend.toFixed(2)}, but no purchase in ${daysSinceLast} days (>90 days).`,
    };
  }

  if (count >= 2 && spend >= highValueThreshold) {
    return {
      segmentCode: 'high_value',
      reason: `${count} purchases totaling ${spend.toFixed(2)} (meets high-value threshold of ${highValueThreshold.toFixed(2)}).`,
    };
  }

  if (count >= 2 && history.length >= 2 && discountRatio > 0.5) {
    return {
      segmentCode: 'price_sensitive',
      reason: `${discountedCount} of ${history.length} recorded purchases used discounts (${Math.round(discountRatio * 100)}%).`,
    };
  }

  if (count >= 4) {
    return {
      segmentCode: 'loyal',
      reason: `${count} recorded purchases with recent activity (${daysSinceLast ?? 0} days ago).`,
    };
  }

  if (count >= 2) {
    return {
      segmentCode: 'returning',
      reason: `${count} purchases totaling ${spend.toFixed(2)} with recent activity (${daysSinceLast ?? 0} days ago).`,
    };
  }

  if (count === 1 && (daysSinceLast === null || daysSinceLast <= 45)) {
    return {
      segmentCode: 'new',
      reason: `1 first purchase recorded ${daysSinceLast ?? 0} day(s) ago.`,
    };
  }

  return {
    segmentCode: 'potential',
    reason: `1 older purchase (${daysSinceLast ?? 0} days ago); candidate for follow-up conversion.`,
  };
}

export function computeHighValueThreshold(spends: number[]): number {
  const positive = spends.filter((s) => s > 0).sort((a, b) => b - a);
  if (positive.length < 3) {
    return 250;
  }
  const top20Index = Math.max(0, Math.floor(positive.length * 0.2) - 1);
  return Math.max(250, positive[top20Index]);
}

export async function recomputeSegmentsForBusiness(businessId: string) {
  const bId = new mongoose.Types.ObjectId(businessId);
  const now = new Date();
  const defs = Object.values(SEGMENT_DEFINITIONS);

  const [customers, upsertedDocs] = await Promise.all([
    Customer.find({ businessId: bId })
      .select('_id purchaseCount totalSpending lastPurchaseDate purchaseHistory')
      .lean(),
    Promise.all(
      defs.map((def) =>
        CustomerSegment.findOneAndUpdate(
          { businessId: bId, code: def.code },
          {
            $set: {
              name: def.name,
              description: def.description,
              criteriaSummary: def.criteriaSummary,
              suggestedCampaignAngle: def.suggestedCampaignAngle,
              customerCount: 0,
              totalRevenue: 0,
              averageSpend: 0,
              lastComputedAt: now,
            },
          },
          { upsert: true, returnDocument: 'after' }
        )
      )
    ),
  ]);

  const highValueThreshold = computeHighValueThreshold(
    customers.map((c) => c.totalSpending || 0)
  );

  const segmentDocs = new Map<SegmentCode, mongoose.Types.ObjectId>(
    defs.map((def, idx) => [def.code, upsertedDocs[idx]._id])
  );

  const stats: Record<SegmentCode, { count: number; revenue: number }> = {
    high_value: { count: 0, revenue: 0 },
    loyal: { count: 0, revenue: 0 },
    returning: { count: 0, revenue: 0 },
    new: { count: 0, revenue: 0 },
    inactive: { count: 0, revenue: 0 },
    potential: { count: 0, revenue: 0 },
    price_sensitive: { count: 0, revenue: 0 },
  };

  const customerOps = [];
  for (const customer of customers) {
    const result = classifyCustomerRuleBased(customer, highValueThreshold, now);
    const segId = segmentDocs.get(result.segmentCode) || null;
    customerOps.push({
      updateOne: {
        filter: { _id: customer._id },
        update: {
          $set: {
            segmentCode: result.segmentCode,
            segmentReason: result.reason,
            segmentId: segId,
          },
        },
      },
    });

    stats[result.segmentCode].count += 1;
    stats[result.segmentCode].revenue += customer.totalSpending || 0;
  }

  if (customerOps.length > 0) {
    await Customer.bulkWrite(customerOps, { ordered: false });
  }

  const completedAt = new Date();
  const segmentOps = (
    Object.entries(stats) as Array<[SegmentCode, { count: number; revenue: number }]>
  ).map(([code, bucket]) => ({
    updateOne: {
      filter: { businessId: bId, code },
      update: {
        $set: {
          customerCount: bucket.count,
          totalRevenue: Number(bucket.revenue.toFixed(2)),
          averageSpend:
            bucket.count > 0 ? Number((bucket.revenue / bucket.count).toFixed(2)) : 0,
          lastComputedAt: completedAt,
        },
      },
    },
  }));

  if (segmentOps.length > 0) {
    await CustomerSegment.bulkWrite(segmentOps, { ordered: false });
  }

  return CustomerSegment.find({ businessId: bId }).sort({ customerCount: -1, name: 1 }).lean();
}
