import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#F5F2EB] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-[#E4DFD6] rounded-2xl p-8 text-center space-y-4 shadow-[0_14px_36px_rgba(23,23,23,0.05)]">
        <p className="text-xs font-mono font-semibold text-[#315BDB]">404</p>
        <h1 className="text-2xl font-bold text-[#171717]">Page not found</h1>
        <p className="text-sm text-[#52504C]">
          The page you are looking for does not exist or has moved.
        </p>
        <Link
          to="/"
          className="inline-block px-5 py-2.5 bg-[#315BDB] hover:bg-[#2649B8] text-white text-sm font-semibold rounded-lg transition-colors"
        >
          Back to MarketMate AI
        </Link>
      </div>
    </div>
  );
}
