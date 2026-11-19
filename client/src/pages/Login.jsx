import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LogIn, AlertCircle, Loader2, Zap } from 'lucide-react';

const QUICK_USERS = [
  { name: 'NSN (me)', email: 'nyi@gmail.com', color: 'var(--accent-blue)' },
  { name: 'WMO', email: 'wine@gmail.com', color: 'var(--accent-purple)' },
  { name: 'YYP', email: 'yair@gmail.com', color: '#ecc48d' },
];

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState('');

  const { login } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setLocalError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setLocalError('');

    const res = await login(email, password);
    setLoading(false);

    if (res.success) {
      navigate('/');
    } else {
      setLocalError(res.message);
    }
  };

  const handleQuickLogin = async (quickEmail) => {
    setEmail(quickEmail);
    setPassword('password123');
    setLoading(true);
    setLocalError('');

    const res = await login(quickEmail, 'password123');
    setLoading(false);

    if (res.success) {
      navigate('/');
    } else {
      setLocalError(res.message);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12 text-[var(--text-primary)]">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="w-16 h-16 rounded-xl overflow-hidden flex items-center justify-center mx-auto shadow-lg shadow-[var(--accent)]/10 mb-3 bg-[var(--bg-surface)] border border-[var(--border)]">
            <img
              src={theme === 'dark' ? '/DarkLogo.svg' : '/LightLogo.svg'}
              alt="ShareTone Logo"
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.src = theme === 'dark' ? '/ShareToneDarklogo.jpg' : '/ShareToneLightLogo.jpg';
              }}
            />
          </div>
          <h1 className="text-2xl font-black text-[var(--text-bright)] tracking-tight">
            Welcome to ShareTone
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Log in to manage 3-way household expenses & balances
          </p>
        </div>

        {/* Quick Roommate Switcher Card */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-lg p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--accent)] uppercase tracking-wider mb-2.5">
            <Zap className="w-3.5 h-3.5 text-[var(--accent)] stroke-[2.25]" />
            <span>1-Click Roommate Login</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {QUICK_USERS.map((roommate) => (
              <button
                key={roommate.email}
                type="button"
                onClick={() => handleQuickLogin(roommate.email)}
                disabled={loading}
                className="flex flex-col items-center p-2.5 bg-[var(--bg-deep)] rounded-lg border border-[var(--border)] hover:border-[var(--accent)] hover:shadow-xs transition text-center group disabled:opacity-50"
              >
                <div
                  className="w-7 h-7 rounded-full text-[var(--on-accent)] text-xs font-black flex items-center justify-center mb-1 group-hover:scale-105 transition-transform ring-1 ring-[var(--border)]"
                  style={{ backgroundColor: roommate.color }}
                >
                  {roommate.name.charAt(0)}
                </div>
                <span className="text-xs font-bold text-[var(--text-bright)] line-clamp-1">
                  {roommate.name.split(' ')[0]}
                </span>
                <span className="text-[10px] text-[var(--text-dimmer)]">Quick sign in</span>
              </button>
            ))}
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-[var(--bg-surface)] rounded-lg p-6 shadow-sm border border-[var(--border)]">
          <form onSubmit={handleSubmit} className="space-y-4">
            {localError && (
              <div className="p-3 bg-[var(--negative)]/15 border border-[var(--negative)]/30 rounded-lg text-[var(--negative)] text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{localError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                placeholder="nyi@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[var(--bg-base)] border border-[var(--border)] text-[var(--text-bright)] rounded-lg focus:bg-[var(--bg-base)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)] transition"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                Password
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[var(--bg-base)] border border-[var(--border)] text-[var(--text-bright)] rounded-lg focus:bg-[var(--bg-base)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)] transition"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-[var(--accent)] hover:bg-[var(--accent)]/90 active:bg-[#68c9b8] text-[var(--on-accent)] font-black rounded-lg shadow-md shadow-[var(--accent)]/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 stroke-[2.5]" />
                  Sign In
                </>
              )}
            </button>
          </form>

          <div className="mt-5 text-center text-xs text-[var(--text-muted)]">
            Don't have an account?{' '}
            <Link to="/register" className="font-bold text-[var(--accent)] hover:underline">
              Sign up here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
