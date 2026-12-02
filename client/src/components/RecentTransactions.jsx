import { useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  LayoutGrid,
  List,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  Zap,
  Building2,
  UtensilsCrossed,
  Layers,
  Tv,
  Tag,
  Receipt,
  CheckCircle2,
  Users,
  Sparkles,
} from 'lucide-react';
import { formatNumber } from '../utils/format';
import { formatRelativeTime, isWithinLastDays } from '../utils/date';

const CATEGORY_ICONS = {
  Groceries: ShoppingBag,
  Utilities: Zap,
  Rent: Building2,
  Dining: UtensilsCrossed,
  Household: Layers,
  Entertainment: Tv,
  Other: Tag,
};

export default function RecentTransactions({
  expenses = [],
  settlements = [],
  currentUser,
  onSelectActivity,
  initialViewMode = 'squares',
  allowModeSwitch = true,
  showViewAllLink = true,
  maxItems = 5,
  daysWindow = 7,
  onAddExpenseClick,
}) {
  const [viewMode, setViewMode] = useState(initialViewMode);
  const scrollContainerRef = useRef(null);

  // Combine, filter to the last 7 days, and take up to maxItems
  const recentItems = useMemo(() => {
    const combined = [
      ...expenses.map((e) => ({
        ...e,
        activityType: 'expense',
        sortTime: new Date(e.createdAt || e.date).getTime(),
        displayDate: e.date || e.createdAt,
      })),
      ...settlements.map((s) => ({
        ...s,
        activityType: 'settlement',
        sortTime: new Date(s.createdAt || s.date).getTime(),
        displayDate: s.date || s.createdAt,
      })),
    ];

    // Filter to last 7 days based on date or createdAt
    const inWindow = combined.filter((item) => {
      const matchDate = isWithinLastDays(item.date, daysWindow);
      const matchCreated = item.createdAt ? isWithinLastDays(item.createdAt, daysWindow) : false;
      return matchDate || matchCreated;
    });

    // Sort newest first
    inWindow.sort((a, b) => b.sortTime - a.sortTime);

    return inWindow.slice(0, maxItems);
  }, [expenses, settlements, daysWindow, maxItems]);

  const handleScroll = (direction) => {
    if (!scrollContainerRef.current) return;
    const offset = direction === 'left' ? -220 : 220;
    scrollContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <div className="space-y-3.5">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="w-8 h-8 rounded-lg bg-[var(--accent)]/15 text-[var(--accent)] flex items-center justify-center border border-[var(--accent)]/30">
            <Clock className="w-4 h-4 stroke-[2.25]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-[var(--text-bright)] tracking-tight">
                Recently Added
              </h2>
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30">
                Last 7 Days
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Latest transactions recorded across your flatmates
            </p>
          </div>
        </div>

        {/* View Controls & Action Link */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Mode Switcher (Squares vs List) */}
          {allowModeSwitch && recentItems.length > 0 && (
            <div className="flex items-center gap-1 bg-[var(--bg-base)] p-1 rounded-lg border border-[var(--border)]">
              <button
                type="button"
                onClick={() => setViewMode('squares')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md transition flex items-center gap-1.5 ${
                  viewMode === 'squares'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent)] border border-[var(--border)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                title="Square Cards (Scroll Horizontal)"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md transition flex items-center gap-1.5 ${
                  viewMode === 'list'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent)] border border-[var(--border)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                title="List View (Scroll Vertical)"
              >
                <List className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">List</span>
              </button>
            </div>
          )}

          {/* Left/Right scroll buttons for Squares mode on desktop */}
          {allowModeSwitch && viewMode === 'squares' && recentItems.length > 2 && (
            <div className="hidden sm:flex items-center gap-1">
              <button
                onClick={() => handleScroll('left')}
                className="p-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-bright)] border border-[var(--border)] transition shadow-2xs"
                title="Scroll left"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleScroll('right')}
                className="p-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-bright)] border border-[var(--border)] transition shadow-2xs"
                title="Scroll right"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* View All History Link */}
          {showViewAllLink && (
            <Link
              to="/history"
              className="text-xs font-bold text-[var(--accent)] hover:underline flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-[var(--bg-surface)] transition"
            >
              <span>View All History</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Main Content */}
      {recentItems.length === 0 ? (
        <div className="p-8 text-center bg-[var(--bg-surface)] rounded-xl border border-[var(--border)] shadow-2xs text-[var(--text-muted)] space-y-2">
          <div className="w-10 h-10 rounded-full bg-[var(--bg-elevated)] flex items-center justify-center mx-auto text-[var(--text-dimmer)]">
            <Sparkles className="w-5 h-5 text-[var(--accent)]/60" />
          </div>
          <p className="text-sm font-bold text-[var(--text-bright)]">
            No transactions in the last 7 days
          </p>
          <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
            New expenses and debt repayments recorded this week will appear here automatically.
          </p>
          {onAddExpenseClick && (
            <div className="pt-2">
              <button
                onClick={onAddExpenseClick}
                className="text-xs font-bold text-[var(--accent)] hover:underline"
              >
                + Add an Expense Now
              </button>
            </div>
          )}
        </div>
      ) : viewMode === 'squares' ? (
        /* SQUARES MODE: Side-by-side horizontal scroll */
        <div
          ref={scrollContainerRef}
          className="flex gap-3.5 sm:gap-4 overflow-x-auto pb-2 pt-0.5 scrollbar-thin scroll-smooth snap-x"
        >
          {recentItems.map((item) => {
            const isSettlement = item.activityType === 'settlement';
            const IconComponent = isSettlement
              ? CheckCircle2
              : CATEGORY_ICONS[item.category] || Receipt;
            const isPayerMe = isSettlement
              ? item.payer?._id === currentUser?._id
              : item.paidBy?._id === currentUser?._id;
            const splitCount = item.splitBetween?.length || 1;
            const relativeTime = formatRelativeTime(item.createdAt || item.date);

            return (
              <div
                key={`recent-${item.activityType}-${item._id}`}
                onClick={() => onSelectActivity && onSelectActivity(item)}
                className="w-52 sm:w-60 shrink-0 snap-start p-3 sm:p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] hover:border-[var(--accent)]/60 hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between select-none relative overflow-hidden"
              >
                {/* Accent top stripe */}
                <div
                  className={`absolute top-0 left-0 right-0 h-1 ${
                    isSettlement
                      ? 'bg-[var(--positive)]'
                      : 'bg-gradient-to-r from-[var(--accent)] to-[var(--accent-blue)]'
                  }`}
                />

                {/* Top Section: Logo/Icon on left, Description & Payer beside it */}
                <div className="flex items-start gap-2.5 pt-0.5">
                  <div
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0 border transition group-hover:scale-105 ${
                      isSettlement
                        ? 'bg-[var(--positive)]/15 text-[var(--positive)] border-[var(--positive)]/30'
                        : 'bg-[var(--accent)]/15 text-[var(--accent)] border-[var(--accent)]/30'
                    }`}
                  >
                    <IconComponent className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.25]" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4
                      className="font-extrabold text-[var(--text-bright)] text-xs sm:text-sm tracking-tight line-clamp-2 group-hover:text-[var(--accent)] transition-colors leading-snug"
                      title={isSettlement ? `${item.payer?.name} paid ${item.receiver?.name}` : item.title}
                    >
                      {isSettlement
                        ? `${item.payer?.name} paid ${item.receiver?.name}`
                        : item.title}
                    </h4>

                    <p className="text-[10px] sm:text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                      {isSettlement ? (
                        <span>To {item.receiver?.name}</span>
                      ) : (
                        <span>
                          {isPayerMe ? 'You' : item.paidBy?.name} •{' '}
                          {item.splitType === 'custom' ? 'Custom' : `${splitCount}w`}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                {/* Middle: Relative time badge right-aligned above the dividing line */}
                <div className="flex justify-end mt-2.5 mb-1">
                  <span className="text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-deep)] text-[var(--text-muted)] border border-[var(--border)]">
                    {relativeTime}
                  </span>
                </div>

                {/* Bottom Row: Amount in MMK & Details arrow */}
                <div className="pt-2 border-t border-[var(--border)]/80 flex items-center justify-between">
                  <div className="flex items-baseline gap-1">
                    <span
                      className={`text-sm sm:text-base font-black tracking-tight ${
                        isSettlement ? 'text-[var(--positive)]' : 'text-[var(--accent)]'
                      }`}
                    >
                      {formatNumber(item.amount)}
                    </span>
                    <span
                      className={`text-[9px] font-bold ${
                        isSettlement ? 'text-[var(--positive)]/80' : 'text-[var(--accent)]/80'
                      }`}
                    >
                      MMK
                    </span>
                  </div>

                  <span className="text-[10px] sm:text-[11px] font-bold text-[var(--text-dimmer)] group-hover:text-[var(--accent)] transition-colors flex items-center gap-0.5">
                    <span>Details</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* LIST MODE: Vertical stacked rows */
        <div className="divide-y divide-[var(--border)] bg-[var(--bg-surface)] rounded-xl border border-[var(--border)] overflow-hidden shadow-xs">
          {recentItems.map((item) => {
            const isSettlement = item.activityType === 'settlement';
            const IconComponent = isSettlement
              ? CheckCircle2
              : CATEGORY_ICONS[item.category] || Receipt;
            const isPayerMe = isSettlement
              ? item.payer?._id === currentUser?._id
              : item.paidBy?._id === currentUser?._id;
            const splitCount = item.splitBetween?.length || 1;
            const relativeTime = formatRelativeTime(item.createdAt || item.date);

            return (
              <div
                key={`recent-list-${item.activityType}-${item._id}`}
                onClick={() => onSelectActivity && onSelectActivity(item)}
                className="p-3.5 sm:p-4 hover:bg-[var(--bg-elevated)]/60 transition flex items-center justify-between gap-3 cursor-pointer group"
              >
                {/* Left side: Icon + Title & Info */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border transition group-hover:scale-105 ${
                      isSettlement
                        ? 'bg-[var(--positive)]/15 text-[var(--positive)] border-[var(--positive)]/30'
                        : 'bg-[var(--accent)]/15 text-[var(--accent)] border-[var(--accent)]/30'
                    }`}
                  >
                    <IconComponent className="w-4 h-4 stroke-[2.25]" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-extrabold text-[var(--text-bright)] text-xs sm:text-sm truncate group-hover:text-[var(--accent)] transition-colors">
                        {isSettlement
                          ? `${item.payer?.name} paid ${item.receiver?.name}`
                          : item.title}
                      </h4>
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-[var(--bg-deep)] text-[var(--text-muted)] border border-[var(--border)] shrink-0">
                        {relativeTime}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                      {isSettlement ? (
                        <span>Settlement repayment</span>
                      ) : (
                        <>
                          <span>
                            Paid by{' '}
                            <strong className="text-[var(--text-primary)] font-semibold">
                              {isPayerMe ? 'You' : item.paidBy?.name}
                            </strong>
                          </span>
                          <span className="text-[var(--text-dimmer)]">•</span>
                          <span className="flex items-center gap-1">
                            <Users className="w-3 h-3 text-[var(--text-dimmer)]" />
                            <span>
                              {item.splitType === 'custom'
                                ? `Custom split (${splitCount})`
                                : `Split ${splitCount} ways`}
                            </span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right side: Amount & details action */}
                <div className="text-right shrink-0 flex items-center gap-2 sm:gap-3">
                  <div className="flex items-baseline justify-end gap-1">
                    <span
                      className={`font-black text-sm sm:text-base ${
                        isSettlement ? 'text-[var(--positive)]' : 'text-[var(--accent)]'
                      }`}
                    >
                      {formatNumber(item.amount)}
                    </span>
                    <span
                      className={`text-[10px] font-bold ${
                        isSettlement ? 'text-[var(--positive)]/80' : 'text-[var(--accent)]/80'
                      }`}
                    >
                      MMK
                    </span>
                  </div>

                  <ArrowRight className="w-3.5 h-3.5 text-[var(--text-dimmer)] group-hover:text-[var(--accent)] group-hover:translate-x-0.5 transition-all hidden sm:block" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
