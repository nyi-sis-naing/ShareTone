import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../services/api';
import {
  X,
  ArrowLeftRight,
  History,
  BarChart3,
  Users,
  LogOut,
  Wallet,
} from 'lucide-react';
import { formatMMK, formatSignedMMK } from '../utils/format';

export default function SidebarDrawer({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [stats, setStats] = useState({
    balances: null,
    expensesCount: 0,
    settlementsCount: 0,
    usersCount: 3,
  });

  // Fetch live stats when drawer opens
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      Promise.all([
        api.get('/balances').catch(() => ({ data: {} })),
        api.get('/expenses').catch(() => ({ data: {} })),
        api.get('/settlements').catch(() => ({ data: {} })),
        api.get('/users').catch(() => ({ data: {} })),
      ]).then(([balRes, expRes, setRes, usrRes]) => {
        setStats({
          balances: balRes.data?.success ? balRes.data : null,
          expensesCount: expRes.data?.expenses?.length || 0,
          settlementsCount: setRes.data?.settlements?.length || 0,
          usersCount: usrRes.data?.users?.length || 3,
        });
      });
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const totalSpend = stats.balances?.totalHouseholdSpend || 0;
  const netBalance = stats.balances?.mySummary?.netBalance ?? 0;

  const handleNav = (path) => {
    onClose();
    navigate(path);
  };

  const handleLogout = () => {
    onClose();
    logout();
    navigate('/login');
  };

  const isCurrent = (path) => location.pathname === path;

  return createPortal(
    <div className="fixed inset-0 z-[9999] overflow-hidden text-[var(--text-primary)]">
      {/* Dark frosted backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[var(--bg-base)]/80 backdrop-blur-xs transition-opacity animate-fade-in"
      />

      {/* Slide-out Sidebar Drawer */}
      <aside className="fixed inset-y-0 left-0 max-w-full flex z-[10000]">
        <div className="w-80 max-w-[85vw] h-full bg-[var(--bg-deep)] border-r border-[var(--border)] shadow-2xl flex flex-col justify-between overflow-y-auto animate-slide-right">
          {/* Top Section */}
          <div className="p-5 space-y-5">
            {/* Drawer Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg overflow-hidden flex items-center justify-center shadow-md shadow-[var(--accent)]/10 bg-[var(--bg-surface)] border border-[var(--border)]">
                  <img
                    src={theme === 'dark' ? '/DarkLogo.svg' : '/LightLogo.svg'}
                    alt="ShareTone Logo"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = theme === 'dark' ? '/ShareToneDarklogo.jpg' : '/ShareToneLightLogo.jpg';
                    }}
                  />
                </div>
                <div>
                  <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-[var(--accent)] via-[var(--accent-blue)] to-[var(--accent-purple)] bg-clip-text text-transparent">
                    ShareTone
                  </span>
                  <span className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                    Dashboard Menu
                  </span>
                </div>
              </div>

              <button
                onClick={onClose}
                className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-bright)] hover:bg-[var(--bg-surface)] rounded-lg transition"
                title="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* User Profile Card */}
            {user && (
              <div className="p-3.5 bg-[var(--bg-surface)] rounded-lg border border-[var(--border)] shadow-2xs space-y-2.5">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--on-accent)] text-sm font-black ring-2 ring-[var(--border)] shadow-xs shrink-0"
                    style={{ backgroundColor: user.avatarColor || '#3B82F6' }}
                  >
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[var(--text-bright)] truncate">
                      {user.name}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] truncate">
                      {user.email}
                    </p>
                  </div>
                </div>

                {/* Net position pill */}
                <div className="pt-2 border-t border-[var(--border)]/80 flex items-center justify-between text-xs">
                  <span className="text-[var(--text-muted)] text-[11px] font-medium">Your Balance</span>
                  <span
                    className={`font-black px-2 py-0.5 rounded-lg border text-xs ${
                      netBalance > 0
                        ? 'bg-[var(--positive)]/15 text-[var(--positive)] border-[var(--positive)]/30'
                        : netBalance < 0
                        ? 'bg-[var(--negative)]/15 text-[var(--negative)] border-[var(--negative)]/30'
                        : 'bg-[var(--bg-elevated)] text-[var(--accent)] border-[var(--border)]'
                    }`}
                  >
                    {formatSignedMMK(netBalance)}
                  </span>
                </div>
              </div>
            )}

            {/* Navigation Menu Links */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[11px] font-bold text-[var(--text-dimmer)] uppercase tracking-wider px-2 block">
                Pages
              </span>

              {/* 1. Household Balances (Home Page) */}
              <button
                onClick={() => handleNav('/')}
                className={`w-full flex items-center justify-between p-3 rounded-lg border text-xs font-bold transition group ${
                  isCurrent('/')
                    ? 'bg-[var(--bg-surface)] border-[var(--accent)]/40 text-[var(--accent)] shadow-xs'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)] border-transparent hover:border-[var(--border)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Wallet className="w-4 h-4 stroke-[2.25]" />
                  <span>Household Balances</span>
                </div>
                {isCurrent('/') && (
                  <span className="text-[10px] font-black px-2 py-0.5 bg-[var(--accent)]/15 text-[var(--accent)] rounded-md border border-[var(--accent)]/25">
                    Current Page
                  </span>
                )}
              </button>

              {/* 2. Activity History */}
              <button
                onClick={() => handleNav('/history')}
                className={`w-full flex items-center justify-between p-3 rounded-lg border text-xs font-bold transition group ${
                  isCurrent('/history')
                    ? 'bg-[var(--bg-surface)] border-[var(--accent)]/40 text-[var(--accent)] shadow-xs'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)] border-transparent hover:border-[var(--border)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <History className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent)] transition" />
                  <span>Activity History</span>
                </div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--bg-surface)] text-[var(--text-muted)] border border-[var(--border)] group-hover:border-[var(--accent)]/30 group-hover:text-[var(--accent)] transition">
                  {stats.expensesCount + stats.settlementsCount}
                </span>
              </button>

              {/* 3. Household Overview */}
              <button
                onClick={() => handleNav('/overview')}
                className={`w-full flex items-center justify-between p-3 rounded-lg border text-xs font-bold transition group ${
                  isCurrent('/overview')
                    ? 'bg-[var(--bg-surface)] border-[var(--accent-blue)]/40 text-[var(--accent-blue)] shadow-xs'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-blue)] border-transparent hover:border-[var(--border)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <BarChart3 className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-blue)] transition" />
                  <span>Household Overview</span>
                </div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--bg-surface)] text-[var(--text-muted)] border border-[var(--border)] group-hover:border-[var(--accent-blue)]/30 group-hover:text-[var(--accent-blue)] transition">
                  {formatMMK(totalSpend)}
                </span>
              </button>

              {/* 4. Roommates in Flat */}
              <button
                onClick={() => handleNav('/roommates')}
                className={`w-full flex items-center justify-between p-3 rounded-lg border text-xs font-bold transition group ${
                  isCurrent('/roommates')
                    ? 'bg-[var(--bg-surface)] border-[var(--accent-purple)]/40 text-[var(--accent-purple)] shadow-xs'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent-purple)] border-transparent hover:border-[var(--border)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Users className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-purple)] transition" />
                  <span>Roommates in Flat</span>
                </div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--bg-surface)] text-[var(--text-muted)] border border-[var(--border)] group-hover:border-[var(--accent-purple)]/30 group-hover:text-[var(--accent-purple)] transition">
                  {stats.usersCount}
                </span>
              </button>
            </div>
          </div>

          {/* Footer with Sign Out */}
          <div className="p-5 border-t border-[var(--border)] bg-[var(--bg-deeper)]/60">
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-bold text-[var(--negative)] hover:bg-[var(--negative)]/15 border border-[var(--negative)]/20 transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out of ShareTone</span>
            </button>
          </div>
        </div>
      </aside>
    </div>,
    document.body
  );
}
