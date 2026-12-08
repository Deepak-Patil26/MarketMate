export const HERO_TABS = [
  {
    id: 'content',
    label: 'Content Studio',
    platform: 'Instagram & WhatsApp',
    heading: 'Morning Espresso & Sourdough Bundle',
    subtitle: 'Friendly voice · Grounded in catalog price $18.00',
    lines: [
      'Fresh out of the deck oven before 8 AM: pair our single-origin espresso with a warm sourdough croissant for $14 this weekend.',
      'CTA: Show this post at the counter before 11 AM.',
      'Tags: #NeighborhoodCafe #MorningSourdough #LocalRoast',
    ],
    accent: '#315BDB',
  },
  {
    id: 'segments',
    label: 'Buyer Segments',
    platform: 'CRM Classification',
    heading: '7 Transparent Rule-Based Segments',
    subtitle: 'Evaluated directly from recorded orders & consent flags',
    lines: [
      'High-Value Regulars · ≥ 3 orders and ≥ $250 lifetime spend',
      'At-Risk / Inactive · No purchase in the last 90+ days',
      'Price-Sensitive · Over 50% of orders made during promotions',
    ],
    accent: '#E78B58',
  },
  {
    id: 'offers',
    label: 'Margin Guardrails',
    platform: 'Server Validation',
    heading: 'Profit-Protected Promotional Offers',
    subtitle: 'Blocks loss-making discounts before a campaign launches',
    lines: [
      'Espresso Roast Bag · Base $18.00 · Private Margin 45%',
      'Recommended Loyalty Offer: 15% off -> $15.30 (35.3% net margin)',
      'Blocked Automatically: Any discount above your 35% cap',
    ],
    accent: '#315BDB',
  },
] as const;

export const STORY_CHAPTERS = [
  {
    num: '01',
    tag: 'The Problem',
    title: 'Small shops shouldn’t have to guess what works',
    description:
      'Independent owners juggle spreadsheets, blank AI chat windows, and unverified discount ideas—paying agency prices or burning hours without knowing which channel brings customers back.',
    panelTitle: 'Before MarketMate: Fragmented Workflow',
    panelSubtitle: 'Disconnected tools leave pricing, buyer history, and metrics apart',
    bullets: [
      'Re-typing your shop menu, tone, and location into blank chat boxes',
      'Running 30% off coupons without calculating remaining product margin',
      'Zero visibility into whether Instagram or WhatsApp actually drove sales',
    ],
    accentColor: '#E78B58',
    metricTag: 'Disconnected Inputs',
  },
  {
    num: '02',
    tag: 'Product → Content Studio',
    title: 'Turn saved products into channel-ready copy in seconds',
    description:
      'Select any product from your catalog, pick your channel and tone, and Gemini drafts three tailored variations already aware of your brand voice, price, and language.',
    panelTitle: 'Content Studio · 3 Variations Generated',
    panelSubtitle: 'Instagram · Friendly · Linked to Single-Origin Roast ($18.00)',
    bullets: [
      'Variation A (Hook-first): "Start your Saturday slow—save $4 on our roast + pastry flight."',
      'Variation B (Story): "Small-batch roasted every Thursday morning two blocks from Main St."',
      'Variation C (Urgency): "24 fresh bags on the counter today. Reserve yours before noon."',
    ],
    accentColor: '#315BDB',
    metricTag: '9 Copy Formats',
  },
  {
    num: '03',
    tag: 'Campaigns & Margin Offers',
    title: 'Plan multi-week schedules with margin math enforced',
    description:
      'Generate structured campaign calendars with channel budget splits, posting checklists, and server-validated discount offers that respect your private cost margins.',
    panelTitle: 'Campaign Blueprint · Weekend Foot-Traffic Push',
    panelSubtitle: 'Budget $240 split across Instagram (55%) & WhatsApp Broadcast (45%)',
    bullets: [
      'Week 1: Teaser reel + VIP WhatsApp early access (10% loyalty perk)',
      'Week 2: Neighborhood bundle showcase + Google Business Profile update',
      'Margin Check Passed: 15% max promo leaves 34.8% net margin above floor',
    ],
    accentColor: '#DCD7F5',
    metricTag: 'Server Guardrails',
  },
  {
    num: '04',
    tag: 'Customers & Real Analytics',
    title: 'Track real campaign outcomes and segment buyers honestly',
    description:
      'Classify customers into seven explainable segments with consent tracking, record manual or CSV campaign metrics, and run Gemini diagnostics grounded strictly in your logged numbers.',
    panelTitle: 'Analytics & Segment Intelligence',
    panelSubtitle: 'MongoDB Aggregation · Strictly Computed from Recorded Events',
    bullets: [
      'High-Value Regulars & At-Risk Win-Back cohorts refreshed automatically',
      'CTR, Conversion Rate, Spend, and ROAS aggregated directly from logged rows',
      'Zero invented metrics—if revenue isn’t logged yet, ROAS stays cleanly blank',
    ],
    accentColor: '#315BDB',
    metricTag: '100% Real Data',
  },
] as const;

export const CAPABILITY_SPECS = [
  { target: 6, suffix: '', label: 'Publishing Channels', sub: 'Instagram to Google Business' },
  { target: 7, suffix: '', label: 'Buyer Segment Rules', sub: 'Explainable RFM + consent' },
  { target: 9, suffix: '', label: 'Copy Formats', sub: 'Captions, ads, slogans & promos' },
  { target: 100, suffix: '%', label: 'Logged Analytics', sub: 'Zero fabricated metrics' },
];

export const SHOWCASE_CARDS = [
  {
    num: '01',
    title: 'Voice-Matched Copy',
    tag: 'Content Studio',
    copy: 'Draft captions, WhatsApp updates, email subjects, and festival campaigns directly from your saved catalog.',
    image: '/src/assets/images/editorial_owner_desk_1796637378314.jpg',
    alt: 'Local cafe owner organizing seasonal campaign swatches at a desk',
  },
  {
    num: '02',
    title: 'Seasonal Campaign Plans',
    tag: 'Campaign Planner',
    copy: 'Map multi-week schedules, channel budget allocations, and execution checklists before spending a dollar.',
    image: '/src/assets/images/showcase_local_shop_1796632318678.jpg',
    alt: 'Shop owner preparing merchandise for a seasonal storefront display',
  },
  {
    num: '03',
    title: 'Margin-Safe Offers',
    tag: 'Offer Engine',
    copy: 'Keep private product margins hidden from public views while enforcing hard discount caps server-side.',
    image: '/src/assets/images/product_coffee_pack_1796632318622.jpg',
    alt: 'Small-batch coffee packaging styled for catalog promotion',
  },
  {
    num: '04',
    title: 'Local Storefront Execution',
    tag: 'Real Analytics',
    copy: 'Track walk-in promotions, record actual spend and conversions, and diagnose channel performance honestly.',
    image: '/src/assets/images/hero_marketmate_cafe_1796632318153.jpg',
    alt: 'Independent specialty cafe counter serving neighborhood customers',
  },
];

export const STUDIO_DEMOS = {
  Instagram: {
    tone: 'Warm & Editorial',
    headline: 'Weekend Pour-Over Flight — Saturday 8 AM to Noon',
    body: 'Two single-origin roasts side by side, paired with cardamom brioche straight from our morning bake. Bring a neighbor and save 15% on your second flight.',
    cta: 'Show this story at the espresso bar before noon.',
  },
  WhatsApp: {
    tone: 'Direct & Loyal',
    headline: 'Fresh Batch Ready: Ethiopian Yirgacheffe Whole Bean',
    body: 'Hi there! Our Thursday roast just cooled and we held 20 bags for regular subscribers. Reply BAG15 for $3 off a 250g pouch when you pick up today.',
    cta: 'Reply to reserve for counter pickup until 6 PM.',
  },
  'Google Business': {
    tone: 'Local Search Ready',
    headline: 'Neighborhood Specialty Coffee & Bakery Open Daily',
    body: 'Stop in for small-batch roasted coffee, sourdough pastries baked every morning, and seasonal gift boxes curated for local pickup.',
    cta: 'Order pickup or view seasonal menu specials.',
  },
} as const;

export const FAQS = [
  {
    q: 'Does MarketMate AI invent fake analytics or placeholder numbers?',
    a: 'No. Every chart and KPI in Marketing Analytics aggregates only campaign metrics you enter manually or import via CSV. If no revenue is recorded, ROAS is omitted honestly rather than guessed.',
  },
  {
    q: 'How does direct posting to Instagram, Facebook, or WhatsApp work?',
    a: 'Campaign status transitions (Draft, Active, Paused, Completed) organize your marketing schedule inside MarketMate. Because external social ad accounts are not auto-linked by default, each campaign provides a structured Copy Brief and schedule checklist for publishing directly to your channels.',
  },
  {
    q: 'How does the offer engine protect my profit margins?',
    a: 'When you enter an optional private profit margin on a product and a maximum discount cap in your business settings, the backend validates every AI-suggested or manual offer against those limits before saving.',
  },
  {
    q: 'What makes MarketMate different from using a general AI chat window?',
    a: 'Instead of re-typing your business details, product prices, audience, and past campaign numbers into prompts every time, MarketMate connects your saved catalog, customer segments, margin limits, and recorded metrics into a single structured workflow.',
  },
  {
    q: 'Is payment required to try MarketMate AI?',
    a: 'No. You can register a business owner account and start on the Free tier immediately. Tier switching in Settings operates in demo mode with no payment gateway charges.',
  },
];

export const HERO_HEADLINE_LINES = ['Marketing,', 'without the', 'marketing team.'];

export const HEADER_NAV_ITEMS = [
  { href: '#story', label: 'Workflow' },
  { href: '#studio-demo', label: 'Capabilities' },
  { href: '#business-model', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
] as const;
