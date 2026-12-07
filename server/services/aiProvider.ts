import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import { env } from '../config/env.ts';
import { AppError } from '../middleware/errorHandler.ts';

export interface ContentGenerationInput {
  businessName: string;
  businessCategory: string;
  businessDescription: string;
  productName?: string;
  productDescription?: string;
  targetAudience: string;
  objective: string;
  platform: string;
  contentType: string;
  tone: string;
  language: string;
  promotionalOffer?: string;
  additionalInstructions?: string;
}

export interface GeneratedContentOutput {
  variations: Array<{
    title: string;
    body: string;
    hashtags: string[];
    cta: string;
  }>;
  modelUsed: string;
}

export interface CampaignPlanInput {
  businessName: string;
  businessCategory: string;
  currency: string;
  campaignName: string;
  objective: string;
  campaignType: string;
  productName?: string;
  productDescription?: string;
  productPrice?: number;
  targetAudience: string;
  platforms: string[];
  budget: number;
  startDate: string;
  endDate: string;
  tone: string;
  additionalInstructions?: string;
}

export interface GeneratedCampaignPlanOutput {
  strategy: string;
  audienceRecommendation: string;
  suggestedPlatforms: string[];
  contentIdeas: Array<{
    platform: string;
    hook: string;
    caption: string;
    cta: string;
  }>;
  postingSchedule: Array<{
    dayOrWindow: string;
    platform: string;
    action: string;
  }>;
  budgetAllocation: Array<{
    channel: string;
    percentage: number;
    amount: number;
    rationale: string;
  }>;
  expectedKpis: Array<{
    metric: string;
    target: string;
    note: string;
  }>;
  cta: string;
  executionSteps: string[];
  modelUsed: string;
}

export interface OfferRecommendationInput {
  businessName: string;
  businessCategory: string;
  currency: string;
  productName: string;
  productPrice: number;
  originalPrice?: number | null;
  profitMarginPercent?: number | null;
  maxDiscountPercent: number;
  targetSegment: string;
  objective: string;
  budget: number;
}

export interface GeneratedOfferOutput {
  offers: Array<{
    title: string;
    offerType:
      | 'percentage_discount'
      | 'fixed_discount'
      | 'bogo'
      | 'bundle'
      | 'limited_time'
      | 'festival'
      | 'loyalty_reward'
      | 'first_purchase'
      | 'repeat_purchase';
    description: string;
    discountType: 'percentage' | 'fixed' | 'bundle_perk';
    discountValue: number;
    suggestedDiscountLabel: string;
    reason: string;
    estimatedImpact: string;
  }>;
  modelUsed: string;
}

export interface CampaignAnalysisInput {
  businessName: string;
  businessCategory: string;
  currency: string;
  campaignSummary: string;
  metricsSummary: string;
  platformBreakdown: string;
  hasSufficientData: boolean;
}

export interface GeneratedAnalysisOutput {
  title: string;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  underperformingPlatforms: Array<{
    platform: string;
    observation: string;
    recommendation: string;
  }>;
  audienceInsights: string[];
  contentSuggestions: string[];
  budgetOptimization: string[];
  nextSteps: string[];
  alternativeContent: Array<{
    platform: string;
    headline: string;
    body: string;
    cta: string;
  }>;
  futureCampaigns: Array<{
    name: string;
    objective: string;
    campaignType: string;
    platforms: string[];
    rationale: string;
  }>;
  modelUsed: string;
}

export interface AIProvider {
  generateMarketingContent(input: ContentGenerationInput): Promise<GeneratedContentOutput>;
  generateCampaignPlan(input: CampaignPlanInput): Promise<GeneratedCampaignPlanOutput>;
  generateOfferRecommendations(input: OfferRecommendationInput): Promise<GeneratedOfferOutput>;
  analyzeCampaignPerformance(input: CampaignAnalysisInput): Promise<GeneratedAnalysisOutput>;
}

const contentResponseSchema = z.object({
  variations: z
    .array(
      z.object({
        title: z.string().min(1),
        body: z.string().min(1),
        hashtags: z.array(z.string()).default([]),
        cta: z.string().min(1),
      })
    )
    .min(1),
});

const campaignPlanResponseSchema = z.object({
  strategy: z.string().min(1),
  audienceRecommendation: z.string().min(1),
  suggestedPlatforms: z.array(z.string()).min(1),
  contentIdeas: z.array(
    z.object({
      platform: z.string(),
      hook: z.string(),
      caption: z.string(),
      cta: z.string(),
    })
  ),
  postingSchedule: z.array(
    z.object({
      dayOrWindow: z.string(),
      platform: z.string(),
      action: z.string(),
    })
  ),
  budgetAllocation: z.array(
    z.object({
      channel: z.string(),
      percentage: z.number(),
      amount: z.number(),
      rationale: z.string(),
    })
  ),
  expectedKpis: z.array(
    z.object({
      metric: z.string(),
      target: z.string(),
      note: z.string(),
    })
  ),
  cta: z.string().min(1),
  executionSteps: z.array(z.string()).min(1),
});

const offerResponseSchema = z.object({
  offers: z
    .array(
      z.object({
        title: z.string().min(1),
        offerType: z.enum([
          'percentage_discount',
          'fixed_discount',
          'bogo',
          'bundle',
          'limited_time',
          'festival',
          'loyalty_reward',
          'first_purchase',
          'repeat_purchase',
        ]),
        description: z.string().min(1),
        discountType: z.enum(['percentage', 'fixed', 'bundle_perk']),
        discountValue: z.number().min(0),
        suggestedDiscountLabel: z.string().min(1),
        reason: z.string().min(1),
        estimatedImpact: z.string().min(1),
      })
    )
    .min(1),
});

const analysisResponseSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  underperformingPlatforms: z.array(
    z.object({
      platform: z.string(),
      observation: z.string(),
      recommendation: z.string(),
    })
  ),
  audienceInsights: z.array(z.string()),
  contentSuggestions: z.array(z.string()),
  budgetOptimization: z.array(z.string()),
  nextSteps: z.array(z.string()),
  alternativeContent: z.array(
    z.object({
      platform: z.string(),
      headline: z.string(),
      body: z.string(),
      cta: z.string(),
    })
  ),
  futureCampaigns: z.array(
    z.object({
      name: z.string(),
      objective: z.string(),
      campaignType: z.string(),
      platforms: z.array(z.string()),
      rationale: z.string(),
    })
  ),
});

const MODEL_NAME = 'gemini-4-hydrogen';

export class GeminiAIProvider implements AIProvider {
  private getClient(): GoogleGenAI {
    const apiKey = process.env.GEMINI_API_KEY || env.geminiApiKey;
    if (!apiKey) {
      throw new AppError(
        'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
        503,
        'AI_NOT_CONFIGURED'
      );
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  private async runWithRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('AI_TIMEOUT')), 30000)
        );
        return await Promise.race([fn(), timeoutPromise]);
      } catch (err) {
        lastError = err;
        const msg = (err as Error)?.message || '';
        const status = (err as { status?: number })?.status;
        if (msg === 'AI_NOT_CONFIGURED') throw err;
        if (status === 400 || status === 401 || status === 403 || status === 404) {
          break;
        }
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 750 * Math.pow(2, attempt)));
        }
      }
    }

    const anyErr = lastError as { status?: number; message?: string };
    if (anyErr?.message === 'AI_TIMEOUT') {
      throw new AppError(
        'The AI service timed out while generating your response. Please try again.',
        504,
        'AI_TIMEOUT'
      );
    }
    if (anyErr?.status === 429) {
      throw new AppError(
        'Gemini API quota or rate limit was reached. Please wait briefly or check your API quota.',
        429,
        'AI_QUOTA_EXCEEDED'
      );
    }
    if (anyErr?.status === 403 || anyErr?.status === 401) {
      throw new AppError(
        'Gemini API authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets.',
        502,
        'AI_AUTH_ERROR'
      );
    }
    if (lastError instanceof AppError) {
      throw lastError;
    }
    throw new AppError(
      `AI generation failed: ${anyErr?.message || 'Unexpected provider error'}`,
      502,
      'AI_PROVIDER_ERROR'
    );
  }

  async generateMarketingContent(input: ContentGenerationInput): Promise<GeneratedContentOutput> {
    return this.runWithRetry(async () => {
      const ai = this.getClient();
      const prompt = [
        `Create 3 distinct, practical marketing content variations for a small business.`,
        `Business Name: ${input.businessName}`,
        `Category: ${input.businessCategory}`,
        `Business Description: ${input.businessDescription}`,
        input.productName ? `Product/Service: ${input.productName}` : '',
        input.productDescription ? `Product Description: ${input.productDescription}` : '',
        `Target Audience: ${input.targetAudience}`,
        `Marketing Objective: ${input.objective}`,
        `Platform: ${input.platform}`,
        `Content Type: ${input.contentType}`,
        `Tone: ${input.tone}`,
        `Output Language: ${input.language}`,
        input.promotionalOffer ? `Promotional Offer: ${input.promotionalOffer}` : '',
        input.additionalInstructions ? `Additional Instructions: ${input.additionalInstructions}` : '',
        `Requirements: Write entirely in ${input.language}. Tailor formatting, length, hashtags, and call-to-action specifically for ${input.platform}. Make it authentic and immediately usable by a non-technical small business owner.`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a practical small-business digital marketing copywriter. Return clean JSON matching the requested schema. Do not invent fake statistics or unverifiable claims.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              variations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    body: { type: Type.STRING },
                    hashtags: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    cta: { type: Type.STRING },
                  },
                  required: ['title', 'body', 'hashtags', 'cta'],
                },
              },
            },
            required: ['variations'],
          },
        },
      });

      const raw = (response.text ?? '').trim();
      const parsed = contentResponseSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) {
        throw new AppError(
          'AI returned an unexpected content format. Please regenerate.',
          502,
          'AI_INVALID_OUTPUT'
        );
      }

      return {
        variations: parsed.data.variations,
        modelUsed: MODEL_NAME,
      };
    });
  }

  async generateCampaignPlan(input: CampaignPlanInput): Promise<GeneratedCampaignPlanOutput> {
    return this.runWithRetry(async () => {
      const ai = this.getClient();
      const prompt = [
        `Design a practical, actionable marketing campaign plan for a small business.`,
        `Business: ${input.businessName} (${input.businessCategory})`,
        `Campaign Name: ${input.campaignName}`,
        `Objective: ${input.objective}`,
        `Campaign Type: ${input.campaignType}`,
        input.productName
          ? `Featured Product/Service: ${input.productName} (${input.currency} ${input.productPrice ?? ''}) - ${input.productDescription ?? ''}`
          : '',
        `Target Audience: ${input.targetAudience}`,
        `Preferred Platforms: ${input.platforms.join(', ')}`,
        `Total Campaign Budget: ${input.currency} ${input.budget}`,
        `Campaign Window: ${input.startDate} to ${input.endDate}`,
        `Tone: ${input.tone}`,
        input.additionalInstructions ? `Additional Notes: ${input.additionalInstructions}` : '',
        `Ensure budget allocation amounts sum accurately to ${input.budget} ${input.currency}. Clearly phrase expected KPIs as planning estimates, not guaranteed results.`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a senior small-business marketing strategist. Return structured JSON for an actionable campaign plan that the owner can execute manually across platforms without an agency.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              strategy: { type: Type.STRING },
              audienceRecommendation: { type: Type.STRING },
              suggestedPlatforms: { type: Type.ARRAY, items: { type: Type.STRING } },
              contentIdeas: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    platform: { type: Type.STRING },
                    hook: { type: Type.STRING },
                    caption: { type: Type.STRING },
                    cta: { type: Type.STRING },
                  },
                  required: ['platform', 'hook', 'caption', 'cta'],
                },
              },
              postingSchedule: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dayOrWindow: { type: Type.STRING },
                    platform: { type: Type.STRING },
                    action: { type: Type.STRING },
                  },
                  required: ['dayOrWindow', 'platform', 'action'],
                },
              },
              budgetAllocation: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    channel: { type: Type.STRING },
                    percentage: { type: Type.NUMBER },
                    amount: { type: Type.NUMBER },
                    rationale: { type: Type.STRING },
                  },
                  required: ['channel', 'percentage', 'amount', 'rationale'],
                },
              },
              expectedKpis: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    metric: { type: Type.STRING },
                    target: { type: Type.STRING },
                    note: { type: Type.STRING },
                  },
                  required: ['metric', 'target', 'note'],
                },
              },
              cta: { type: Type.STRING },
              executionSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              'strategy',
              'audienceRecommendation',
              'suggestedPlatforms',
              'contentIdeas',
              'postingSchedule',
              'budgetAllocation',
              'expectedKpis',
              'cta',
              'executionSteps',
            ],
          },
        },
      });

      const raw = (response.text ?? '').trim();
      const parsed = campaignPlanResponseSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) {
        throw new AppError(
          'AI returned an incomplete campaign plan. Please try again.',
          502,
          'AI_INVALID_OUTPUT'
        );
      }

      return {
        ...parsed.data,
        modelUsed: MODEL_NAME,
      };
    });
  }

  async generateOfferRecommendations(
    input: OfferRecommendationInput
  ): Promise<GeneratedOfferOutput> {
    return this.runWithRetry(async () => {
      const ai = this.getClient();
      const marginRule =
        input.profitMarginPercent != null
          ? `Product profit margin is ${input.profitMarginPercent}%. NEVER suggest a percentage discount greater than ${Math.min(input.maxDiscountPercent, Math.max(5, Math.floor(input.profitMarginPercent)))}% or a fixed discount exceeding ${(input.productPrice * (Math.min(input.maxDiscountPercent, input.profitMarginPercent) / 100)).toFixed(2)}.`
          : `Business max discount limit is ${input.maxDiscountPercent}%. NEVER exceed ${input.maxDiscountPercent}% discount.`;

      const prompt = [
        `Recommend 3 promotional offers for a small business product.`,
        `Business: ${input.businessName} (${input.businessCategory})`,
        `Product: ${input.productName}`,
        `Current Price: ${input.currency} ${input.productPrice}`,
        input.originalPrice ? `Original Price: ${input.currency} ${input.originalPrice}` : '',
        `Target Customer Segment: ${input.targetSegment}`,
        `Marketing Objective: ${input.objective}`,
        `Campaign Budget: ${input.currency} ${input.budget}`,
        marginRule,
        `For discountType 'percentage', discountValue must be the numeric percentage (e.g. 15 for 15%). For 'fixed', discountValue must be the numeric currency amount. For 'bundle_perk', discountValue should be 0 or equivalent percentage value within safe margin.`,
        `Clearly frame financial projections as estimates.`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a small-business pricing and promotional offer advisor. Respect margin limits strictly and never recommend loss-making discounts.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              offers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    offerType: {
                      type: Type.STRING,
                      enum: [
                        'percentage_discount',
                        'fixed_discount',
                        'bogo',
                        'bundle',
                        'limited_time',
                        'festival',
                        'loyalty_reward',
                        'first_purchase',
                        'repeat_purchase',
                      ],
                    },
                    description: { type: Type.STRING },
                    discountType: {
                      type: Type.STRING,
                      enum: ['percentage', 'fixed', 'bundle_perk'],
                    },
                    discountValue: { type: Type.NUMBER },
                    suggestedDiscountLabel: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    estimatedImpact: { type: Type.STRING },
                  },
                  required: [
                    'title',
                    'offerType',
                    'description',
                    'discountType',
                    'discountValue',
                    'suggestedDiscountLabel',
                    'reason',
                    'estimatedImpact',
                  ],
                },
              },
            },
            required: ['offers'],
          },
        },
      });

      const raw = (response.text ?? '').trim();
      const parsed = offerResponseSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) {
        throw new AppError(
          'AI returned invalid offer structures. Please try again.',
          502,
          'AI_INVALID_OUTPUT'
        );
      }

      return {
        offers: parsed.data.offers,
        modelUsed: MODEL_NAME,
      };
    });
  }

  async analyzeCampaignPerformance(
    input: CampaignAnalysisInput
  ): Promise<GeneratedAnalysisOutput> {
    return this.runWithRetry(async () => {
      const ai = this.getClient();
      const prompt = [
        `Analyze the following actual recorded marketing campaign performance for ${input.businessName} (${input.businessCategory}, currency: ${input.currency}).`,
        `Campaign Summary:\n${input.campaignSummary}`,
        `Recorded Metrics Summary:\n${input.metricsSummary}`,
        `Platform Breakdown:\n${input.platformBreakdown}`,
        `Rules: Reference ONLY the actual numbers provided above. Do not fabricate metrics or claim ROI if revenue data is absent. Provide concrete, practical improvements for a small business owner.`,
      ].join('\n\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a data-driven marketing analyst for small businesses. Ground every insight in the exact recorded metrics provided.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
              underperformingPlatforms: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    platform: { type: Type.STRING },
                    observation: { type: Type.STRING },
                    recommendation: { type: Type.STRING },
                  },
                  required: ['platform', 'observation', 'recommendation'],
                },
              },
              audienceInsights: { type: Type.ARRAY, items: { type: Type.STRING } },
              contentSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
              budgetOptimization: { type: Type.ARRAY, items: { type: Type.STRING } },
              nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
              alternativeContent: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    platform: { type: Type.STRING },
                    headline: { type: Type.STRING },
                    body: { type: Type.STRING },
                    cta: { type: Type.STRING },
                  },
                  required: ['platform', 'headline', 'body', 'cta'],
                },
              },
              futureCampaigns: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    objective: { type: Type.STRING },
                    campaignType: { type: Type.STRING },
                    platforms: { type: Type.ARRAY, items: { type: Type.STRING } },
                    rationale: { type: Type.STRING },
                  },
                  required: ['name', 'objective', 'campaignType', 'platforms', 'rationale'],
                },
              },
            },
            required: [
              'title',
              'summary',
              'strengths',
              'weaknesses',
              'underperformingPlatforms',
              'audienceInsights',
              'contentSuggestions',
              'budgetOptimization',
              'nextSteps',
              'alternativeContent',
              'futureCampaigns',
            ],
          },
        },
      });

      const raw = (response.text ?? '').trim();
      const parsed = analysisResponseSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) {
        throw new AppError(
          'AI returned an incomplete analysis report. Please retry.',
          502,
          'AI_INVALID_OUTPUT'
        );
      }

      return {
        ...parsed.data,
        modelUsed: MODEL_NAME,
      };
    });
  }
}

let activeProvider: AIProvider = new GeminiAIProvider();

export function getAIProvider(): AIProvider {
  return activeProvider;
}

export function setAIProviderForTesting(provider: AIProvider): void {
  activeProvider = provider;
}

export function resetAIProvider(): void {
  activeProvider = new GeminiAIProvider();
}
