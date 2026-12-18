import { useState, useMemo } from 'react';
import api from '../services/api';
import {
  Trash2,
  Pencil,
  Calendar,
  List,
  Users,
  CheckCircle,
  Receipt,
  ShoppingBag,
  Zap,
  Building2,
  UtensilsCrossed,
  Layers,
  Tv,
  Tag,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { formatNumber } from '../utils/format';
import {
  getCurrentMonthKey,
  getMonthKey,
  formatMonthLabel,
  formatShortDate,
} from '../utils/date';
import ActivityDetailModal from './ActivityDetailModal';
import ClearHistoryModal from './ClearHistoryModal';
import ActivityCalendarView from './ActivityCalendarView';

const CATEGORY_ICONS = {
  Groceries: ShoppingBag,
  Utilities: Zap,
  Rent: Building2,
  Dining: UtensilsCrossed,
  Household: Layers,
  Entertainment: Tv,
  Other: Tag,
};

export default function ExpenseList({
  expenses = [],
  settlements = [],
  currentUser,
  onExpenseDeleted,
  onSettlementDeleted,
  onHistoryCleared,
  onEditActivity,
  onDeleteActivity,
  deletingId: externalDeletingId = null,
}) {
  const [activeTab, setActiveTab] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey);
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'calendar'
  const [expandedItemIds, setExpandedItemIds] = useState({});
  const [internalDeletingId, setInternalDeletingId] = useState(null);
  const deletingId = externalDeletingId || internalDeletingId;

  const toggleExpandItems = (id) => {
    setExpandedItemIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Modal states
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [clearScope, setClearScope] = useState('all');
  const [clearing, setClearing] = useState(false);

  // Combine and sort expenses and settlements chronologically (newest first)
  const combinedActivity = useMemo(() => {
    return [
      ...expenses.map((e) => ({
        ...e,
        activityType: 'expense',
        sortDate: new Date(e.date),
        monthKey: getMonthKey(e.date),
      })),
      ...settlements.map((s) => ({
        ...s,
        activityType: 'settlement',
        sortDate: new Date(s.date),
        monthKey: getMonthKey(s.date),
      })),
    ].sort((a, b) => b.sortDate - a.sortDate);
  }, [expenses, settlements]);

  // Unique list of year-months present in data
  const availableMonths = useMemo(() => {
    const monthSet = new Set();
    combinedActivity.forEach((item) => {
      if (item.monthKey && item.monthKey !== 'unknown') {
        monthSet.add(item.monthKey);
      }
    });
    return Array.from(monthSet).sort().reverse();
  }, [combinedActivity]);

  // Filter by activity type tab
  const typeFiltered = useMemo(() => {
    if (activeTab === 'expenses') {
      return combinedActivity.filter((item) => item.activityType === 'expense');
    }
    if (activeTab === 'settlements') {
      return combinedActivity.filter((item) => item.activityType === 'settlement');
    }
    return combinedActivity;
  }, [combinedActivity, activeTab]);

  // Filter by selected month
  const filteredItems = useMemo(() => {
    if (selectedMonth === 'all') {
      return typeFiltered;
    }
    return typeFiltered.filter((item) => item.monthKey === selectedMonth);
  }, [typeFiltered, selectedMonth]);

  // Group filtered activity records by month
  const monthlyGroups = useMemo(() => {
    const groups = {};
    filteredItems.forEach((item) => {
      const key = item.monthKey;
      if (!groups[key]) {
        groups[key] = {
          monthKey: key,
          label: formatMonthLabel(key),
          items: [],
          totalExpenseAmount: 0,
          settlementCount: 0,
        };
      }
      groups[key].items.push(item);
      if (item.activityType === 'expense') {
        groups[key].totalExpenseAmount += item.amount || 0;
      } else {
        groups[key].settlementCount += 1;
      }
    });
    return Object.values(groups);
  }, [filteredItems]);

  const handleDeleteExpense = async (id, title) => {
    if (onDeleteActivity) {
      const target = expenses.find((e) => e._id === id);
      onDeleteActivity(target ? { ...target, activityType: 'expense' } : { _id: id, title, activityType: 'expense' });
      return;
    }

    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) {
      return;
    }

    setInternalDeletingId(id);
    try {
      const res = await api.delete(`/expenses/${id}`);
      if (res.data.success) {
        if (selectedActivity && selectedActivity._id === id) {
          setSelectedActivity(null);
        }
        if (onExpenseDeleted) {
          onExpenseDeleted(id);
        }
      }
    } catch (err) {
      console.error('Failed to delete expense:', err);
      alert(err.response?.data?.message || 'Failed to delete expense');
    } finally {
      setInternalDeletingId(null);
    }
  };

  const handleDeleteSettlement = async (id, label) => {
    if (onDeleteActivity) {
      const target = settlements.find((s) => s._id === id);
      onDeleteActivity(
        target
          ? { ...target, activityType: 'settlement' }
          : { _id: id, notes: label, activityType: 'settlement' }
      );
      return;
    }

    if (!window.confirm(`Are you sure you want to delete settlement "${label}"?`)) {
      return;
    }

    setInternalDeletingId(id);
    try {
      const res = await api.delete(`/settlements/${id}`);
      if (res.data.success) {
        if (selectedActivity && selectedActivity._id === id) {
          setSelectedActivity(null);
        }
        if (onSettlementDeleted) {
          onSettlementDeleted(id);
        }
      }
    } catch (err) {
      console.error('Failed to delete settlement:', err);
      alert(err.response?.data?.message || 'Failed to delete settlement');
    } finally {
      setInternalDeletingId(null);
    }
  };

  const handleClearHistory = async () => {
    setClearing(true);
    try {
      const query = clearScope === 'month' && selectedMonth !== 'all' ? `?month=${selectedMonth}` : '?month=all';
      const res = await api.delete(`/expenses/clear${query}`);
      if (res.data.success) {
        setIsClearModalOpen(false);
        setSelectedActivity(null);
        if (onHistoryCleared) {
          onHistoryCleared();
        }
      }
    } catch (err) {
      console.error('Failed to clear history:', err);
      alert(err.response?.data?.message || 'Failed to clear history');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="bg-[var(--bg-surface)] rounded-lg border border-[var(--border)] shadow-sm overflow-hidden text-[var(--text-primary)]">
      {/* Header and Controls */}
      <div className="p-5 border-b border-[var(--border)] bg-[var(--bg-deep)] space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-bold text-[var(--text-bright)] text-base">Household Activity History</h3>

          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            {/* View Mode Switcher: List vs Calendar */}
            <div className="flex items-center gap-1 bg-[var(--bg-base)] p-1 rounded-lg border border-[var(--border)]">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md transition flex items-center gap-1.5 ${
                  viewMode === 'list'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent)] border border-[var(--border)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                title="List View"
              >
                <List className="w-3.5 h-3.5" />
                <span>List</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md transition flex items-center gap-1.5 ${
                  viewMode === 'calendar'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent)] border border-[var(--border)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                title="Calendar View"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Calendar</span>
              </button>
            </div>

            {/* Action: Clear History Button */}
            {combinedActivity.length > 0 && (
              <button
                onClick={() => {
                  setClearScope(selectedMonth !== 'all' ? 'month' : 'all');
                  setIsClearModalOpen(true);
                }}
                className="px-3 py-1.5 text-xs font-bold text-[var(--negative)] hover:opacity-90 bg-[var(--negative)]/10 hover:bg-[var(--negative)]/20 rounded-lg border border-[var(--negative)]/30 transition flex items-center gap-1.5 shadow-xs"
                title="Clear activity history"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear History</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Toolbar (Shown only in list mode) */}
        {viewMode === 'list' && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {/* Monthly Filter Dropdown */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                Month:
              </span>
              <div className="relative">
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="appearance-none pl-3 pr-8 py-1.5 text-xs font-bold text-[var(--text-primary)] bg-[var(--bg-base)] border border-[var(--border)] hover:border-[var(--border-hover)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30 focus:border-[var(--accent)] transition shadow-2xs"
                >
                  <option value={getCurrentMonthKey()}>
                    This Month ({formatMonthLabel(getCurrentMonthKey())})
                  </option>
                  <option value="all">All Months ({availableMonths.length})</option>
                  {availableMonths
                    .filter((m) => m !== getCurrentMonthKey())
                    .map((m) => (
                      <option key={m} value={m}>
                        {formatMonthLabel(m)}
                      </option>
                    ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Type Filter Pills */}
            <div className="flex items-center gap-1 bg-[var(--bg-base)] p-1 rounded-lg text-xs font-semibold border border-[var(--border)] overflow-x-auto max-w-full scrollbar-none">
              <button
                onClick={() => setActiveTab('all')}
                className={`px-3 py-1 rounded-md transition font-bold ${
                  activeTab === 'all'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-2xs border border-[var(--border)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                All ({expenses.length + settlements.length})
              </button>
              <button
                onClick={() => setActiveTab('expenses')}
                className={`px-3 py-1 rounded-md transition font-bold ${
                  activeTab === 'expenses'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-2xs border border-[var(--border)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Expenses ({expenses.length})
              </button>
              <button
                onClick={() => setActiveTab('settlements')}
                className={`px-3 py-1 rounded-md transition font-bold ${
                  activeTab === 'settlements'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-2xs border border-[var(--border)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Settlements ({settlements.length})
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main View Area: Calendar View vs List View */}
      {viewMode === 'calendar' ? (
        <div className="p-4 sm:p-5">
          <ActivityCalendarView
            expenses={expenses}
            settlements={settlements}
            currentUser={currentUser}
            onSelectActivity={setSelectedActivity}
            onEditActivity={onEditActivity}
            onDeleteActivity={(item) => {
              if (item.activityType === 'settlement') {
                handleDeleteSettlement(item._id, `${item.payer?.name || 'Someone'} paid ${item.receiver?.name || 'Someone'}`);
              } else {
                handleDeleteExpense(item._id, item.title);
              }
            }}
            deletingId={deletingId}
          />
        </div>
      ) : (
        /* Monthly Grouped List Feed */
        <div className="divide-y divide-[var(--border)] max-h-[560px] overflow-y-auto">
        {monthlyGroups.length === 0 ? (
          <div className="py-14 text-center text-[var(--text-dimmer)]">
            <Receipt className="w-10 h-10 mx-auto mb-2 opacity-40 text-[var(--text-muted)]" />
            <p className="text-sm font-semibold text-[var(--text-muted)]">
              No activity for {formatMonthLabel(selectedMonth)}
            </p>
            <p className="text-xs text-[var(--text-dimmer)] mt-1">
              {selectedMonth !== 'all' ? (
                <span>
                  No expenses or settlements recorded this month.{' '}
                  <button
                    onClick={() => setSelectedMonth('all')}
                    className="text-[var(--accent)] font-bold hover:underline ml-1"
                  >
                    View All Months
                  </button>
                </span>
              ) : (
                'Add your first shared expense or settle up above'
              )}
            </p>
          </div>
        ) : (
          monthlyGroups.map((group) => (
            <div key={group.monthKey} className="divide-y divide-[var(--border)]">
              {/* Monthly Section Header */}
              <div className="sticky top-0 z-10 px-5 py-2.5 bg-[var(--bg-deep)]/95 backdrop-blur-xs flex items-center justify-between border-y border-[var(--border)]">
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span className="text-xs font-black uppercase tracking-wider text-[var(--text-bright)]">
                    {group.label}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] font-medium">
                    ({group.items.length} {group.items.length === 1 ? 'record' : 'records'})
                  </span>
                </div>
              </div>

              {/* Items in this Month */}
              {group.items.map((item) => {
                if (item.activityType === 'settlement') {
                  return (
                    <div
                      key={`settle-${item._id}`}
                      onClick={() => setSelectedActivity(item)}
                      className="px-3.5 py-2.5 sm:px-4 sm:py-2.5 hover:bg-[var(--bg-elevated)]/60 active:bg-[var(--bg-elevated)] transition flex items-center justify-between gap-3 cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-[var(--positive)]/15 text-[var(--positive)] flex items-center justify-center shrink-0 border border-[var(--positive)]/30 group-hover:scale-105 transition-transform">
                          <CheckCircle className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-[var(--text-bright)] text-xs sm:text-sm truncate group-hover:text-[var(--accent)] transition-colors block">
                              {item.payer?.name} paid {item.receiver?.name}
                            </span>
                            {(item.editHistory?.length > 0 || item.isEdited) && (
                              <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded bg-[#ecc48d]/15 text-[#ecc48d] border border-[#ecc48d]/30 shrink-0">
                                Edited
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] mt-0.5 flex-wrap">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-[var(--text-dimmer)]" />
                              {formatShortDate(item.date)}
                            </span>
                            {item.createdBy?.name && (
                              <span className="text-[var(--text-dimmer)]">
                                Added by {item.createdBy._id === currentUser?._id ? 'You' : item.createdBy.name}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <div className="text-right">
                          <div className="flex items-baseline justify-end gap-1">
                            <span className="font-black text-[var(--positive)] text-sm sm:text-base">
                              {formatNumber(item.amount)}
                            </span>
                            <span className="text-[11px] font-bold text-[var(--positive)]/80">
                              MMK
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5">
                          {onEditActivity && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditActivity(item);
                              }}
                              disabled={deletingId === item._id}
                              className="p-1.5 text-[var(--text-dimmer)] hover:text-[var(--accent)] hover:bg-[var(--accent)]/15 rounded-md transition opacity-70 group-hover:opacity-100"
                              title="Edit settlement"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteSettlement(
                                item._id,
                                `${item.payer?.name || 'Someone'} paid ${item.receiver?.name || 'Someone'}`
                              );
                            }}
                            disabled={deletingId === item._id}
                            className="p-1.5 text-[var(--text-dimmer)] hover:text-[var(--negative)] hover:bg-[var(--negative)]/15 rounded-md transition opacity-70 group-hover:opacity-100 disabled:opacity-40"
                            title="Delete settlement"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }

                // Expense Item
                const IconComponent = CATEGORY_ICONS[item.category] || Receipt;
                const isPayerMe = item.paidBy?._id === currentUser?._id;
                const splitCount = item.splitBetween?.length || 1;
                const itemEntries = Array.isArray(item.items) ? item.items : [];
                const hasMultipleItems = itemEntries.length > 0;
                const isItemsExpanded = Boolean(expandedItemIds[item._id]);

                return (
                  <div
                    key={`exp-${item._id}`}
                    onClick={() => setSelectedActivity(item)}
                    className="px-3.5 py-2.5 sm:px-4 sm:py-2.5 hover:bg-[var(--bg-elevated)]/60 active:bg-[var(--bg-elevated)] transition cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] text-[var(--accent-blue)] flex items-center justify-center shrink-0 group-hover:bg-[var(--border)] group-hover:scale-105 border border-[var(--border)] transition">
                          <IconComponent className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-[var(--text-bright)] text-xs sm:text-sm truncate group-hover:text-[var(--accent)] transition-colors block">
                              {item.title}
                            </span>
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
                          </div>

                          <div className="flex items-center gap-2 sm:gap-3 text-[11px] text-[var(--text-muted)] mt-0.5 flex-wrap">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-[var(--text-dimmer)]" />
                              {formatShortDate(item.date)}
                            </span>
                            <span>
                              Paid by{' '}
                              <strong className="text-[var(--text-primary)] font-semibold">
                                {isPayerMe ? 'You' : item.paidBy?.name}
                              </strong>
                            </span>
                            <span className="flex items-center gap-1 text-[var(--text-muted)]">
                              <Users className="w-3 h-3 text-[var(--text-dimmer)]" />
                              {item.splitType === 'custom'
                                ? `Custom split (${splitCount} people)`
                                : `Split ${splitCount} ways (${formatNumber(item.amount / splitCount)} MMK ea)`}
                            </span>
                            {item.createdBy?.name && (
                              <span className="text-[var(--text-dimmer)]">
                                Added by {item.createdBy._id === currentUser?._id ? 'You' : item.createdBy.name}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <div className="text-right">
                          <div className="flex items-baseline justify-end gap-1">
                            <span className="font-black text-[var(--text-bright)] text-sm sm:text-base">
                              {formatNumber(item.amount)}
                            </span>
                            <span className="text-[11px] font-bold text-[var(--text-muted)]">
                              MMK
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5">
                          {onEditActivity && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditActivity(item);
                              }}
                              disabled={deletingId === item._id}
                              className="p-1.5 text-[var(--text-dimmer)] hover:text-[var(--accent)] hover:bg-[var(--accent)]/15 rounded-md transition opacity-70 group-hover:opacity-100"
                              title="Edit expense"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteExpense(item._id, item.title);
                            }}
                            disabled={deletingId === item._id}
                            className="p-1.5 text-[var(--text-dimmer)] hover:text-[var(--negative)] hover:bg-[var(--negative)]/15 rounded-md transition opacity-70 group-hover:opacity-100 disabled:opacity-40"
                            title="Delete expense"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {hasMultipleItems && isItemsExpanded && (
                      <div
                        className="mt-2 ml-10 sm:ml-11 p-2.5 rounded-lg bg-[var(--bg-deep)] border border-[var(--border)] space-y-1.5"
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
          ))
        )}
      </div>
    )}

      {/* Activity Detail Modal */}
      <ActivityDetailModal
        activity={selectedActivity}
        onClose={() => setSelectedActivity(null)}
        currentUser={currentUser}
        onEditExpense={
          onEditActivity
            ? (item) => {
                setSelectedActivity(null);
                onEditActivity(item);
              }
            : undefined
        }
        onDeleteExpense={handleDeleteExpense}
        onEditSettlement={
          onEditActivity
            ? (item) => {
                setSelectedActivity(null);
                onEditActivity(item);
              }
            : undefined
        }
        onDeleteSettlement={handleDeleteSettlement}
        isDeleting={deletingId === selectedActivity?._id}
      />

      {/* Clear Confirmation Modal */}
      <ClearHistoryModal
        isOpen={isClearModalOpen}
        onClose={() => setIsClearModalOpen(false)}
        selectedMonth={selectedMonth}
        clearScope={clearScope}
        setClearScope={setClearScope}
        onConfirmClear={handleClearHistory}
        clearing={clearing}
      />
    </div>
  );
}
