import { motion, useReducedMotion } from 'motion/react';
import { Check, Minus } from 'lucide-react';
import { EASE_OUT_EXPO, RevealBlock } from './MotionPrimitives.tsx';

const TARGET_CUSTOMERS = [
  {
    index: '01',
    title: 'Cafes, Bakeries & Restaurants',
    detail: 'Promote daily specials, morning coffee combos, weekend brunch menus, and local pickups.',
  },
  {
    index: '02',
    title: 'Local Retail & Boutique Shops',
    detail: 'Turn occasional walk-in shoppers into returning buyers with seasonal bundles and loyalty perks.',
  },
  {
    index: '03',
    title: 'Home-Based Businesses',
    detail: 'Write WhatsApp catalog updates, Instagram captions, and festival promos in minutes.',
  },
  {
    index: '04',
    title: 'Salons & Independent Services',
    detail: 'Fill quiet mid-week booking windows using targeted win-back offers for inactive clients.',
  },
  {
    index: '05',
    title: 'Independent Online Sellers',
    detail: 'Draft product descriptions, compare channel spend, and evaluate campaign conversion rates.',
  },
  {
    index: '06',
    title: 'Neighborhood Specialty Grocers',
    detail: 'Protect thin retail margins with automated max-discount and remaining-margin guardrails.',
  },
];

const PLANS = [
  {
    name: 'Free',
    audience: 'For getting started',
    price: '$0',
    cadence: 'per month',
    limit: '25 AI generations / month',
    features: [
      'Business profile & up to 25 catalog items',
      'Explainable 7-rule customer segmentation',
      'Manual campaign & performance metric ledger',
      'Margin-guarded promotional offer calculator',
    ],
  },
  {
    name: 'Starter',
    audience: 'For active local businesses',
    price: '$19',
    cadence: 'per month (Planned)',
    limit: '150 AI generations / month',
    highlighted: true,
    features: [
      'Unlimited products & customer CRM records',
      'Full AI campaign strategy, schedule & budget split',
      'CSV customer & performance metric imports',
      'Saved content library & AI campaign diagnostics',
    ],
  },
  {
    name: 'Professional',
    audience: 'For multi-channel operators',
    price: '$49',
    cadence: 'per month (Planned)',
    limit: '600 AI generations / month',
    features: [
      'Higher monthly AI diagnostic & copy quota',
      'Additional AI credit packs when needed',
      'Multi-location team roadmap support',
      'Planned direct social & e-commerce connectors',
    ],
  },
];

const COMPETITOR_ROWS = [
  {
    capability: 'AI Content Generation',
    marketmate: 'Grounded in saved business profile, product margin & local language',
    canva: 'Design-first copy tools',
    hootsuite: 'Social caption assistant',
    buffer: 'Basic AI post rewriter',
    generalAi: 'Unstructured blank prompt',
  },
  {
    capability: 'Campaign Planning',
    marketmate: 'Strategy, channel budget split, schedule & checklist in one flow',
    canva: 'Visual templates only',
    hootsuite: 'Publishing calendar',
    buffer: 'Post queue',
    generalAi: 'Manual copy-paste prompting',
  },
  {
    capability: 'Customer Segmentation',
    marketmate: 'Explainable RFM + discount sensitivity rules with consent tracking',
    canva: 'Not included',
    hootsuite: 'Inbox tags',
    buffer: 'Not included',
    generalAi: 'Not included',
  },
  {
    capability: 'Offer Margin Guardrails',
    marketmate: 'Server-enforced profit margin and max-discount validation',
    canva: 'Not included',
    hootsuite: 'Not included',
    buffer: 'Not included',
    generalAi: 'No automated margin math',
  },
  {
    capability: 'Marketing Analytics',
    marketmate: 'MongoDB aggregation of stored metrics, CTR, conversions & ROAS',
    canva: 'Basic link clicks',
    hootsuite: 'Channel engagement stats',
    buffer: 'Channel engagement stats',
    generalAi: 'Manual file upload only',
  },
];

export function BusinessModelContent() {
  const prefersReduced = useReducedMotion();

  return (
    <div className="space-y-24">
      {/* Target Customers */}
      <section className="space-y-10">
        <RevealBlock className="max-w-2xl space-y-2.5" direction="up">
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#315BDB]">
            Who It Serves
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#171717] tracking-tight text-balance">
            Built for owners running real shops without a marketing team
          </h2>
          <p className="text-[15px] text-[#52504C] leading-relaxed">
            Replace fragmented spreadsheets, ad-hoc prompts, and guesswork discounts with one
            structured marketing workspace.
          </p>
        </RevealBlock>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#E4DFD6] rounded-xl overflow-hidden bg-white">
          {TARGET_CUSTOMERS.map((item, idx) => (
            <motion.div
              key={item.title}
              initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 16 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.45, delay: idx * 0.055, ease: EASE_OUT_EXPO }}
              whileHover={prefersReduced ? undefined : { backgroundColor: 'rgba(245, 242, 235, 0.7)' }}
              className="group p-6 sm:p-7 border-r border-b border-[#E4DFD6] bg-white space-y-2.5 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-semibold text-[#315BDB]">{item.index}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#E4DFD6] group-hover:bg-[#315BDB] transition-colors" />
              </div>
              <h3 className="text-base font-semibold text-[#171717] group-hover:text-[#315BDB] transition-colors">
                {item.title}
              </h3>
              <p className="text-sm text-[#52504C] leading-relaxed">{item.detail}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Pricing & Revenue Model */}
      <section id="pricing" className="space-y-10">
        <RevealBlock
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4DFD6]"
          direction="up"
        >
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#315BDB]">
              Pricing Architecture
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#171717] tracking-tight">
              Predictable tiers sized for independent budgets
            </h2>
          </div>
          <p className="text-xs text-[#52504C] max-w-sm leading-relaxed">
            Demo billing notice: no payment gateway is active in this release. You can preview tier
            quotas inside Settings without collecting real charges.
          </p>
        </RevealBlock>

        <div className="grid md:grid-cols-3 gap-6">
          {PLANS.map((plan, idx) => (
            <motion.div
              key={plan.name}
              initial={
                prefersReduced
                  ? false
                  : { opacity: 0, y: idx === 1 ? 28 : 18, scale: idx === 1 ? 0.97 : 1 }
              }
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.5, delay: idx * 0.09, ease: EASE_OUT_EXPO }}
              whileHover={prefersReduced ? undefined : { y: -4 }}
              className={`rounded-2xl border p-6 sm:p-7 flex flex-col justify-between transition-all ${
                plan.highlighted
                  ? 'bg-[#171717] text-[#F5F2EB] border-[#171717] shadow-[0_24px_56px_rgba(23,23,23,0.18)] hover:border-[#315BDB]'
                  : 'bg-white text-[#171717] border-[#E4DFD6] hover:border-[#315BDB]/50'
              }`}
            >
              <div className="space-y-5">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className={`text-lg font-bold ${
                        plan.highlighted ? 'text-[#F5F2EB]' : 'text-[#171717]'
                      }`}
                    >
                      {plan.name}
                    </h3>
                    {plan.highlighted && (
                      <span className="text-[11px] font-mono uppercase tracking-wider text-[#DCD7F5]">
                        Recommended
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-xs ${
                      plan.highlighted ? 'text-[#A7A29A]' : 'text-[#76726A]'
                    }`}
                  >
                    {plan.audience}
                  </p>
                </div>

                <div
                  className={`pb-5 border-b ${
                    plan.highlighted ? 'border-[#292929]' : 'border-[#E4DFD6]'
                  }`}
                >
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={`text-4xl font-bold tabular-nums tracking-tight ${
                        plan.highlighted ? 'text-white' : 'text-[#171717]'
                      }`}
                    >
                      {plan.price}
                    </span>
                    <span
                      className={`text-xs ${
                        plan.highlighted ? 'text-[#A7A29A]' : 'text-[#76726A]'
                      }`}
                    >
                      {plan.cadence}
                    </span>
                  </div>
                  <p
                    className={`text-xs font-mono mt-2 ${
                      plan.highlighted ? 'text-[#E78B58]' : 'text-[#315BDB]'
                    }`}
                  >
                    {plan.limit}
                  </p>
                </div>

                <ul className="space-y-3">
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className={`flex items-start gap-2.5 text-sm ${
                        plan.highlighted ? 'text-[#F5F2EB]/90' : 'text-[#52504C]'
                      }`}
                    >
                      <Check
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          plan.highlighted ? 'text-[#DCD7F5]' : 'text-[#315BDB]'
                        }`}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Competitor Feature Overview */}
      <section className="space-y-6">
        <RevealBlock className="space-y-2 max-w-2xl" direction="up">
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#315BDB]">
            Feature Comparison
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#171717] tracking-tight">
            How MarketMate compares to general tools
          </h2>
          <p className="text-sm text-[#52504C]">
            Comparing MarketMate AI’s integrated workflow against standalone design, scheduling, and
            general chat tools.
          </p>
        </RevealBlock>

        <RevealBlock
          direction="scale"
          className="bg-white border border-[#E4DFD6] rounded-2xl overflow-hidden shadow-[0_8px_24px_rgba(23,23,23,0.04)]"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[#E4DFD6] bg-[#F5F2EB]/70 text-xs font-medium text-[#52504C]">
                  <th className="py-4 px-5">Capability</th>
                  <th className="py-4 px-5 text-[#315BDB] font-semibold bg-[#DCD7F5]/30">
                    MarketMate AI
                  </th>
                  <th className="py-4 px-5">Canva</th>
                  <th className="py-4 px-5">Hootsuite</th>
                  <th className="py-4 px-5">Buffer</th>
                  <th className="py-4 px-5">General AI Chat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8DF] text-[13px]">
                {COMPETITOR_ROWS.map((row, idx) => (
                  <motion.tr
                    key={row.capability}
                    initial={prefersReduced ? false : { opacity: 0, x: -12 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: '-20px' }}
                    transition={{ duration: 0.35, delay: idx * 0.05, ease: EASE_OUT_EXPO }}
                    className="hover:bg-[#F5F2EB]/40 transition-colors"
                  >
                    <td className="py-4 px-5 font-semibold text-[#171717]">{row.capability}</td>
                    <td className="py-4 px-5 text-[#171717] font-medium bg-[#DCD7F5]/25">
                      {row.marketmate}
                    </td>
                    <td className="py-4 px-5 text-[#52504C]">
                      {row.canva === 'Not included' ? (
                        <span className="inline-flex items-center gap-1 text-[#A7A29A]">
                          <Minus className="w-3.5 h-3.5" /> Not included
                        </span>
                      ) : (
                        row.canva
                      )}
                    </td>
                    <td className="py-4 px-5 text-[#52504C]">
                      {row.hootsuite === 'Not included' ? (
                        <span className="inline-flex items-center gap-1 text-[#A7A29A]">
                          <Minus className="w-3.5 h-3.5" /> Not included
                        </span>
                      ) : (
                        row.hootsuite
                      )}
                    </td>
                    <td className="py-4 px-5 text-[#52504C]">
                      {row.buffer === 'Not included' ? (
                        <span className="inline-flex items-center gap-1 text-[#A7A29A]">
                          <Minus className="w-3.5 h-3.5" /> Not included
                        </span>
                      ) : (
                        row.buffer
                      )}
                    </td>
                    <td className="py-4 px-5 text-[#52504C]">{row.generalAi}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </RevealBlock>
      </section>
    </div>
  );
}
