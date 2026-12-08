import { useMemo, type RefObject } from 'react';
import { AnimatePresence, motion, type MotionValue } from 'motion/react';
import { ArrowDown, ArrowRight, Check } from 'lucide-react';
import { EASE_OUT_EXPO, MagneticLink } from '../MotionPrimitives.tsx';
import { HERO_HEADLINE_LINES, HERO_TABS } from './landingData.ts';

interface HeroSectionProps {
  heroSectionRef: RefObject<HTMLElement | null>;
  heroImageRef: RefObject<HTMLImageElement | null>;
  prefersReduced: boolean | null;
  isAuthenticated: boolean;
  activePreview: (typeof HERO_TABS)[number]['id'];
  onSelectPreview: (id: (typeof HERO_TABS)[number]['id']) => void;
  floatingChipY: MotionValue<number>;
  consoleParallaxY: MotionValue<number>;
}

export function HeroSection({
  heroSectionRef,
  heroImageRef,
  prefersReduced,
  isAuthenticated,
  activePreview,
  onSelectPreview,
  floatingChipY,
  consoleParallaxY,
}: HeroSectionProps) {
  const currentPreview = useMemo(
    () => HERO_TABS.find((t) => t.id === activePreview) || HERO_TABS[0],
    [activePreview]
  );

  return (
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
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-xl transition-colors whitespace-nowrap shadow-[0_14px_30px_rgba(49,91,219,0.28)]"
              >
                <span>{isAuthenticated ? 'Open Dashboard' : 'Create Free Workspace'}</span>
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
                        onClick={() => onSelectPreview(tab.id)}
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
  );
}
