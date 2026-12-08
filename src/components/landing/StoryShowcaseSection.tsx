import type { RefObject } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { EASE_OUT_EXPO, RevealBlock } from '../MotionPrimitives.tsx';
import { STORY_CHAPTERS } from './landingData.ts';

interface StoryShowcaseSectionProps {
  storyTriggerRef: RefObject<HTMLElement | null>;
  storyRailRef: RefObject<HTMLDivElement | null>;
  activeChapter: number;
  onSelectChapter: (index: number) => void;
  prefersReduced: boolean | null;
  isAuthenticated: boolean;
}

export function StoryShowcaseSection({
  storyTriggerRef,
  storyRailRef,
  activeChapter,
  onSelectChapter,
  prefersReduced,
  isAuthenticated,
}: StoryShowcaseSectionProps) {
  const currentChapter = STORY_CHAPTERS[activeChapter] || STORY_CHAPTERS[0];

  return (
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
                      onClick={() => onSelectChapter(idx)}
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
                      onClick={() => onSelectChapter(i)}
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
                      to={isAuthenticated ? '/dashboard' : '/register'}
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
  );
}
