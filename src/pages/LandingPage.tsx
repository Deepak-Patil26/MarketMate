import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronDown,
  Copy,
  Layers,
  Menu,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  X,
} from 'lucide-react';
import { BusinessModelContent } from '../components/BusinessModelContent.tsx';
import { BrandMark } from '../components/BrandMark.tsx';
import { EASE_OUT_EXPO, MagneticLink, RevealBlock } from '../components/MotionPrimitives.tsx';
import { useAuth } from '../context/AuthContext.tsx';

gsap.registerPlugin(ScrollTrigger);

const HERO_TABS = [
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

const STORY_CHAPTERS = [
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

const CAPABILITY_SPECS = [
  { target: 6, suffix: '', label: 'Publishing Channels', sub: 'Instagram to Google Business' },
  { target: 7, suffix: '', label: 'Buyer Segment Rules', sub: 'Explainable RFM + consent' },
  { target: 9, suffix: '', label: 'Copy Formats', sub: 'Captions, ads, slogans & promos' },
  { target: 100, suffix: '%', label: 'Logged Analytics', sub: 'Zero fabricated metrics' },
];

const SHOWCASE_CARDS = [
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

const STUDIO_DEMOS = {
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

const FAQS = [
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

const HERO_HEADLINE_LINES = ['Marketing,', 'without the', 'marketing team.'];

export default function LandingPage() {
  const { user } = useAuth();
  const prefersReduced = useReducedMotion();

  const pageRef = useRef<HTMLDivElement | null>(null);
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const heroImageRef = useRef<HTMLImageElement | null>(null);
  const darkBandRef = useRef<HTMLElement | null>(null);
  const storyTriggerRef = useRef<HTMLElement | null>(null);
  const storyRailRef = useRef<HTMLDivElement | null>(null);
  const horizontalWrapRef = useRef<HTMLDivElement | null>(null);
  const horizontalTrackRef = useRef<HTMLDivElement | null>(null);
  const horizontalProgressRef = useRef<HTMLDivElement | null>(null);
  const stepsSectionRef = useRef<HTMLElement | null>(null);
  const stepLineRef = useRef<HTMLDivElement | null>(null);
  const ctaAmbientRef = useRef<HTMLDivElement | null>(null);

  const [activePreview, setActivePreview] = useState<(typeof HERO_TABS)[number]['id']>('content');
  const [activeChapter, setActiveChapter] = useState(0);
  const [activeDemoChannel, setActiveDemoChannel] =
    useState<keyof typeof STUDIO_DEMOS>('Instagram');
  const [copiedDemo, setCopiedDemo] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [headerElevated, setHeaderElevated] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  });
  const floatingChipY = useTransform(heroScrollProgress, [0, 1], [0, -34]);
  const consoleParallaxY = useTransform(heroScrollProgress, [0, 1], [0, -18]);

  const currentPreview = HERO_TABS.find((t) => t.id === activePreview) || HERO_TABS[0];
  const currentChapter = STORY_CHAPTERS[activeChapter] || STORY_CHAPTERS[0];
  const currentStudioDemo = STUDIO_DEMOS[activeDemoChannel];

  useEffect(() => {
    const onScroll = () => {
      setHeaderElevated(window.scrollY > 14);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!pageRef.current) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // 1. Hero photography internal scrub parallax
        if (heroImageRef.current && heroSectionRef.current) {
          gsap.fromTo(
            heroImageRef.current,
            { scale: 1.1, yPercent: -5 },
            {
              scale: 1.0,
              yPercent: 6,
              ease: 'none',
              scrollTrigger: {
                trigger: heroSectionRef.current,
                start: 'top top',
                end: 'bottom top',
                scrub: true,
              },
            }
          );
        }

        // 2. Dark intro horizontal rule sweep & counters
        const ruleEls = gsap.utils.toArray<HTMLElement>('[data-rule-sweep]');
        ruleEls.forEach((rule) => {
          gsap.fromTo(
            rule,
            { scaleX: 0, transformOrigin: 'left center' },
            {
              scaleX: 1,
              duration: 0.9,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: rule,
                start: 'top 88%',
                once: true,
              },
            }
          );
        });

        const counterEls = gsap.utils.toArray<HTMLElement>('[data-counter-target]');
        counterEls.forEach((el, idx) => {
          const target = Number(el.dataset.counterTarget || 0);
          const suffix = el.dataset.counterSuffix || '';
          const obj = { val: 0 };
          gsap.fromTo(
            el,
            { opacity: 0.25, y: 12 },
            {
              opacity: 1,
              y: 0,
              duration: 0.6,
              delay: idx * 0.08,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 90%',
                once: true,
              },
            }
          );
          gsap.to(obj, {
            val: target,
            duration: 1.25,
            delay: idx * 0.08,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              once: true,
            },
            onUpdate: () => {
              el.textContent = `${Math.round(obj.val)}${suffix}`;
            },
          });
        });

        // 3. Clip-path + inner scale reveal for editorial showcase images
        const clipImgs = gsap.utils.toArray<HTMLElement>('[data-clip-reveal]');
        clipImgs.forEach((wrap, idx) => {
          gsap.fromTo(
            wrap,
            { clipPath: 'inset(12% 0% 12% 0% round 16px)', opacity: 0.6 },
            {
              clipPath: 'inset(0% 0% 0% 0% round 16px)',
              opacity: 1,
              duration: 0.9,
              delay: idx * 0.06,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: wrap,
                start: 'top 86%',
                once: true,
              },
            }
          );
        });

        // 4. Four-step timeline line draw
        if (stepLineRef.current && stepsSectionRef.current) {
          gsap.fromTo(
            stepLineRef.current,
            { scaleX: 0, transformOrigin: 'left center' },
            {
              scaleX: 1,
              duration: 1.1,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: stepsSectionRef.current,
                start: 'top 76%',
                once: true,
              },
            }
          );
        }

        // 5. Final CTA subtle ambient parallax background drift
        if (ctaAmbientRef.current) {
          gsap.fromTo(
            ctaAmbientRef.current,
            { yPercent: -12 },
            {
              yPercent: 12,
              ease: 'none',
              scrollTrigger: {
                trigger: ctaAmbientRef.current.parentElement,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            }
          );
        }
      });

      // Desktop pinned storytelling + horizontal scroll showcase (never traps mobile)
      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        // Continuous scrubbed progress rail across story section
        if (storyRailRef.current && storyTriggerRef.current) {
          gsap.fromTo(
            storyRailRef.current,
            { scaleY: 0, transformOrigin: 'top center' },
            {
              scaleY: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: storyTriggerRef.current,
                start: 'top 42%',
                end: 'bottom 68%',
                scrub: 0.4,
              },
            }
          );
        }

        const chapterNodes = gsap.utils.toArray<HTMLElement>('[data-story-step]');
        chapterNodes.forEach((node, idx) => {
          ScrollTrigger.create({
            trigger: node,
            start: 'top 52%',
            end: 'bottom 48%',
            onEnter: () => setActiveChapter(idx),
            onEnterBack: () => setActiveChapter(idx),
          });
        });

        // Pinned horizontal scrolling showcase with live track indicator
        if (horizontalWrapRef.current && horizontalTrackRef.current) {
          const track = horizontalTrackRef.current;
          const getDistance = () => Math.max(0, track.scrollWidth - window.innerWidth + 140);
          if (getDistance() > 40) {
            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: horizontalWrapRef.current,
                start: 'top 15%',
                end: () => `+=${getDistance()}`,
                pin: true,
                scrub: 0.85,
                invalidateOnRefresh: true,
              },
            });

            tl.to(
              track,
              {
                x: () => -getDistance(),
                ease: 'none',
              },
              0
            );

            if (horizontalProgressRef.current) {
              tl.fromTo(
                horizontalProgressRef.current,
                { scaleX: 0.12, transformOrigin: 'left center' },
                { scaleX: 1, ease: 'none' },
                0
              );
            }
          }
        }
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  const handleCopyDemo = async () => {
    const text = `${currentStudioDemo.headline}\n\n${currentStudioDemo.body}\n\n${currentStudioDemo.cta}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDemo(true);
      setTimeout(() => setCopiedDemo(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div ref={pageRef} className="min-h-screen bg-[#F5F2EB] text-[#171717]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:bg-[#315BDB] focus:text-white focus:rounded-lg focus:text-xs focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Scroll Progress Bar */}
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 h-[3px] bg-[#315BDB] origin-left z-50 pointer-events-none"
      />

      {/* Strict 3-Zone Top Bar */}
      <header
        className={`sticky top-0 z-40 border-b transition-all duration-300 ${
          headerElevated
            ? 'bg-[#F5F2EB]/95 backdrop-blur-md border-[#D6D0C4] shadow-[0_8px_24px_rgba(23,23,23,0.06)]'
            : 'bg-[#F5F2EB]/90 backdrop-blur-md border-[#E4DFD6]'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-base font-bold tracking-tight text-[#171717] whitespace-nowrap shrink-0 font-display group"
          >
            <BrandMark className="w-6 h-6 shrink-0 transition-transform duration-300 group-hover:rotate-6" />
            <span>MarketMate AI</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[14px] font-medium text-[#52504C]">
            {[
              { href: '#story', label: 'Workflow' },
              { href: '#studio-demo', label: 'Capabilities' },
              { href: '#business-model', label: 'Pricing' },
              { href: '#faq', label: 'FAQ' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="relative py-1 hover:text-[#171717] transition-colors whitespace-nowrap shrink-0 group"
              >
                <span>{item.label}</span>
                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#315BDB] scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-200" />
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-4 shrink-0">
            {user ? (
              <Link
                to={user.role === 'admin' ? '/admin' : '/dashboard'}
                className="px-4 py-2 text-[13px] font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg transition-all hover:-translate-y-0.5 whitespace-nowrap shrink-0 shadow-[0_6px_18px_rgba(49,91,219,0.22)]"
              >
                Open Workspace
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-block text-[14px] font-medium text-[#52504C] hover:text-[#171717] transition-colors whitespace-nowrap shrink-0"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-[13px] font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg transition-all hover:-translate-y-0.5 whitespace-nowrap shrink-0 shadow-[0_6px_18px_rgba(49,91,219,0.22)]"
                >
                  Start Free
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={() => setMobileMenu((v) => !v)}
              className="md:hidden p-1.5 text-[#52504C] hover:text-[#171717]"
              aria-label="Toggle navigation"
              aria-expanded={mobileMenu}
              aria-controls="landing-mobile-nav"
            >
              {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenu && (
            <motion.div
              id="landing-mobile-nav"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="md:hidden overflow-hidden border-t border-[#E4DFD6] bg-white px-4 py-3 space-y-2 text-sm"
            >
              <a
                href="#story"
                onClick={() => setMobileMenu(false)}
                className="block py-1.5 text-[#52504C]"
              >
                Workflow
              </a>
              <a
                href="#studio-demo"
                onClick={() => setMobileMenu(false)}
                className="block py-1.5 text-[#52504C]"
              >
                Capabilities
              </a>
              <a
                href="#business-model"
                onClick={() => setMobileMenu(false)}
                className="block py-1.5 text-[#52504C]"
              >
                Pricing
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenu(false)}
                className="block py-1.5 text-[#52504C]"
              >
                FAQ
              </a>
              {!user && (
                <Link
                  to="/login"
                  onClick={() => setMobileMenu(false)}
                  className="block py-1.5 font-semibold text-[#315BDB]"
                >
                  Sign In
                </Link>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main id="main-content">
        {/* 1. Editorial Hero on Warm Ivory — Staggered Masked Typography + Layered Parallax */}
        <section
          ref={heroSectionRef}
          className="relative bg-[#F5F2EB] border-b border-[#E4DFD6] overflow-hidden"
        >
        {/* Subtle Editorial Architectural Grid Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #E4DFD6 1px, transparent 1px), linear-gradient(to bottom, #E4DFD6 1px, transparent 1px)',
            backgroundSize: '88px 88px',
            maskImage: 'radial-gradient(ellipse 80% 70% at 50% 35%, black 35%, transparent 100%)',
          }}
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-7">
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                className="inline-flex items-center gap-2.5 text-xs font-mono uppercase tracking-[0.16em] text-[#315BDB]"
              >
                <span className="w-5 h-[1.5px] bg-[#315BDB]" />
                <span>Smart Marketing Operations</span>
              </motion.div>

              <h1 className="text-[clamp(2.45rem,4.7vw,4.2rem)] font-extrabold text-[#171717] tracking-tight leading-[1.03]">
                {HERO_HEADLINE_LINES.map((line, i) => (
                  <span key={line} className="block overflow-hidden pb-1">
                    <motion.span
                      initial={prefersReduced ? false : { y: '108%', opacity: 0 }}
                      animate={{ y: '0%', opacity: 1 }}
                      transition={{
                        duration: 0.65,
                        delay: 0.06 + i * 0.09,
                        ease: EASE_OUT_EXPO,
                      }}
                      className={`block ${i === 2 ? 'text-[#315BDB]' : ''}`}
                    >
                      {line}
                    </motion.span>
                  </span>
                ))}
              </h1>

              <motion.p
                initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.3, ease: EASE_OUT_EXPO }}
                className="text-base sm:text-lg text-[#52504C] leading-relaxed max-w-xl"
              >
                Everything your business needs to attract customers, create better campaigns, and
                grow with confidence—powered by your real catalog, customer list, and profit margins.
              </motion.p>

              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.38, ease: EASE_OUT_EXPO }}
                className="flex flex-wrap items-center gap-3.5 pt-1"
              >
                <MagneticLink
                  to={user ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-xl transition-colors whitespace-nowrap shadow-[0_14px_30px_rgba(49,91,219,0.28)]"
                >
                  <span>{user ? 'Open Dashboard' : 'Create Free Workspace'}</span>
                  <ArrowRight className="w-4 h-4" />
                </MagneticLink>
                <a
                  href="#story"
                  className="px-5 py-3 text-sm font-semibold text-[#171717] bg-white border border-[#D6D0C4] hover:border-[#171717] rounded-xl transition-all hover:-translate-y-0.5 whitespace-nowrap"
                >
                  Explore Platform
                </a>
              </motion.div>

              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.46, ease: EASE_OUT_EXPO }}
                className="grid grid-cols-3 pt-7 border-t border-[#E4DFD6]"
              >
                <div className="pr-4">
                  <p className="text-lg font-bold text-[#171717] tabular-nums">6 Channels</p>
                  <p className="text-xs text-[#76726A] mt-0.5">Instagram to WhatsApp</p>
                </div>
                <div className="px-4 border-l border-[#E4DFD6]">
                  <p className="text-lg font-bold text-[#171717] tabular-nums">7 Segments</p>
                  <p className="text-xs text-[#76726A] mt-0.5">Explainable buyer rules</p>
                </div>
                <div className="pl-4 border-l border-[#E4DFD6]">
                  <p className="text-lg font-bold text-[#171717] tabular-nums">Real Data</p>
                  <p className="text-xs text-[#76726A] mt-0.5">Zero fabricated metrics</p>
                </div>
              </motion.div>
            </div>

            {/* Right Layered Photography + Floating Parallax Elements + Interactive Console */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 28, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.16, ease: EASE_OUT_EXPO }}
              className="lg:col-span-6 space-y-4 relative"
            >
              <div className="relative rounded-2xl overflow-hidden border border-[#E4DFD6] bg-[#171717] shadow-[0_28px_64px_rgba(23,23,23,0.14)] group">
                <img
                  ref={heroImageRef}
                  src="/src/assets/images/editorial_studio_workshop_1796637378284.jpg"
                  alt="Small business founder styling local goods for an editorial marketing campaign"
                  className="w-full h-[270px] sm:h-[315px] object-cover opacity-95 will-change-transform"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#171717]/80 to-transparent pointer-events-none" />

                {/* Floating Restrained Status Indicator */}
                <motion.div
                  style={prefersReduced ? undefined : { y: floatingChipY }}
                  className="hidden sm:flex items-center gap-2 absolute top-3.5 right-3.5 px-3 py-1.5 rounded-lg bg-[#171717]/88 border border-[#292929] text-[11px] font-mono text-[#F5F2EB] shadow-lg"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E78B58]" />
                  <span>Margin Cap Enforced</span>
                </motion.div>

                <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-xs text-[#F5F2EB]">
                  <span className="font-medium">Grounded in real catalog pricing</span>
                  <span className="font-mono text-[#DCD7F5]">Workspace Preview</span>
                </div>
              </div>

              {/* Interactive Product Preview Console */}
              <motion.div
                style={prefersReduced ? undefined : { y: consoleParallaxY }}
                className="bg-white border border-[#E4DFD6] rounded-2xl p-4 sm:p-5 shadow-[0_18px_42px_rgba(23,23,23,0.08)] space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#ECE8DF]">
                  <div className="flex items-center gap-1 bg-[#F5F2EB] p-1 rounded-lg">
                    {HERO_TABS.map((tab) => {
                      const active = activePreview === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActivePreview(tab.id)}
                          className={`relative px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                            active ? 'text-[#171717]' : 'text-[#76726A] hover:text-[#171717]'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="hero-preview-tab"
                              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                              className="absolute inset-0 bg-white rounded-md shadow-[0_1px_3px_rgba(23,23,23,0.08)]"
                            />
                          )}
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-[11px] font-mono text-[#315BDB]">{currentPreview.platform}</span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentPreview.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                    className="space-y-2"
                  >
                    <p className="text-sm font-bold text-[#171717]">{currentPreview.heading}</p>
                    <p className="text-xs text-[#76726A]">{currentPreview.subtitle}</p>
                    <ul className="pt-1.5 space-y-1.5">
                      {currentPreview.lines.map((line, lineIdx) => (
                        <motion.li
                          key={line}
                          initial={prefersReduced ? false : { opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.2, delay: lineIdx * 0.04 }}
                          className="text-xs text-[#52504C] flex items-start gap-2"
                        >
                          <Check className="w-3.5 h-3.5 text-[#315BDB] shrink-0 mt-0.5" />
                          <span>{line}</span>
                        </motion.li>
                      ))}
                    </ul>
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            </motion.div>
          </div>

          {/* Scroll Prompt */}
          <motion.a
            href="#intro-metrics"
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="hidden lg:inline-flex items-center gap-2 text-xs font-mono text-[#76726A] hover:text-[#315BDB] transition-colors mt-8"
          >
            <motion.span
              animate={prefersReduced ? undefined : { y: [0, 4, 0] }}
              transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </motion.span>
            <span>Scroll to explore workflow</span>
          </motion.a>
        </div>
      </section>

      {/* 2. Dark Ink Contrast Band — Product Intro, Rule Sweep & Animated Counters */}
      <section
        id="intro-metrics"
        ref={darkBandRef}
        className="bg-[#171717] text-[#F5F2EB] border-b border-[#292929]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-12">
          <div className="grid lg:grid-cols-12 gap-8 items-end">
            <RevealBlock direction="left" className="lg:col-span-7 space-y-3">
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#E78B58]">
                Built For Real Operators
              </p>
              <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08] text-balance">
                Replace scattered tools with one connected marketing system.
              </h2>
            </RevealBlock>
            <RevealBlock direction="right" delay={0.08} className="lg:col-span-5">
              <p className="text-sm sm:text-[15px] text-[#A7A29A] leading-relaxed">
                Instead of copying prompts into generic AI windows or guessing discount amounts,
                MarketMate links your catalog, buyer history, and recorded performance metrics inside
                one calm operating system.
              </p>
            </RevealBlock>
          </div>

          <div data-rule-sweep className="h-px bg-[#292929] w-full" />

          <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-l border-[#292929] rounded-2xl overflow-hidden bg-[#292929]/35">
            {CAPABILITY_SPECS.map((spec) => (
              <div
                key={spec.label}
                className="group p-6 sm:p-8 border-r border-b border-[#292929] space-y-1.5 hover:bg-[#292929]/75 transition-colors"
              >
                <p
                  data-counter-target={spec.target}
                  data-counter-suffix={spec.suffix}
                  className="text-3xl sm:text-4xl font-bold text-[#F5F2EB] tabular-nums font-display"
                >
                  {spec.target}
                  {spec.suffix}
                </p>
                <p className="text-sm font-semibold text-[#DCD7F5] group-hover:text-white transition-colors">
                  {spec.label}
                </p>
                <p className="text-xs text-[#A7A29A]">{spec.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Pinned Scroll Storytelling Workflow with Scrubbed Vertical Progress Rail */}
      <section
        id="story"
        ref={storyTriggerRef}
        className="bg-[#171717] text-[#F5F2EB] border-b border-[#292929]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Scroll Chapters + Scrubbed Progress Line */}
            <div className="lg:col-span-6 space-y-8 lg:space-y-14">
              <RevealBlock direction="up" className="space-y-2 pb-2">
                <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#DCD7F5]">
                  Scroll Storytelling
                </p>
                <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                  From shop inventory to measurable campaign clarity
                </h2>
              </RevealBlock>

              <div className="relative lg:pl-7">
                {/* Desktop Vertical Scroll Progress Track */}
                <div className="hidden lg:block absolute left-1.5 top-3 bottom-3 w-[2px] bg-[#292929] rounded-full overflow-hidden">
                  <div
                    ref={storyRailRef}
                    className="w-full h-full bg-[#315BDB] origin-top"
                  />
                </div>

                <div className="space-y-6 lg:space-y-16">
                  {STORY_CHAPTERS.map((chapter, idx) => {
                    const isActive = activeChapter === idx;
                    return (
                      <motion.div
                        key={chapter.num}
                        data-story-step
                        onClick={() => setActiveChapter(idx)}
                        animate={
                          prefersReduced
                            ? undefined
                            : {
                                scale: isActive ? 1 : 0.985,
                                opacity: isActive ? 1 : 0.72,
                              }
                        }
                        transition={{ duration: 0.25 }}
                        className={`relative cursor-pointer rounded-2xl border p-6 sm:p-7 transition-colors duration-300 ${
                          isActive
                            ? 'bg-[#292929] border-[#315BDB] shadow-[0_18px_44px_rgba(0,0,0,0.34)]'
                            : 'bg-[#171717] border-[#292929] hover:opacity-100'
                        }`}
                      >
                        <span
                          className={`hidden lg:block absolute -left-[27px] top-8 w-3 h-3 rounded-full border-2 transition-colors ${
                            isActive
                              ? 'bg-[#315BDB] border-[#F5F2EB]'
                              : 'bg-[#171717] border-[#52504C]'
                          }`}
                        />
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="text-xs font-mono uppercase tracking-wider text-[#E78B58]">
                            {chapter.num} · {chapter.tag}
                          </span>
                          <span className="text-[11px] font-mono text-[#A7A29A]">
                            {chapter.metricTag}
                          </span>
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2.5">{chapter.title}</h3>
                        <p className="text-sm text-[#A7A29A] leading-relaxed">
                          {chapter.description}
                        </p>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Sticky Synchronized Product Showcase */}
            <div className="lg:col-span-6 lg:sticky lg:top-24">
              <div className="rounded-2xl border border-[#292929] bg-[#292929] p-6 sm:p-8 shadow-[0_24px_64px_rgba(0,0,0,0.42)] space-y-6">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#3A3A3A]">
                  <div className="flex items-center gap-2">
                    <motion.span
                      key={currentChapter.num}
                      initial={prefersReduced ? false : { scale: 0.6 }}
                      animate={{ scale: 1 }}
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: currentChapter.accentColor }}
                    />
                    <span className="text-xs font-mono uppercase tracking-wider text-[#DCD7F5]">
                      Stage {currentChapter.num} / 04
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {STORY_CHAPTERS.map((ch, i) => (
                      <button
                        key={ch.num}
                        type="button"
                        onClick={() => setActiveChapter(i)}
                        aria-label={`View stage ${ch.num}`}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          activeChapter === i ? 'w-7 bg-[#315BDB]' : 'w-2 bg-[#4A4A4A]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentChapter.num}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -14 }}
                    transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                    className="space-y-5"
                  >
                    <div className="space-y-1.5">
                      <h4 className="text-xl font-bold text-white">{currentChapter.panelTitle}</h4>
                      <p className="text-xs font-mono text-[#A7A29A]">
                        {currentChapter.panelSubtitle}
                      </p>
                    </div>

                    <div className="space-y-3">
                      {currentChapter.bullets.map((b, bIdx) => (
                        <motion.div
                          key={b}
                          initial={prefersReduced ? false : { opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.24, delay: bIdx * 0.06, ease: EASE_OUT_EXPO }}
                          className="rounded-xl bg-[#171717] border border-[#363636] p-4 flex items-start gap-3"
                        >
                          <span className="w-5 h-5 rounded-md bg-[#315BDB]/20 text-[#DCD7F5] text-[11px] font-mono flex items-center justify-center shrink-0 mt-0.5">
                            {bIdx + 1}
                          </span>
                          <p className="text-sm text-[#F5F2EB] leading-relaxed">{b}</p>
                        </motion.div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-[#3A3A3A] flex items-center justify-between text-xs text-[#A7A29A]">
                      <span>Live MarketMate Workspace Flow</span>
                      <Link
                        to={user ? '/dashboard' : '/register'}
                        className="inline-flex items-center gap-1 font-semibold text-[#DCD7F5] hover:text-white transition-colors"
                      >
                        <span>Try in workspace</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Interactive Content Studio Demo + Pinned Horizontal Scroll Showcase */}
      <section id="studio-demo" className="bg-[#F5F2EB] border-b border-[#E4DFD6] overflow-x-clip">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 lg:pt-24 space-y-20">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <RevealBlock direction="left" className="lg:col-span-5 space-y-5">
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#315BDB]">
                Interactive Content Studio
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#171717] tracking-tight text-balance">
                Copy tuned to your storefront, not generic prompts
              </h2>
              <p className="text-[15px] text-[#52504C] leading-relaxed">
                Switch channels below to preview how MarketMate adapts a single coffee shop product
                into Instagram, WhatsApp, and Google Business Profile formats.
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {(Object.keys(STUDIO_DEMOS) as Array<keyof typeof STUDIO_DEMOS>).map((channel) => {
                  const active = activeDemoChannel === channel;
                  return (
                    <button
                      key={channel}
                      type="button"
                      onClick={() => setActiveDemoChannel(channel)}
                      className={`relative px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                        active
                          ? 'text-[#F5F2EB] border-[#171717]'
                          : 'bg-white text-[#52504C] border-[#D6D0C4] hover:border-[#171717]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="studio-demo-channel"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          className="absolute inset-0 bg-[#171717] rounded-[7px]"
                        />
                      )}
                      <span className="relative z-10">{channel}</span>
                    </button>
                  );
                })}
              </div>
            </RevealBlock>

            <RevealBlock direction="right" className="lg:col-span-7">
              <div className="rounded-2xl border border-[#E4DFD6] bg-white p-6 sm:p-8 shadow-[0_20px_50px_rgba(23,23,23,0.06)] space-y-5">
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#ECE8DF]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#DCD7F5]/60 text-[#315BDB] flex items-center justify-center">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#171717]">
                        {activeDemoChannel} Draft
                      </p>
                      <p className="text-[11px] font-mono text-[#76726A]">
                        {currentStudioDemo.tone}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyDemo}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono font-medium text-[#315BDB] bg-[#F5F2EB] hover:bg-[#ECE8DF] rounded-md transition-colors"
                  >
                    {copiedDemo ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Sample</span>
                      </>
                    )}
                  </button>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeDemoChannel}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                    className="space-y-3"
                  >
                    <h3 className="text-lg font-bold text-[#171717]">
                      {currentStudioDemo.headline}
                    </h3>
                    <p className="text-sm text-[#52504C] leading-relaxed">
                      {currentStudioDemo.body}
                    </p>
                    <div className="pt-3 border-t border-[#ECE8DF] flex items-center justify-between gap-3 text-xs">
                      <span className="font-medium text-[#315BDB]">
                        CTA: {currentStudioDemo.cta}
                      </span>
                      <span className="font-mono text-[#76726A] shrink-0">Catalog Synced</span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </RevealBlock>
          </div>

          {/* Horizontal Scroll Showcase on Desktop / Responsive Stack on Mobile */}
          <div ref={horizontalWrapRef} className="pb-20 lg:pb-24 overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#315BDB]">
                  Crafted For Independence
                </p>
                <h3 className="text-2xl font-bold text-[#171717] mt-1">
                  Real workflows for storefronts, bakeries, and studios
                </h3>
              </div>
              <div className="hidden lg:flex items-center gap-3 shrink-0">
                <span className="text-[11px] font-mono text-[#76726A]">Scroll track</span>
                <div className="w-28 h-1.5 bg-[#E4DFD6] rounded-full overflow-hidden">
                  <div
                    ref={horizontalProgressRef}
                    className="h-full bg-[#315BDB] rounded-full origin-left"
                  />
                </div>
              </div>
            </div>

            <div
              ref={horizontalTrackRef}
              className="grid sm:grid-cols-2 lg:flex lg:gap-6 gap-6 will-change-transform"
            >
              {SHOWCASE_CARDS.map((card) => (
                <article
                  key={card.num}
                  className="group lg:min-w-[420px] lg:max-w-[420px] rounded-2xl border border-[#E4DFD6] hover:border-[#315BDB]/50 bg-white overflow-hidden flex flex-col transition-all duration-300 shadow-[0_8px_24px_rgba(23,23,23,0.04)] hover:shadow-[0_20px_44px_rgba(23,23,23,0.09)]"
                >
                  <div data-clip-reveal className="h-56 overflow-hidden bg-[#171717]">
                    <img
                      src={card.image}
                      alt={card.alt}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="p-6 space-y-2.5 flex-1">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-[#315BDB] font-semibold">{card.num}</span>
                      <span className="text-[#76726A]">{card.tag}</span>
                    </div>
                    <h4 className="text-lg font-bold text-[#171717] group-hover:text-[#315BDB] transition-colors">
                      {card.title}
                    </h4>
                    <p className="text-sm text-[#52504C] leading-relaxed">{card.copy}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. How It Works — Pure White Hairline Ledger with Animated Connector Line */}
      <section
        id="how-it-works"
        ref={stepsSectionRef}
        className="bg-white border-b border-[#E4DFD6]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-10">
          <RevealBlock direction="up" className="max-w-xl space-y-2">
            <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#315BDB]">
              4-Step Operating Rhythm
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#171717] tracking-tight text-balance">
              From business profile to measurable next steps
            </h2>
          </RevealBlock>

          <div className="space-y-4">
            {/* Animated Connector Bar */}
            <div className="hidden lg:block h-[2px] w-full bg-[#ECE8DF] rounded-full overflow-hidden">
              <div ref={stepLineRef} className="h-full bg-[#315BDB] w-full" />
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#E4DFD6] rounded-2xl overflow-hidden">
              {[
                {
                  num: '01',
                  icon: Layers,
                  title: 'Configure Profile & Catalog',
                  desc: 'Add business voice, operating hours, currency, products, and private profit margins.',
                },
                {
                  num: '02',
                  icon: Users,
                  title: 'Organize Customer List',
                  desc: 'Enter customers or import a CSV to group buyers into 7 transparent segments with consent flags.',
                },
                {
                  num: '03',
                  icon: ShieldCheck,
                  title: 'Build Campaigns & Offers',
                  desc: 'Generate tailored multi-channel copy, posting schedules, budget splits, and margin-safe deals.',
                },
                {
                  num: '04',
                  icon: BarChart3,
                  title: 'Log Metrics & Improve',
                  desc: 'Track impressions, clicks, conversions, and spend, then generate Gemini diagnostic plans.',
                },
              ].map((step, idx) => {
                const Icon = step.icon;
                return (
                  <motion.div
                    key={step.num}
                    initial={prefersReduced ? false : { opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.45, delay: idx * 0.09, ease: EASE_OUT_EXPO }}
                    className="group p-6 sm:p-7 border-r border-b border-[#E4DFD6] bg-white space-y-3 hover:bg-[#F5F2EB]/60 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-semibold text-[#315BDB]">
                        {step.num}
                      </span>
                      <Icon className="w-4 h-4 text-[#76726A] group-hover:text-[#315BDB] group-hover:-translate-y-0.5 transition-all" />
                    </div>
                    <h3 className="text-base font-bold text-[#171717]">{step.title}</h3>
                    <p className="text-sm text-[#52504C] leading-relaxed">{step.desc}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Target Customers, Pricing & Competitor Comparison */}
      <section id="business-model" className="bg-[#F5F2EB] border-b border-[#E4DFD6]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <BusinessModelContent />
        </div>
      </section>

      {/* 7. FAQ Accordion */}
      <section id="faq" className="bg-white border-b border-[#E4DFD6]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-8">
          <RevealBlock direction="up" className="space-y-2">
            <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#315BDB]">
              Frequently Asked Questions
            </p>
            <h2 className="text-3xl font-bold text-[#171717] tracking-tight">
              Clear answers before you start
            </h2>
          </RevealBlock>

          <div className="bg-[#F5F2EB]/45 border border-[#E4DFD6] rounded-2xl divide-y divide-[#E4DFD6]">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <motion.div
                  key={item.q}
                  initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-20px' }}
                  transition={{ duration: 0.35, delay: idx * 0.04, ease: EASE_OUT_EXPO }}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-6 py-4.5 text-left flex items-center justify-between gap-4 hover:bg-[#F5F2EB]/80 transition-colors"
                    aria-expanded={isOpen}
                  >
                    <span className="text-sm sm:text-[15px] font-semibold text-[#171717]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#76726A] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#315BDB]' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                        className="overflow-hidden"
                      >
                        <p className="px-6 pb-5 text-sm text-[#52504C] leading-relaxed">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Final Conversion Section (Ink Black with Scrubbed Ambient Parallax) */}
      <section className="relative bg-[#171717] text-[#F5F2EB] border-b border-[#292929] overflow-hidden">
        <div
          ref={ctaAmbientRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, #3A3A3A 1px, transparent 1px), linear-gradient(to bottom, #3A3A3A 1px, transparent 1px)',
            backgroundSize: '72px 72px',
          }}
        />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <RevealBlock direction="left" className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-[#E78B58]">
              <Target className="w-3.5 h-3.5" />
              <span>Ready In Under Two Minutes</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance">
              Set up your MarketMate workspace today
            </h2>
            <p className="text-sm sm:text-base text-[#A7A29A]">
              Connect your business details, catalog, and customer segments with zero agency
              overhead.
            </p>
          </RevealBlock>
          <RevealBlock direction="right" className="flex flex-wrap items-center gap-3 shrink-0">
            <MagneticLink
              to={user ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-xl transition-colors whitespace-nowrap shadow-[0_14px_32px_rgba(49,91,219,0.34)]"
            >
              <span>{user ? 'Open Dashboard' : 'Start Free Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </MagneticLink>
          </RevealBlock>
        </div>
      </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-[#171717] text-[#A7A29A]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <p className="text-sm font-bold text-[#F5F2EB] flex items-center gap-2 font-display">
              <BrandMark className="w-5 h-5" inverted />
              <span>MarketMate AI</span>
            </p>
            <p className="text-xs text-[#A7A29A]">
              Smart Marketing Assistant for Small Businesses.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#A7A29A]">
            <Link to="/business-model" className="hover:text-[#F5F2EB] transition-colors">
              Business Model
            </Link>
            <Link to="/login" className="hover:text-[#F5F2EB] transition-colors">
              Owner Login
            </Link>
            <Link to="/admin/login" className="hover:text-[#F5F2EB] transition-colors">
              Admin Console
            </Link>
            <a
              href="/api/docs"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#F5F2EB] transition-colors"
            >
              Swagger API Docs
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
