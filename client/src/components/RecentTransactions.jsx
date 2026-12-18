import { useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  LayoutGrid,
  List,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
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
  Pencil,
  Trash2,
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
  onEditActivity,
  onDeleteActivity,
  deletingId = null,
}) {
  const [viewMode, setViewMode] = useState(initialViewMode);
  const [expandedItemIds, setExpandedItemIds] = useState({});
  const scrollContainerRef = useRef(null);

  const toggleExpandItems = (id) => {
    setExpandedItemIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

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
                    {item.createdBy?.name && (
                      <p className="text-[9px] sm:text-[10px] text-[var(--text-dimmer)] truncate mt-0.5">
                        Added by {item.createdBy._id === currentUser?._id ? 'You' : item.createdBy.name}
                      </p>
                    )}
                  </div>
                </div>

                {/* Middle: Item count + Edited badge + Relative time badge */}
                <div className="flex items-center justify-between gap-1.5 mt-2.5 mb-1">
                  <div className="flex items-center gap-1 min-w-0 flex-wrap">
                    {!isSettlement && Array.isArray(item.items) && item.items.length > 0 && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[var(--accent)]/12 text-[var(--accent)] border border-[var(--accent)]/30 shrink-0">
                        {item.items.length} items
                      </span>
                    )}
                    {(item.editHistory?.length > 0 || item.isEdited) && (
                      <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#ecc48d]/15 text-[#ecc48d] border border-[#ecc48d]/30">
                        Edited
                      </span>
                    )}
                  </div>
                  <span className="text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-deep)] text-[var(--text-muted)] border border-[var(--border)] shrink-0">
                    {relativeTime}
                  </span>
                </div>

                {/* Bottom Row: Amount in MMK & Quick actions */}
                <div className="pt-2 border-t border-[var(--border)]/80 flex items-center justify-between gap-2">
                  <div className="flex items-baseline gap-1 min-w-0">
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

                  {onEditActivity || onDeleteActivity ? (
                    <div className="flex items-center gap-1 shrink-0">
                      {onEditActivity && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditActivity(item);
                          }}
                          disabled={deletingId === item._id}
                          className="p-1 text-[var(--text-dimmer)] hover:text-[var(--accent)] hover:bg-[var(--accent)]/15 rounded-md transition"
                          title={isSettlement ? 'Edit settlement' : 'Edit expense'}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onDeleteActivity && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteActivity(item);
                          }}
                          disabled={deletingId === item._id}
                          className="p-1 text-[var(--text-dimmer)] hover:text-[var(--negative)] hover:bg-[var(--negative)]/15 rounded-md transition disabled:opacity-40"
                          title={isSettlement ? 'Delete settlement' : 'Delete expense'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <span className="text-[10px] sm:text-[11px] font-bold text-[var(--text-dimmer)] group-hover:text-[var(--accent)] transition-colors flex items-center gap-0.5">
                      <span>Details</span>
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  )}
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
            const itemEntries = !isSettlement && Array.isArray(item.items) ? item.items : [];
            const hasMultipleItems = itemEntries.length > 0;
            const isItemsExpanded = Boolean(expandedItemIds[item._id]);

            return (
              <div
                key={`recent-list-${item.activityType}-${item._id}`}
                onClick={() => onSelectActivity && onSelectActivity(item)}
                className="p-3.5 sm:p-4 hover:bg-[var(--bg-elevated)]/60 transition cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-3">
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
                        {hasMultipleItems && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExpandItems(item._id);
                            }}
                            className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--accent)]/12 text-[var(--accent)] border border-[var(--accent)]/30 hover:bg-[var(--accent)]/20 transition shrink-0"
                            title={isItemsExpanded ? 'Hide items' : 'Show items'}
                          >
                            <span>{itemEntries.length} items</span>
                            {isItemsExpanded ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        )}
                        {(item.editHistory?.length > 0 || item.isEdited) && (
                          <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded bg-[#ecc48d]/15 text-[#ecc48d] border border-[#ecc48d]/30 shrink-0">
                            Edited
                          </span>
                        )}
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-[var(--bg-deep)] text-[var(--text-muted)] border border-[var(--border)] shrink-0">
                          {relativeTime}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] mt-0.5 flex-wrap">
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
                        {item.createdBy?.name && (
                          <>
                            <span className="text-[var(--text-dimmer)]">•</span>
                            <span className="text-[var(--text-dimmer)]">
                              Added by {item.createdBy._id === currentUser?._id ? 'You' : item.createdBy.name}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right side: Amount & actions */}
                  <div className="text-right shrink-0 flex items-center gap-2 sm:gap-2.5">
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

                    {onEditActivity || onDeleteActivity ? (
                      <div className="flex items-center gap-0.5 shrink-0">
                        {onEditActivity && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditActivity(item);
                            }}
                            disabled={deletingId === item._id}
                            className="p-1.5 text-[var(--text-dimmer)] hover:text-[var(--accent)] hover:bg-[var(--accent)]/15 rounded-md transition"
                            title={isSettlement ? 'Edit settlement' : 'Edit expense'}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {onDeleteActivity && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteActivity(item);
                            }}
                            disabled={deletingId === item._id}
                            className="p-1.5 text-[var(--text-dimmer)] hover:text-[var(--negative)] hover:bg-[var(--negative)]/15 rounded-md transition disabled:opacity-40"
                            title={isSettlement ? 'Delete settlement' : 'Delete expense'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--text-dimmer)] group-hover:text-[var(--accent)] group-hover:translate-x-0.5 transition-all hidden sm:block" />
                    )}
                  </div>
                </div>

                {hasMultipleItems && isItemsExpanded && (
                  <div
                    className="mt-2.5 ml-12 p-2.5 rounded-lg bg-[var(--bg-deep)] border border-[var(--border)] space-y-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {itemEntries.map((subItem, idx) => (
                      <div
                        key={subItem._id || `${subItem.name}-${idx}`}
                        className="flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="text-[var(--text-primary)] font-medium truncate">
                          {subItem.name}
                        </span>
                        <span className="text-[var(--text-bright)] font-bold shrink-0">
                          {formatNumber(subItem.amount)}{' '}
                          <span className="text-[10px] text-[var(--text-muted)] font-bold">
                            MMK
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
