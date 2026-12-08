import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { EASE_OUT_EXPO, RevealBlock } from '../MotionPrimitives.tsx';
import { FAQS } from './landingData.ts';

interface FaqSectionProps {
  openFaq: number | null;
  onToggleFaq: (index: number | null) => void;
  prefersReduced: boolean | null;
}

export function FaqSection({ openFaq, onToggleFaq, prefersReduced }: FaqSectionProps) {
  return (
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
                  onClick={() => onToggleFaq(isOpen ? null : idx)}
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
  );
}
