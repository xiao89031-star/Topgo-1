import { GoogleGenAI, Type } from '@google/genai';
import type {
  GroupDeal,
  Language,
  Merchant,
  PaymentMethod,
  Product,
  Review,
  ReviewTag,
  ShopCategory,
  ShopSubcategory,
  MerchantTag,
} from '../src/types/topgo';
import { computePublicReviewTagsForMerchant, getMerchantDistanceKm } from '../src/logic/topgoEngine';

export class AiServiceError extends Error {
  statusCode: number;
  code: string;
  constructor(message: string, statusCode = 503, code = 'AI_UNAVAILABLE') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AiServiceError(
      'Gemini AI is unavailable because GEMINI_API_KEY is not configured on the server.',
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

export interface AiDiscoverResponse {
  summary: string;
  matchedFilters: string[];
  recommendedMerchants: { merchant: Merchant; reason: string; distanceKm: number }[];
  matchingProducts: { product: Product; shopName: string }[];
  matchingDeals: GroupDeal[];
  source: 'gemini';
}

export async function runGeminiDiscovery(params: {
  query: string;
  language: Language;
  city?: string;
  userCoords?: { lat: number; lng: number } | null;
  merchants: Merchant[];
  products: Product[];
  categories: ShopCategory[];
  subcategories: ShopSubcategory[];
  merchantTags: MerchantTag[];
  paymentMethods: PaymentMethod[];
  deals: GroupDeal[];
  reviews: Review[];
  reviewTags: ReviewTag[];
  minReviewTagThreshold: number;
}): Promise<AiDiscoverResponse> {
  const ai = getGeminiClient();

  const activeCategories = params.categories.filter((c) => c.status === 'active');
  const activePaymentMethods = params.paymentMethods.filter((p) => p.status === 'active');
  const activeTags = params.merchantTags.filter((t) => t.status === 'active');

  const prompt = [
    `You are the TopGo Cambodia local discovery query parser.`,
    `User query (${params.language}): "${params.query}"`,
    `Active city filter: "${params.city || 'All Cities'}"`,
    `Available shop category IDs: ${activeCategories.map((c) => `${c.id} (${c.name.en} / ${c.name.zh} / ${c.name.km})`).join('; ')}`,
    `Available payment method IDs: ${activePaymentMethods.map((p) => `${p.id} (${p.name})`).join('; ')}`,
    `Available merchant tag IDs: ${activeTags.map((t) => `${t.id} (${t.name.en})`).join('; ')}`,
    `Extract structured search intent from the user query using ONLY the valid IDs above, and provide a short helpful explanation in ${params.language === 'zh' ? 'Simplified Chinese' : params.language === 'km' ? 'Khmer' : 'English'}. Never invent shop names.`,
  ].join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          categoryIds: { type: Type.ARRAY, items: { type: Type.STRING } },
          paymentMethodIds: { type: Type.ARRAY, items: { type: Type.STRING } },
          tagIds: { type: Type.ARRAY, items: { type: Type.STRING } },
          maxPriceUsd: { type: Type.NUMBER, nullable: true },
          openNow: { type: Type.BOOLEAN },
          openLate: { type: Type.BOOLEAN },
          keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          matchedFilterLabels: { type: Type.ARRAY, items: { type: Type.STRING } },
          summary: { type: Type.STRING },
        },
        required: ['categoryIds', 'paymentMethodIds', 'tagIds', 'openNow', 'openLate', 'keywords', 'matchedFilterLabels', 'summary'],
      },
    },
  });

  const parsed = JSON.parse(response.text || '{}') as {
    categoryIds?: string[];
    paymentMethodIds?: string[];
    tagIds?: string[];
    maxPriceUsd?: number | null;
    openNow?: boolean;
    openLate?: boolean;
    keywords?: string[];
    matchedFilterLabels?: string[];
    summary?: string;
  };

  const validCatSet = new Set(activeCategories.map((c) => c.id));
  const validPmSet = new Set(activePaymentMethods.map((p) => p.id));
  const validTagSet = new Set(activeTags.map((t) => t.id));

  const catIds = (parsed.categoryIds ?? []).filter((id) => validCatSet.has(id));
  const pmIds = (parsed.paymentMethodIds ?? []).filter((id) => validPmSet.has(id));
  const tagIds = (parsed.tagIds ?? []).filter((id) => validTagSet.has(id));
  const maxPrice = typeof parsed.maxPriceUsd === 'number' && parsed.maxPriceUsd > 0 ? parsed.maxPriceUsd : null;
  const keywords = (parsed.keywords ?? []).map((k) => k.toLowerCase()).filter(Boolean);

  const activeMerchants = params.merchants.filter(
    (m) => m.status === 'active' && (!params.city || params.city === 'All Cities' || m.city === params.city)
  );

  const scored = activeMerchants
    .map((m) => {
      let score = m.rating * 10;
      const reasons: string[] = [];
      const distKm = getMerchantDistanceKm(m, params.userCoords);

      if (catIds.length > 0) {
        if (catIds.includes(m.mainCategoryId)) {
          score += 45;
          const cat = activeCategories.find((c) => c.id === m.mainCategoryId);
          if (cat) reasons.push(cat.name[params.language] || cat.name.en);
        } else {
          score -= 25;
        }
      }
      if (maxPrice !== null) {
        if (m.avgPriceUsd <= maxPrice) {
          score += 25;
          reasons.push(`~$${m.avgPriceUsd}`);
        } else {
          score -= 35;
        }
      }
      if (pmIds.length > 0) {
        if (pmIds.every((id) => m.paymentMethodIds.includes(id))) {
          score += 20;
          reasons.push(pmIds.map((id) => activePaymentMethods.find((p) => p.id === id)?.name).filter(Boolean).join(', '));
        } else {
          score -= 25;
        }
      }
      if (tagIds.length > 0) {
        const hit = tagIds.filter((id) => m.merchantTagIds.includes(id));
        if (hit.length > 0) {
          score += hit.length * 18;
          reasons.push(hit.map((id) => activeTags.find((t) => t.id === id)?.name.en).filter(Boolean).join(', '));
        }
      }
      if (parsed.openNow && m.isOpenNow) {
        score += 15;
        reasons.push('Open now');
      } else if (parsed.openNow && !m.isOpenNow) {
        score -= 25;
      }
      if (parsed.openLate && m.openLate) {
        score += 20;
        reasons.push('Open late');
      }

      const subNames = m.subcategoryIds
        .map((id) => params.subcategories.find((s) => s.id === id)?.name.en ?? '')
        .join(' ');
      const text = `${m.name} ${m.description} ${m.district} ${subNames}`.toLowerCase();
      for (const kw of keywords) {
        if (text.includes(kw)) score += 10;
      }

      if (reasons.length === 0) {
        const pubTags = computePublicReviewTagsForMerchant(
          m.id,
          params.reviews,
          params.reviewTags,
          params.minReviewTagThreshold
        );
        reasons.push(pubTags[0] ? pubTags[0].label[params.language] || pubTags[0].label.en : `${m.rating.toFixed(1)}★ · ${m.district}`);
      }

      return { merchant: m, score, reason: reasons.slice(0, 2).join(' · '), distanceKm: distKm };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const merchantMap = new Map(activeMerchants.map((m) => [m.id, m]));
  const matchingProducts = params.products
    .filter((p) => {
      if (p.status !== 'published' || !merchantMap.has(p.merchantId)) return false;
      if (maxPrice !== null && p.price > maxPrice) return false;
      const hay = `${p.name} ${p.description}`.toLowerCase();
      return keywords.some((k) => hay.includes(k)) || scored.slice(0, 2).some((s) => s.merchant.id === p.merchantId);
    })
    .slice(0, 3)
    .map((product) => ({
      product,
      shopName: merchantMap.get(product.merchantId)?.name ?? 'TopGo Shop',
    }));

  const topIds = new Set(scored.map((s) => s.merchant.id));
  const matchingDeals = params.deals
    .filter((d) => d.status === 'active' && d.stock > 0 && topIds.has(d.merchantId))
    .slice(0, 3);

  return {
    summary: parsed.summary || `Matched ${scored.length} local places from TopGo live data.`,
    matchedFilters: parsed.matchedFilterLabels ?? [],
    recommendedMerchants: scored.map(({ merchant, reason, distanceKm }) => ({ merchant, reason, distanceKm })),
    matchingProducts,
    matchingDeals,
    source: 'gemini',
  };
}

export async function runGeminiHelpWrite(params: {
  title: string;
  content: string;
  language: Language;
  topic?: string;
  shopName?: string;
}): Promise<{ improvedTitle: string; improvedContent: string; notes: string }> {
  const ai = getGeminiClient();

  const targetLang =
    params.language === 'zh'
      ? 'Simplified Chinese'
      : params.language === 'km'
      ? 'Khmer (proper Khmer Unicode)'
      : 'English';

  const prompt = [
    `You are an editorial writing assistant for TopGo Community in Cambodia.`,
    `Improve grammar, clarity, and readability of the user's draft post WITHOUT inventing fake facts, fake prices, or fictional venues.`,
    `Target output language: ${targetLang}.`,
    `Keep improvedTitle at most 60 characters.`,
    params.shopName ? `Related real shop: ${params.shopName}` : '',
    params.topic ? `Topic: ${params.topic}` : '',
    `Draft title: "${params.title}"`,
    `Draft content: "${params.content}"`,
  ]
    .filter(Boolean)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          improvedTitle: { type: Type.STRING },
          improvedContent: { type: Type.STRING },
          notes: { type: Type.STRING },
        },
        required: ['improvedTitle', 'improvedContent', 'notes'],
      },
    },
  });

  const parsed = JSON.parse(response.text || '{}') as {
    improvedTitle?: string;
    improvedContent?: string;
    notes?: string;
  };

  return {
    improvedTitle: (parsed.improvedTitle || params.title).slice(0, 60),
    improvedContent: parsed.improvedContent || params.content,
    notes: parsed.notes || 'Polished for clarity and readability.',
  };
}
