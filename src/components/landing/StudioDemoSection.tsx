import type { RefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Sparkles } from 'lucide-react';
import { EASE_OUT_EXPO, RevealBlock } from '../MotionPrimitives.tsx';
import { SHOWCASE_CARDS, STUDIO_DEMOS } from './landingData.ts';

const STUDIO_CHANNEL_KEYS = Object.keys(STUDIO_DEMOS) as Array<keyof typeof STUDIO_DEMOS>;

interface StudioDemoSectionProps {
  horizontalWrapRef: RefObject<HTMLDivElement | null>;
  horizontalTrackRef: RefObject<HTMLDivElement | null>;
  horizontalProgressRef: RefObject<HTMLDivElement | null>;
  activeDemoChannel: keyof typeof STUDIO_DEMOS;
  onSelectChannel: (channel: keyof typeof STUDIO_DEMOS) => void;
  copiedDemo: boolean;
  onCopyDemo: () => void;
}

export function StudioDemoSection({
  horizontalWrapRef,
  horizontalTrackRef,
  horizontalProgressRef,
  activeDemoChannel,
  onSelectChannel,
  copiedDemo,
  onCopyDemo,
}: StudioDemoSectionProps) {
  const currentStudioDemo = STUDIO_DEMOS[activeDemoChannel];

  return (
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
              {STUDIO_CHANNEL_KEYS.map((channel) => {
                const active = activeDemoChannel === channel;
                return (
                  <button
                    key={channel}
                    type="button"
                    onClick={() => onSelectChannel(channel)}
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
                  onClick={onCopyDemo}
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
  );
}
