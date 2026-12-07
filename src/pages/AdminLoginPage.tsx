import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { motion } from 'motion/react';
import { apiClient, getApiErrorMessage } from '../api/client.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';

export default function AdminLoginPage() {
  const { login, claimAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [adminClaimed, setAdminClaimed] = useState<boolean | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiClient
      .get('/auth/admin/status')
      .then((res) => setAdminClaimed(Boolean(res.data?.data?.adminClaimed)))
      .catch(() => setAdminClaimed(true));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (adminClaimed === false) {
        await claimAdmin(name, email, password);
        showToast('Platform Administrator account initialized.', 'success');
        navigate('/admin');
      } else {
        const user = await login(email, password);
        if (user.role !== 'admin') {
          setError('This account does not have Platform Admin privileges.');
          return;
        }
        showToast('Signed in to Platform Admin Console.', 'success');
        navigate('/admin');
      }
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#171717] text-[#F5F2EB] flex flex-col justify-center py-12 px-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-md w-full mx-auto space-y-6"
      >
        <div className="space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[#292929] border border-[#363636] text-[#DCD7F5] flex items-center justify-center">
            <Shield className="w-4 h-4" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight pt-1">
            {adminClaimed === false ? 'Claim Platform Admin Account' : 'Platform Admin Sign In'}
          </h1>
          <p className="text-sm text-[#A7A29A]">
            {adminClaimed === false
              ? 'First-run setup: create the single Platform Administrator account for this deployment.'
              : 'Access platform-level business statistics, user management, and AI usage logs.'}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white text-[#171717] border border-[#E4DFD6] rounded-2xl p-6 sm:p-7 space-y-4 shadow-[0_24px_60px_rgba(0,0,0,0.4)]"
        >
          {error && (
            <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] p-3 text-sm">
              {error}
            </div>
          )}

          {adminClaimed === false && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#52504C]">Admin Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mm-input"
                placeholder="Platform Administrator"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#52504C]">Admin Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mm-input"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#52504C]">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mm-input"
            />
          </div>

          <button
            type="submit"
            disabled={busy || adminClaimed === null}
            className="w-full py-2.5 px-4 bg-[#315BDB] hover:bg-[#2649B8] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {busy
              ? 'Processing...'
              : adminClaimed === false
                ? 'Initialize Admin Account'
                : 'Sign In as Admin'}
          </button>
        </form>

        <p className="text-xs text-[#A7A29A]">
          <Link to="/login" className="hover:text-[#F5F2EB]">
            Return to Owner Sign In
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
