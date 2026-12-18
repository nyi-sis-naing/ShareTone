import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Calendar,
  CheckCircle,
  Receipt,
  ArrowRight,
  Trash2,
  Loader2,
  Pencil,
  UserCheck,
  History,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { formatMMK } from '../utils/format';
import { formatFullDate, formatDateTime, formatShortDate } from '../utils/date';

const getDisplayName = (userObj, currentUser, fallback = 'Unknown') => {
  if (!userObj || !userObj.name) return fallback;
  return userObj._id === currentUser?._id ? `${userObj.name} (You)` : userObj.name;
};

export default function ActivityDetailModal({
  activity,
  onClose,
  currentUser,
  onDeleteExpense,
  onEditExpense,
  onDeleteSettlement,
  onEditSettlement,
  isDeleting,
}) {
  const [showEditHistory, setShowEditHistory] = useState(false);

  useEffect(() => {
    setShowEditHistory(false);
  }, [activity?._id]);

  if (!activity) return null;

  const isSettlement = activity.activityType === 'settlement';
  const isPayerMe = activity.paidBy?._id === currentUser?._id;
  const editHistory = Array.isArray(activity.editHistory) ? activity.editHistory : [];
  const isEdited = editHistory.length > 0 || Boolean(activity.isEdited);

  const isCustomSplit =
    activity.splitType === 'custom' &&
    Array.isArray(activity.customSplits) &&
    activity.customSplits.length > 0;
  const splitCount = activity.splitBetween?.length || 1;
  const perPersonShare = (activity.amount || 0) / splitCount;
  const getParticipantShare = (participantId) => {
    if (isCustomSplit) {
      const entry = activity.customSplits.find(
        (s) => (s.user?._id || s.user) === participantId
      );
      return entry ? Number(entry.amount) || 0 : 0;
    }
    return perPersonShare;
  };

  const handleEdit = () => {
    if (isSettlement) {
      onEditSettlement?.(activity);
    } else {
      onEditExpense?.(activity);
    }
  };

  const handleDelete = () => {
    if (isSettlement) {
      const label = `${activity.payer?.name || 'Someone'} paid ${activity.receiver?.name || 'Someone'}`;
      onDeleteSettlement?.(activity._id, label);
    } else {
      onDeleteExpense?.(activity._id, activity.title);
    }
  };

  const canEdit = isSettlement ? Boolean(onEditSettlement) : Boolean(onEditExpense);
  const canDelete = isSettlement ? Boolean(onDeleteSettlement) : Boolean(onDeleteExpense);

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-start sm:items-center justify-center p-3 pt-3 sm:p-4 overflow-y-auto bg-[var(--bg-base)]/85 backdrop-blur-xs animate-fade-in text-[var(--text-primary)]"
      onClick={onClose}
    >
      <div
        className="bg-[var(--bg-surface)] rounded-lg shadow-2xl border border-[var(--border)] w-full max-w-lg overflow-hidden flex flex-col my-2 sm:my-auto max-h-[calc(100dvh-1.5rem)] sm:max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between bg-[var(--bg-deep)]/80 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${
                isSettlement
                  ? 'bg-[var(--positive)]/15 text-[var(--positive)] border-[var(--positive)]/30'
                  : 'bg-[var(--accent)]/15 text-[var(--accent)] border-[var(--accent)]/30'
              }`}
            >
              {isSettlement ? (
                <CheckCircle className="w-4 h-4" />
              ) : (
                <Receipt className="w-4 h-4" />
              )}
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <h3 className="font-bold text-[var(--text-bright)] text-base truncate">
                {isSettlement ? 'Settlement Details' : 'Expense Details'}
              </h3>
              {isEdited && (
                <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#ecc48d]/15 text-[#ecc48d] border border-[#ecc48d]/30 shrink-0">
                  Edited
                </span>
              )}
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

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          {/* Top Banner: Title & Large Amount */}
          <div className="p-4 rounded-lg bg-[var(--bg-deep)] border border-[var(--border)] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h4 className="font-extrabold text-[var(--text-bright)] text-base sm:text-lg truncate">
                {isSettlement
                  ? `${activity.payer?.name} paid ${activity.receiver?.name}`
                  : activity.title}
              </h4>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[var(--text-dimmer)] shrink-0" />
                <span>{formatFullDate(activity.date)}</span>
              </p>
            </div>
            <div className="text-right shrink-0">
              <span
                className={`text-xl sm:text-2xl font-black ${
                  isSettlement ? 'text-[var(--positive)]' : 'text-[var(--accent)]'
                }`}
              >
                {formatMMK(activity.amount)}
              </span>
              <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold">
                {isSettlement ? 'Repaid' : 'Total'}
              </p>
            </div>
          </div>

          {!isSettlement ? (
            <>
              {/* Multi-item Breakdown */}
              {Array.isArray(activity.items) && activity.items.length > 0 && (
                <div className="p-3.5 rounded-lg bg-[var(--bg-deep)] border border-[var(--border)] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Items ({activity.items.length})
                    </span>
                    <span className="text-xs font-bold text-[var(--accent)]">
                      Total {formatMMK(activity.amount)}
                    </span>
                  </div>
                  <div className="divide-y divide-[var(--border)]/70">
                    {activity.items.map((item, idx) => (
                      <div
                        key={item._id || `${item.name}-${idx}`}
                        className="py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="font-medium text-[var(--text-primary)] truncate">
                          {item.name}
                        </span>
                        <span className="font-bold text-[var(--text-bright)] shrink-0">
                          {formatMMK(item.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Paid By info */}
              <div className="p-3.5 rounded-lg bg-[var(--bg-deep)] border border-[var(--border)] space-y-1.5">
                <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  Paid Out of Pocket By
                </span>
                <div className="flex items-center gap-3 pt-1">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--on-accent)] text-xs font-black shadow-xs ring-1 ring-[var(--border)]"
                    style={{ backgroundColor: activity.paidBy?.avatarColor || 'var(--accent-blue)' }}
                  >
                    {activity.paidBy?.name?.charAt(0) || 'U'}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--text-bright)] truncate">
                      {activity.paidBy?.name} {isPayerMe ? '(You)' : ''}
                    </p>
                    <p className="text-xs text-[var(--text-dimmer)] truncate">{activity.paidBy?.email}</p>
                  </div>
                </div>
              </div>

              {/* Split Breakdown */}
              <div className="p-3.5 rounded-lg bg-[var(--bg-deep)] border border-[var(--border)] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                    Split Breakdown ({activity.splitBetween?.length} Roommates)
                  </span>
                  <span className="text-xs font-bold text-[var(--accent)]">
                    {isCustomSplit ? 'Custom Split' : `${formatMMK(perPersonShare)} each`}
                  </span>
                </div>

                <div className="divide-y divide-[var(--border)] pt-1">
                  {activity.splitBetween?.map((participant) => {
                    const isPayer = participant._id === activity.paidBy?._id;
                    const participantShare = getParticipantShare(participant._id);
                    return (
                      <div
                        key={participant._id}
                        className="py-2.5 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--on-accent)] text-[10px] font-black"
                            style={{ backgroundColor: participant.avatarColor || 'var(--accent)' }}
                          >
                            {participant.name?.charAt(0)}
                          </div>
                          <span className="font-semibold text-[var(--text-primary)]">
                            {participant.name} {participant._id === currentUser?._id ? '(You)' : ''}
                          </span>
                          {isPayer && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[var(--accent-blue)]/15 text-[var(--accent-blue)] border border-[var(--accent-blue)]/30">
                              Payer
                            </span>
                          )}
                        </div>
                        <span className="font-bold text-[var(--text-bright)]">{formatMMK(participantShare)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* Settlement details */
            <div className="p-3.5 rounded-lg bg-[var(--bg-deep)] border border-[var(--border)] space-y-3">
              <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                Transfer Summary
              </span>
              <div className="flex items-center justify-between p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border)]">
                <div className="flex items-center gap-2">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--on-accent)] text-xs font-black"
                    style={{ backgroundColor: activity.payer?.avatarColor || 'var(--accent-blue)' }}
                  >
                    {activity.payer?.name?.charAt(0)}
                  </div>
                  <span className="text-xs font-bold text-[var(--text-bright)]">{activity.payer?.name}</span>
                </div>

                <div className="flex items-center gap-1 text-[var(--positive)] font-black text-xs">
                  <span>paid {formatMMK(activity.amount)}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>

                <div className="flex items-center gap-2">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--on-accent)] text-xs font-black"
                    style={{ backgroundColor: activity.receiver?.avatarColor || 'var(--positive)' }}
                  >
                    {activity.receiver?.name?.charAt(0)}
                  </div>
                  <span className="text-xs font-bold text-[var(--text-bright)]">{activity.receiver?.name}</span>
                </div>
              </div>

              {activity.notes && (
                <div className="text-xs text-[var(--text-muted)] pt-1">
                  <span className="font-bold text-[var(--text-primary)]">Payment Note:</span> "{activity.notes}"
                </div>
              )}
            </div>
          )}

          {/* Record Metadata: Who added & last edited */}
          <div className="p-3 rounded-lg bg-[var(--bg-deep)]/70 border border-[var(--border)] space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[var(--text-muted)] flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                Added by{' '}
                <strong className="text-[var(--text-bright)] font-semibold">
                  {getDisplayName(activity.createdBy, currentUser, 'Recorded earlier')}
                </strong>
              </span>
              {activity.createdAt && (
                <span className="text-[11px] text-[var(--text-dimmer)]">
                  {formatDateTime(activity.createdAt)}
                </span>
              )}
            </div>

            {isEdited && (
              <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-[var(--border)]/60">
                <span className="text-[#ecc48d] flex items-center gap-1.5">
                  <Pencil className="w-3 h-3 shrink-0" />
                  Last edited by{' '}
                  <strong className="font-semibold">
                    {getDisplayName(activity.updatedBy, currentUser)}
                  </strong>
                </span>
                {activity.editedAt && (
                  <span className="text-[11px] text-[var(--text-dimmer)]">
                    {formatDateTime(activity.editedAt)}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Collapsible Edit History */}
          {editHistory.length > 0 && (
            <div className="rounded-lg bg-[var(--bg-deep)]/70 border border-[var(--border)] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowEditHistory((prev) => !prev)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-bright)] transition"
              >
                <span className="flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-[#ecc48d]" />
                  <span>
                    Previous Versions ({editHistory.length})
                  </span>
                </span>
                {showEditHistory ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {showEditHistory && (
                <div className="px-3.5 pb-3 space-y-2 border-t border-[var(--border)]/60 pt-2.5">
                  {[...editHistory].reverse().map((entry, idx) => {
                    const prev = entry.previousState || {};
                    const versionNum = editHistory.length - idx;
                    return (
                      <div
                        key={entry._id || idx}
                        className="p-2.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border)] text-[11px] space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-bold text-[#ecc48d]">
                            Version {versionNum} · Edited by {getDisplayName(entry.editedBy, currentUser)}
                          </span>
                          {entry.editedAt && (
                            <span className="text-[10px] text-[var(--text-dimmer)]">
                              {formatDateTime(entry.editedAt)}
                            </span>
                          )}
                        </div>

                        {!isSettlement ? (
                          <div className="text-[var(--text-muted)] space-y-0.5">
                            <p>
                              <strong className="text-[var(--text-primary)]">{prev.title}</strong> —{' '}
                              <span className="font-bold text-[var(--text-bright)]">
                                {formatMMK(prev.amount || 0)}
                              </span>{' '}
                              ({formatShortDate(prev.date)})
                            </p>
                            {Array.isArray(prev.items) && prev.items.length > 0 && (
                              <p className="text-[10px] text-[var(--text-dimmer)]">
                                Items:{' '}
                                {prev.items
                                  .map((item) => `${item.name} (${formatMMK(item.amount || 0)})`)
                                  .join(' · ')}
                              </p>
                            )}
                            <p>
                              Paid by {prev.paidBy?.name || 'Unknown'} •{' '}
                              {prev.splitType === 'custom'
                                ? `Custom split (${prev.customSplits?.length || 0})`
                                : `Equal split (${prev.splitBetween?.length || 0})`}
                            </p>
                            {prev.splitType === 'custom' && Array.isArray(prev.customSplits) && prev.customSplits.length > 0 && (
                              <p className="text-[10px] text-[var(--text-dimmer)]">
                                {prev.customSplits
                                  .map((cs) => `${cs.user?.name || 'User'}: ${formatMMK(cs.amount || 0)}`)
                                  .join(' · ')}
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="text-[var(--text-muted)] space-y-0.5">
                            <p>
                              <strong className="text-[var(--text-primary)]">
                                {prev.payer?.name || 'Unknown'} → {prev.receiver?.name || 'Unknown'}
                              </strong>{' '}
                              —{' '}
                              <span className="font-bold text-[var(--text-bright)]">
                                {formatMMK(prev.amount || 0)}
                              </span>{' '}
                              ({formatShortDate(prev.date)})
                            </p>
                            {prev.notes && (
                              <p className="text-[10px] text-[var(--text-dimmer)]">"{prev.notes}"</p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 border-t border-[var(--border)] flex items-center justify-between gap-2 bg-[var(--bg-deep)]/80 shrink-0 flex-wrap">
          <div className="flex items-center gap-2">
            {canEdit && (
              <button
                type="button"
                onClick={handleEdit}
                disabled={isDeleting}
                className="px-3.5 py-2 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent)]/15 rounded-lg border border-[var(--accent)]/30 transition flex items-center gap-1.5 disabled:opacity-50"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            )}

            {canDelete && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-3.5 py-2 text-xs font-bold text-[var(--negative)] hover:bg-[var(--negative)]/15 rounded-lg border border-[var(--negative)]/30 transition flex items-center gap-1.5 disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </>
                )}
              </button>
            )}
          </div>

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
