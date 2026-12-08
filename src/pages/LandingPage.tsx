import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { ArrowRight, BarChart3, Layers, ShieldCheck, Target, Users } from 'lucide-react';
import { BusinessModelContent } from '../components/BusinessModelContent.tsx';
import { BrandMark } from '../components/BrandMark.tsx';
import { EASE_OUT_EXPO, MagneticLink, RevealBlock } from '../components/MotionPrimitives.tsx';
import { FaqSection } from '../components/landing/FaqSection.tsx';
import { HeroSection } from '../components/landing/HeroSection.tsx';
import { LandingHeader } from '../components/landing/LandingHeader.tsx';
import { StoryShowcaseSection } from '../components/landing/StoryShowcaseSection.tsx';
import { StudioDemoSection } from '../components/landing/StudioDemoSection.tsx';
import {
  CAPABILITY_SPECS,
  HERO_TABS,
  STUDIO_DEMOS,
} from '../components/landing/landingData.ts';
import { useAuth } from '../context/AuthContext.tsx';

gsap.registerPlugin(ScrollTrigger);

const OPERATING_STEPS = [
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
] as const;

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

  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const elevated = window.scrollY > 14;
        setHeaderElevated((prev) => (prev === elevated ? prev : elevated));
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    if (!pageRef.current) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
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

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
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

  const handleCopyDemo = useCallback(async () => {
    const demo = STUDIO_DEMOS[activeDemoChannel];
    const text = `${demo.headline}\n\n${demo.body}\n\n${demo.cta}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDemo(true);
      setTimeout(() => setCopiedDemo(false), 1800);
    } catch {
      // clipboard unavailable
    }
  }, [activeDemoChannel]);

  const handleToggleMobileMenu = useCallback(() => setMobileMenu((v) => !v), []);
  const handleCloseMobileMenu = useCallback(() => setMobileMenu(false), []);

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

      <LandingHeader
        headerElevated={headerElevated}
        mobileMenu={mobileMenu}
        onToggleMobileMenu={handleToggleMobileMenu}
        onCloseMobileMenu={handleCloseMobileMenu}
        userRole={user?.role}
        isAuthenticated={Boolean(user)}
      />

      <main id="main-content">
        <HeroSection
          heroSectionRef={heroSectionRef}
          heroImageRef={heroImageRef}
          prefersReduced={prefersReduced}
          isAuthenticated={Boolean(user)}
          activePreview={activePreview}
          onSelectPreview={setActivePreview}
          floatingChipY={floatingChipY}
          consoleParallaxY={consoleParallaxY}
        />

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

        <StoryShowcaseSection
          storyTriggerRef={storyTriggerRef}
          storyRailRef={storyRailRef}
          activeChapter={activeChapter}
          onSelectChapter={setActiveChapter}
          prefersReduced={prefersReduced}
          isAuthenticated={Boolean(user)}
        />

        <StudioDemoSection
          horizontalWrapRef={horizontalWrapRef}
          horizontalTrackRef={horizontalTrackRef}
          horizontalProgressRef={horizontalProgressRef}
          activeDemoChannel={activeDemoChannel}
          onSelectChannel={setActiveDemoChannel}
          copiedDemo={copiedDemo}
          onCopyDemo={handleCopyDemo}
        />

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
                {OPERATING_STEPS.map((step, idx) => {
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

        <FaqSection openFaq={openFaq} onToggleFaq={setOpenFaq} prefersReduced={prefersReduced} />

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
