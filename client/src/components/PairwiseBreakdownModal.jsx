import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ArrowRight,
  Receipt,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ShoppingBag,
  Zap,
  Building2,
  UtensilsCrossed,
  Layers,
  Tv,
  Tag,
  Wallet,
  Calendar,
  Pencil,
  Trash2,
} from 'lucide-react';
import { formatMMK, formatNumber } from '../utils/format';
import { formatShortDate } from '../utils/date';

const CATEGORY_ICONS = {
  Groceries: ShoppingBag,
  Utilities: Zap,
  Rent: Building2,
  Dining: UtensilsCrossed,
  Household: Layers,
  Entertainment: Tv,
  Other: Tag,
};

export default function PairwiseBreakdownModal({
  pair,
  onClose,
  currentUser,
  onSettleUp,
  onSelectExpense,
  onSelectSettlement,
  onEditExpense,
  onDeleteExpense,
  onEditSettlement,
  onDeleteSettlement,
  deletingId = null,
}) {
  const [showHistory, setShowHistory] = useState(false);
  const [expandedItemIds, setExpandedItemIds] = useState({});

  const toggleExpandItems = (id) => {
    setExpandedItemIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (!pair) return null;

  const {
    userA,
    userB,
    amount = 0,
    status,
    debtor,
    creditor,
    unsettledRecords = [],
    settledRecords = [],
    counterExpenses = [],
    pairSettlements = [],
    breakdownSummary = {},
  } = pair;

  const currentUserId = currentUser?._id;
  const isSettled = status === 'settled' || amount <= 0.01;
  const isIOwe = !isSettled && debtor?._id === currentUserId;
  const isOwedToMe = !isSettled && creditor?._id === currentUserId;

  const accentClass = isSettled
    ? 'text-[var(--positive)]'
    : isIOwe
    ? 'text-[var(--negative)]'
    : isOwedToMe
    ? 'text-[var(--positive)]'
    : 'text-[#ecc48d]';

  const badgeClass = isSettled
    ? 'border-[var(--positive)]/40 text-[var(--positive)] bg-[var(--positive)]/10'
    : isIOwe
    ? 'border-[var(--negative)]/40 text-[var(--negative)] bg-[var(--negative)]/10'
    : isOwedToMe
    ? 'border-[var(--positive)]/40 text-[var(--positive)] bg-[var(--positive)]/10'
    : 'border-[#ecc48d]/40 text-[#ecc48d] bg-[#ecc48d]/10';

  const summaryMessage = isSettled
    ? `${userA.name} & ${userB.name} are all settled up`
    : isIOwe
    ? `You owe ${creditor.name} ${formatMMK(amount)}`
    : isOwedToMe
    ? `${debtor.name} owes you ${formatMMK(amount)}`
    : `${debtor?.name} owes ${creditor?.name} ${formatMMK(amount)}`;

  const grossOwed = breakdownSummary.grossOwed ?? 0;
  const totalCovered = breakdownSummary.totalCovered ?? 0;
  const unallocatedBalance = breakdownSummary.unallocatedBalance ?? 0;
  const historyCount =
    pairSettlements.length + counterExpenses.length + settledRecords.length;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 pt-3 sm:p-4 overflow-y-auto bg-[var(--bg-base)]/85 backdrop-blur-xs animate-fade-in text-[var(--text-primary)]"
      onClick={onClose}
    >
      <div
        className="bg-[var(--bg-surface)] rounded-lg shadow-2xl border border-[var(--border)] w-full max-w-2xl overflow-hidden flex flex-col my-2 sm:my-auto max-h-[calc(100dvh-1.5rem)] sm:max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between bg-[var(--bg-deep)]/80 shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center -space-x-2 shrink-0">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--on-accent)] text-xs font-black ring-2 ring-[var(--bg-surface)]"
                style={{ backgroundColor: userA.avatarColor || 'var(--accent-blue)' }}
              >
                {userA.name.charAt(0).toUpperCase()}
              </div>
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--on-accent)] text-xs font-black ring-2 ring-[var(--bg-surface)]"
                style={{ backgroundColor: userB.avatarColor || 'var(--accent)' }}
              >
                {userB.name.charAt(0).toUpperCase()}
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-extrabold text-[var(--text-bright)] text-base truncate">
                  {userA.name} & {userB.name}
                </h3>
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${badgeClass}`}>
                  {isSettled
                    ? 'Settled'
                    : isIOwe
                    ? 'You Owe'
                    : isOwedToMe
                    ? 'Owed to You'
                    : 'Roommate Debt'}
                </span>
              </div>
              <p className={`text-xs font-bold mt-0.5 ${accentClass}`}>
                {summaryMessage}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-bright)] hover:bg-[var(--bg-elevated)] rounded-lg transition shrink-0"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          {/* Summary Totals Strip */}
          {!isSettled && (
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <div className="p-3 rounded-lg bg-[var(--bg-deep)] border border-[var(--border)]">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                  Remaining Balance
                </span>
                <span className={`text-sm sm:text-base font-black ${accentClass}`}>
                  {formatMMK(amount)}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-deep)] border border-[var(--border)]">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                  Gross Shared
                </span>
                <span className="text-sm sm:text-base font-black text-[var(--text-bright)]">
                  {formatMMK(grossOwed)}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-deep)] border border-[var(--border)]">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                  Paid / Offset
                </span>
                <span className="text-sm sm:text-base font-black text-[var(--positive)]">
                  {formatMMK(totalCovered)}
                </span>
              </div>
            </div>
          )}

          {/* Unsettled Records List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="text-xs font-black uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                <Receipt className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>
                  Unsettled Transactions ({unsettledRecords.length})
                </span>
              </h4>
              {!isSettled && totalCovered > 0.01 && (
                <span className="text-[11px] text-[var(--text-dimmer)]">
                  Oldest records are settled first by payments
                </span>
              )}
            </div>

            {isSettled ? (
              <div className="p-6 rounded-lg bg-[var(--bg-deep)] border border-[var(--border)] text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-[var(--positive)] mx-auto" />
                <p className="text-sm font-bold text-[var(--text-bright)]">
                  No unsettled transactions
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  All shared bills and cash payments between {userA.name} and {userB.name} are balanced.
                </p>
              </div>
            ) : unsettledRecords.length === 0 && unallocatedBalance <= 0.01 ? (
              <div className="p-5 rounded-lg bg-[var(--bg-deep)] border border-[var(--border)] text-center text-xs text-[var(--text-muted)]">
                No individual unsettled expense records found for this balance.
              </div>
            ) : (
              <div className="space-y-2.5">
                {unsettledRecords.map((rec) => {
                  const Icon = CATEGORY_ICONS[rec.category] || Tag;
                  const paidPct =
                    rec.originalShare > 0
                      ? Math.min(100, Math.round((rec.paidAmount / rec.originalShare) * 100))
                      : 0;
                  const payerLabel =
                    rec.paidBy?._id === currentUserId ? 'You' : rec.paidBy?.name;
                  const itemEntries = Array.isArray(rec.items) ? rec.items : [];
                  const hasMultipleItems = itemEntries.length > 0;
                  const isItemsExpanded = Boolean(expandedItemIds[rec._id]);

                  return (
                    <div
                      key={rec._id}
                      onClick={() => onSelectExpense && onSelectExpense(rec._id)}
                      className={`p-3.5 rounded-lg bg-[var(--bg-deep)] border transition space-y-2.5 ${
                        rec.isPartial
                          ? 'border-[var(--accent)]/40 hover:border-[var(--accent)]'
                          : 'border-[var(--border)] hover:border-[var(--border-hover)]'
                      } ${onSelectExpense ? 'cursor-pointer' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-[var(--bg-surface)] border border-[var(--border)] flex items-center justify-center text-[var(--accent)] shrink-0 mt-0.5">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-sm font-bold text-[var(--text-bright)] truncate">
                                {rec.title}
                              </p>
                              {hasMultipleItems && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleExpandItems(rec._id);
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
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--text-muted)] border border-[var(--border)]">
                                {rec.category}
                              </span>
                              {rec.isEdited && (
                                <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#ecc48d]/15 text-[#ecc48d] border border-[#ecc48d]/30">
                                  Edited
                                </span>
                              )}
                              {rec.isPartial && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30">
                                  Partially Paid
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[var(--text-muted)] mt-0.5 flex items-center gap-1.5 flex-wrap">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-[var(--text-dimmer)]" />
                                {formatShortDate(rec.date)}
                              </span>
                              <span>•</span>
                              <span>Paid by {payerLabel}</span>
                              <span>•</span>
                              <span>
                                {rec.splitType === 'custom'
                                  ? `Custom split • Bill ${formatNumber(rec.totalExpenseAmount)} MMK`
                                  : `Bill ${formatNumber(rec.totalExpenseAmount)} MMK ÷ ${rec.splitCount}`}
                              </span>
                              {rec.createdBy?.name && (
                                <>
                                  <span>•</span>
                                  <span className="text-[var(--text-dimmer)]">
                                    Added by {rec.createdBy._id === currentUserId ? 'You' : rec.createdBy.name}
                                  </span>
                                </>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-2 shrink-0">
                          <div className="text-right">
                            {rec.isPartial ? (
                              <>
                                <div className={`text-sm sm:text-base font-black ${accentClass}`}>
                                  {formatNumber(rec.remainingAmount)}{' '}
                                  <span className="text-[10px] font-bold opacity-80">MMK</span>
                                </div>
                                <p className="text-[11px] font-bold text-[var(--accent)]">
                                  left to pay
                                </p>
                                <p className="text-[10px] text-[var(--text-dimmer)] mt-0.5">
                                  of {formatMMK(rec.originalShare)} share
                                </p>
                              </>
                            ) : (
                              <>
                                <div className={`text-sm sm:text-base font-black ${accentClass}`}>
                                  {formatNumber(rec.remainingAmount)}{' '}
                                  <span className="text-[10px] font-bold opacity-80">MMK</span>
                                </div>
                                <p className="text-[10px] font-semibold text-[var(--text-dimmer)]">
                                  Unsettled
                                </p>
                              </>
                            )}
                          </div>

                          {(onEditExpense || onDeleteExpense) && (
                            <div className="flex items-center gap-0.5 pt-0.5">
                              {onEditExpense && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onEditExpense(rec._id);
                                  }}
                                  disabled={deletingId === rec._id}
                                  className="p-1 text-[var(--text-dimmer)] hover:text-[var(--accent)] hover:bg-[var(--accent)]/15 rounded-md transition"
                                  title="Edit expense"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {onDeleteExpense && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteExpense(rec._id, rec.title);
                                  }}
                                  disabled={deletingId === rec._id}
                                  className="p-1 text-[var(--text-dimmer)] hover:text-[var(--negative)] hover:bg-[var(--negative)]/15 rounded-md transition disabled:opacity-40"
                                  title="Delete expense"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {hasMultipleItems && isItemsExpanded && (
                        <div
                          className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border)] space-y-1.5"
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
                                {formatMMK(subItem.amount)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {rec.isPartial && (
                        <div className="space-y-1 pt-0.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-[var(--positive)] font-semibold">
                              {formatMMK(rec.paidAmount)} already settled
                            </span>
                            <span className="text-[var(--text-muted)] font-semibold">
                              {paidPct}% paid
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-[var(--bg-base)] rounded-full overflow-hidden border border-[var(--border)]/50">
                            <div
                              className="h-full bg-[var(--positive)] rounded-full transition-all duration-300"
                              style={{ width: `${paidPct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {unallocatedBalance > 0.01 && (
                  <div className="p-3 rounded-lg bg-[var(--bg-deep)] border border-[var(--border)] flex items-center justify-between text-xs">
                    <span className="text-[var(--text-muted)]">
                      Direct cash / settlement balance adjustment
                    </span>
                    <span className={`font-black ${accentClass}`}>
                      {formatMMK(unallocatedBalance)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Collapsible Settlements & Settled History */}
          {historyCount > 0 && (
            <div className="pt-1 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => setShowHistory((prev) => !prev)}
                className="w-full py-2 flex items-center justify-between text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-bright)] transition"
              >
                <span className="flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-[var(--positive)]" />
                  <span>
                    Payments & Already Settled Records ({historyCount})
                  </span>
                </span>
                {showHistory ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {showHistory && (
                <div className="mt-2 space-y-2">
                  {pairSettlements.map((s) => (
                    <div
                      key={s._id}
                      onClick={() => onSelectSettlement && onSelectSettlement(s._id)}
                      className={`p-2.5 rounded-lg bg-[var(--bg-deep)]/60 border border-[var(--border)]/70 flex items-center justify-between gap-2 text-xs ${
                        onSelectSettlement ? 'cursor-pointer hover:border-[var(--positive)]/50' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[var(--positive)] flex items-center gap-1.5 flex-wrap">
                          <span>{s.payer?.name}</span>
                          <ArrowRight className="w-3 h-3" />
                          <span>{s.receiver?.name}</span>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--positive)]/10 border border-[var(--positive)]/30">
                            Cash Settlement
                          </span>
                          {s.isEdited && (
                            <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#ecc48d]/15 text-[#ecc48d] border border-[#ecc48d]/30">
                              Edited
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-[var(--text-dimmer)] mt-0.5 truncate">
                          {formatShortDate(s.date)}
                          {s.notes ? ` • ${s.notes}` : ''}
                          {s.createdBy?.name
                            ? ` • Added by ${s.createdBy._id === currentUserId ? 'You' : s.createdBy.name}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-black text-[var(--positive)]">
                          -{formatMMK(s.amount)}
                        </span>
                        {onEditSettlement && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditSettlement(s._id);
                            }}
                            disabled={deletingId === s._id}
                            className="p-1 text-[var(--text-dimmer)] hover:text-[var(--accent)] hover:bg-[var(--accent)]/15 rounded-md transition"
                            title="Edit settlement"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        )}
                        {onDeleteSettlement && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteSettlement(s._id, `${s.payer?.name} paid ${s.receiver?.name}`);
                            }}
                            disabled={deletingId === s._id}
                            className="p-1 text-[var(--text-dimmer)] hover:text-[var(--negative)] hover:bg-[var(--negative)]/15 rounded-md transition disabled:opacity-40"
                            title="Delete settlement"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {counterExpenses.map((ce) => (
                    <div
                      key={`counter-${ce._id}`}
                      onClick={() => onSelectExpense && onSelectExpense(ce._id)}
                      className={`p-2.5 rounded-lg bg-[var(--bg-deep)]/60 border border-[var(--border)]/70 flex items-center justify-between gap-2 text-xs ${
                        onSelectExpense ? 'cursor-pointer hover:border-[var(--border-hover)]' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[var(--text-primary)] truncate">
                          {ce.title}{' '}
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--accent-blue)]/10 text-[var(--accent-blue)] border border-[var(--accent-blue)]/30 ml-1">
                            Offset by {ce.paidBy?.name}
                          </span>
                          {ce.isEdited && (
                            <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#ecc48d]/15 text-[#ecc48d] border border-[#ecc48d]/30 ml-1">
                              Edited
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-[var(--text-dimmer)] mt-0.5">
                          {formatShortDate(ce.date)} • Bill {formatMMK(ce.totalExpenseAmount)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-black text-[var(--positive)]">
                          -{formatMMK(ce.offsetShare)}
                        </span>
                        {onEditExpense && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditExpense(ce._id);
                            }}
                            disabled={deletingId === ce._id}
                            className="p-1 text-[var(--text-dimmer)] hover:text-[var(--accent)] hover:bg-[var(--accent)]/15 rounded-md transition"
                            title="Edit expense"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        )}
                        {onDeleteExpense && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteExpense(ce._id, ce.title);
                            }}
                            disabled={deletingId === ce._id}
                            className="p-1 text-[var(--text-dimmer)] hover:text-[var(--negative)] hover:bg-[var(--negative)]/15 rounded-md transition disabled:opacity-40"
                            title="Delete expense"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {settledRecords.map((sr) => (
                    <div
                      key={`settled-${sr._id}`}
                      onClick={() => onSelectExpense && onSelectExpense(sr._id)}
                      className={`p-2.5 rounded-lg bg-[var(--bg-deep)]/40 border border-[var(--border)]/50 flex items-center justify-between gap-2 text-xs opacity-75 ${
                        onSelectExpense ? 'cursor-pointer hover:opacity-100' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[var(--text-primary)] truncate">
                          {sr.title}{' '}
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--positive)]/10 text-[var(--positive)] border border-[var(--positive)]/30 ml-1">
                            Settled
                          </span>
                          {sr.isEdited && (
                            <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#ecc48d]/15 text-[#ecc48d] border border-[#ecc48d]/30 ml-1">
                              Edited
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-[var(--text-dimmer)] mt-0.5">
                          {formatShortDate(sr.date)} • Paid by {sr.paidBy?.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-bold text-[var(--text-muted)] line-through">
                          {formatMMK(sr.originalShare)}
                        </span>
                        {onEditExpense && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditExpense(sr._id);
                            }}
                            disabled={deletingId === sr._id}
                            className="p-1 text-[var(--text-dimmer)] hover:text-[var(--accent)] hover:bg-[var(--accent)]/15 rounded-md transition"
                            title="Edit expense"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        )}
                        {onDeleteExpense && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteExpense(sr._id, sr.title);
                            }}
                            disabled={deletingId === sr._id}
                            className="p-1 text-[var(--text-dimmer)] hover:text-[var(--negative)] hover:bg-[var(--negative)]/15 rounded-md transition disabled:opacity-40"
                            title="Delete expense"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[var(--border)] flex items-center justify-between gap-3 bg-[var(--bg-deep)]/80 shrink-0">
          {!isSettled && onSettleUp ? (
            <button
              type="button"
              onClick={() => onSettleUp(pair)}
              className="px-4 py-2 text-xs font-black text-[var(--on-accent)] bg-[var(--positive)] hover:bg-[var(--positive)]/90 rounded-lg shadow-sm shadow-[var(--positive)]/20 transition flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Settle Up ({formatMMK(amount)})</span>
            </button>
          ) : (
            <div className="text-xs font-semibold text-[var(--positive)] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Balanced</span>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-[var(--text-bright)] bg-[var(--bg-elevated)] hover:bg-[var(--border)] rounded-lg transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
