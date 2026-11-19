import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { UserPlus, AlertCircle, Loader2 } from 'lucide-react';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState('');

  const { register } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setLocalError('Please fill in all fields');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    setLocalError('');

    const res = await register(name, email, password);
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
            Join ShareTone
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Create an account to join your flatmates
          </p>
        </div>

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
                Full Name
              </label>
              <input
                type="text"
                placeholder="Alex Morgan"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[var(--bg-base)] border border-[var(--border)] text-[var(--text-bright)] rounded-lg focus:bg-[var(--bg-base)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)] transition"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                placeholder="alex@example.com"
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
                placeholder="At least 6 characters"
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
                  Creating Account...
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4 stroke-[2.5]" />
                  Create Account
                </>
              )}
            </button>
          </form>

          <div className="mt-5 text-center text-xs text-[var(--text-muted)]">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[var(--accent)] hover:underline">
              Sign in here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
