import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import SidebarDrawer from './SidebarDrawer';
import { ArrowLeftRight, LogOut, Menu, Sun, Moon } from 'lucide-react';

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleToggleSidebar = () => {
    setIsSidebarOpen(true);
  };

  return (
    <header className="sticky top-0 z-40 bg-[var(--bg-base)]/90 backdrop-blur-md border-b border-[var(--border)] transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Left: Hamburger Menu & Brand */}
        <div className="flex items-center gap-2">
          {isAuthenticated && (
            <button
              onClick={handleToggleSidebar}
              className="p-2 -ml-1 text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--bg-surface)] active:bg-[var(--bg-elevated)] rounded-lg border border-[var(--border)]/60 hover:border-[var(--accent)]/50 transition flex items-center justify-center shadow-xs"
              title="Dashboard Menu"
              aria-label="Toggle Dashboard Menu"
            >
              <Menu className="w-5 h-5 stroke-[2.25]" />
            </button>
          )}

          {/* Brand */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-lg overflow-hidden flex items-center justify-center shadow-md shadow-[var(--accent)]/10 group-hover:scale-105 transition-transform bg-[var(--bg-surface)] border border-[var(--border)]">
              <img
                src={theme === 'dark' ? '/DarkLogo.svg' : '/LightLogo.svg'}
                alt="ShareTone Logo"
                className="w-full h-full object-cover"
                onError={(e) => {
                  // Fallback to JPG if SVG fails or has sizing issue
                  e.currentTarget.src = theme === 'dark' ? '/ShareToneDarklogo.jpg' : '/ShareToneLightLogo.jpg';
                }}
              />
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-[var(--accent)] via-[var(--accent-blue)] to-[var(--accent-purple)] bg-clip-text text-transparent">
                ShareTone
              </span>
              <span className="hidden sm:inline-block ml-2 text-xs font-semibold px-2 py-0.5 bg-[var(--bg-surface)] text-[var(--accent)] rounded-full border border-[var(--border)]">
                3-Person Flat
              </span>
            </div>
          </Link>
        </div>

        {/* Right: Theme Toggle + Auth Actions */}
        <div className="flex items-center gap-2">
          {/* ☀️ / 🌙 Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--bg-surface)] rounded-lg border border-[var(--border)]/60 hover:border-[var(--accent)]/50 transition-colors"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle theme"
          >
            {theme === 'dark'
              ? <Sun className="w-5 h-5" />
              : <Moon className="w-5 h-5" />
            }
          </button>

          {/* User Info & Actions */}
          {isAuthenticated && user ? (
            <button
              onClick={handleLogout}
              className="p-2 text-[var(--text-muted)] hover:text-[var(--negative)] hover:bg-[var(--negative)]/10 rounded-lg transition-colors"
              title="Log out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-semibold text-[var(--text-muted)] hover:text-[var(--accent)] px-3 py-1.5 transition"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="text-sm font-bold text-[var(--on-accent)] bg-[var(--accent)] hover:bg-[var(--accent)]/90 px-4 py-1.5 rounded-lg shadow-sm shadow-[var(--accent)]/20 transition"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Slide-out Sidebar Drawer */}
      <SidebarDrawer
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
    </header>
  );
}
