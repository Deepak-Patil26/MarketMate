import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { BrandMark } from '../BrandMark.tsx';
import { EASE_OUT_EXPO } from '../MotionPrimitives.tsx';
import { HEADER_NAV_ITEMS } from './landingData.ts';

interface LandingHeaderProps {
  headerElevated: boolean;
  mobileMenu: boolean;
  onToggleMobileMenu: () => void;
  onCloseMobileMenu: () => void;
  userRole?: string;
  isAuthenticated: boolean;
}

export function LandingHeader({
  headerElevated,
  mobileMenu,
  onToggleMobileMenu,
  onCloseMobileMenu,
  userRole,
  isAuthenticated,
}: LandingHeaderProps) {
  return (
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
          {HEADER_NAV_ITEMS.map((item) => (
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
          {isAuthenticated ? (
            <Link
              to={userRole === 'admin' ? '/admin' : '/dashboard'}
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
            onClick={onToggleMobileMenu}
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
            {HEADER_NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={onCloseMobileMenu}
                className="block py-1.5 text-[#52504C]"
              >
                {item.label}
              </a>
            ))}
            {!isAuthenticated && (
              <Link
                to="/login"
                onClick={onCloseMobileMenu}
                className="block py-1.5 font-semibold text-[#315BDB]"
              >
                Sign In
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
