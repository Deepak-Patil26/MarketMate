import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BusinessModelContent } from '../components/BusinessModelContent.tsx';
import { BrandMark } from '../components/BrandMark.tsx';

export default function BusinessModelPage() {
  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#171717]">
      <header className="bg-white/92 backdrop-blur-md border-b border-[#E4DFD6] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-base font-bold text-[#171717] whitespace-nowrap font-display"
          >
            <BrandMark className="w-6 h-6" />
            <span>MarketMate AI</span>
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#52504C] hover:text-[#171717] transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Workspace</span>
          </Link>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <BusinessModelContent />
      </main>
    </div>
  );
}
