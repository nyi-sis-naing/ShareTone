import { createPortal } from 'react-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import { formatMonthLabel } from '../utils/date';

export default function ClearHistoryModal({
  isOpen,
  onClose,
  selectedMonth,
  clearScope,
  setClearScope,
  onConfirmClear,
  clearing,
}) {
  if (!isOpen) return null;

  const isMonthSpecific = selectedMonth !== 'all';

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 pt-3 sm:p-4 overflow-y-auto bg-[var(--bg-base)]/85 backdrop-blur-xs animate-fade-in text-[var(--text-primary)]">
      <div className="bg-[var(--bg-surface)] rounded-lg shadow-2xl border border-[var(--border)] w-full max-w-md p-5 sm:p-6 space-y-4 text-[var(--text-primary)] my-2 sm:my-auto max-h-[calc(100dvh-1.5rem)] sm:max-h-[90vh] overflow-y-auto">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[var(--negative)]/15 text-[var(--negative)] flex items-center justify-center shrink-0 border border-[var(--negative)]/30">
            <AlertCircle className="w-5 h-5 stroke-[2]" />
          </div>
          <div>
            <h3 className="font-bold text-[var(--text-bright)] text-base">Clear Activity History</h3>
            <p className="text-xs text-[var(--text-muted)]">Choose what history you want to remove</p>
          </div>
        </div>

        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          This will permanently delete the selected logged expenses and settlements and automatically recalculate pairwise balances.
        </p>

        {/* Scope options */}
        {isMonthSpecific ? (
          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-3 p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-deep)] cursor-pointer hover:border-[var(--border-hover)] transition">
              <input
                type="radio"
                name="clearScope"
                value="month"
                checked={clearScope === 'month'}
                onChange={() => setClearScope('month')}
                className="accent-[var(--accent)]"
              />
              <div>
                <p className="text-xs font-bold text-[var(--text-bright)]">
                  Clear {formatMonthLabel(selectedMonth)} only
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Deletes only transactions in this month
                </p>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-deep)] cursor-pointer hover:border-[var(--border-hover)] transition">
              <input
                type="radio"
                name="clearScope"
                value="all"
                checked={clearScope === 'all'}
                onChange={() => setClearScope('all')}
                className="accent-[var(--accent)]"
              />
              <div>
                <p className="text-xs font-bold text-[var(--text-bright)]">Clear All History</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Wipes all expenses & resets all balances to 0 MMK
                </p>
              </div>
            </label>
          </div>
        ) : (
          <div className="p-3 bg-[var(--negative)]/10 border border-[var(--negative)]/30 rounded-lg text-[var(--negative)] text-xs font-medium">
            You are about to clear <strong>all historical expenses and settlements</strong>. All roommate balances will reset to 0 MMK.
          </div>
        )}

        <div className="pt-2 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={clearing}
            className="px-4 py-2 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-bright)] hover:bg-[var(--bg-elevated)] rounded-lg transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirmClear}
            disabled={clearing}
            className="px-4 py-2 text-xs font-black text-[var(--on-accent)] bg-[var(--negative)] hover:bg-[#ff7890] rounded-lg shadow-xs shadow-[var(--negative)]/20 transition flex items-center gap-1.5 disabled:opacity-50"
          >
            {clearing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Clearing...</span>
              </>
            ) : (
              'Confirm & Clear'
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
