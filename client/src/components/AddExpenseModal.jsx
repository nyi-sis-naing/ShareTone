import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import api from '../services/api';
import { X, Receipt, AlertCircle, Loader2 } from 'lucide-react';
import { formatMMK } from '../utils/format';
import { getTodayDateString } from '../utils/date';
import CustomDatePicker from './CustomDatePicker';
import SplitBar from './SplitBar';
import { assignParticipantColors } from '../utils/splitColors';
import { round2, buildEqualShares, applyCustomAmountEdit } from '../utils/splitMath';

export default function AddExpenseModal({
  isOpen,
  onClose,
  users = [],
  currentUser,
  onExpenseAdded,
}) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [paidBy, setPaidBy] = useState('');
  const [splitBetween, setSplitBetween] = useState([]);
  const [splitMode, setSplitMode] = useState('equal'); // 'equal' | 'custom'
  const [customAmounts, setCustomAmounts] = useState({});
  const [pinnedUserIds, setPinnedUserIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setAmount('');
      setDate(getTodayDateString());
      setPaidBy(currentUser?._id || users[0]?._id || '');
      setSplitBetween(users.map((u) => u._id));
      setSplitMode('equal');
      setCustomAmounts({});
      setPinnedUserIds([]);
      setError('');
    }
  }, [isOpen, currentUser, users]);

  // Keep selected participants in consistent display order matching `users`
  const orderedSelectedUsers = useMemo(
    () => users.filter((u) => splitBetween.includes(u._id)),
    [users, splitBetween]
  );

  // Assign distinct colors across all household users so list dots and tube liquids match
  const userColorMap = useMemo(() => {
    const colors = assignParticipantColors(users);
    const map = {};
    users.forEach((u, idx) => {
      map[u._id] = colors[idx];
    });
    return map;
  }, [users]);

  const parsedAmount = parseFloat(amount) || 0;
  const numParticipants = orderedSelectedUsers.length;
  const perPersonShare = numParticipants > 0 ? parsedAmount / numParticipants : 0;

  if (!isOpen) return null;

  const handleAmountChange = (nextVal) => {
    setAmount(nextVal);
    setError('');
    const nextParsed = parseFloat(nextVal) || 0;
    if (splitMode !== 'custom') return;

    const selectedIds = orderedSelectedUsers.map((u) => u._id);
    if (pinnedUserIds.length === 0) {
      setCustomAmounts(buildEqualShares(selectedIds, nextParsed));
      return;
    }

    const currentSum = round2(
      selectedIds.reduce((sum, id) => sum + (parseFloat(customAmounts[id]) || 0), 0)
    );
    if (nextParsed > 0 && currentSum > nextParsed + 0.01) {
      // Never let custom total exceed the real total amount
      const scaled = {};
      let assigned = 0;
      selectedIds.forEach((id, idx) => {
        if (idx === selectedIds.length - 1) {
          scaled[id] = String(Math.max(0, round2(nextParsed - assigned)));
        } else {
          const share = round2(((parseFloat(customAmounts[id]) || 0) / currentSum) * nextParsed);
          scaled[id] = String(share);
          assigned += share;
        }
      });
      setCustomAmounts(scaled);
    }
  };

  const handleSplitModeChange = (nextMode) => {
    setSplitMode(nextMode);
    setError('');
    if (nextMode === 'custom') {
      const selectedIds = orderedSelectedUsers.map((u) => u._id);
      setCustomAmounts(buildEqualShares(selectedIds, parsedAmount));
      setPinnedUserIds([]);
    }
  };

  const handleToggleParticipant = (userId) => {
    if (splitBetween.includes(userId)) {
      if (splitBetween.length === 1) {
        setError('At least one person must be included in the split');
        return;
      }
      setError('');
      const nextIds = users
        .map((u) => u._id)
        .filter((id) => id !== userId && splitBetween.includes(id));
      setSplitBetween(nextIds);

      if (splitMode === 'custom') {
        const nextPinned = pinnedUserIds.filter((id) => id !== userId);
        setPinnedUserIds(nextPinned);
        if (nextPinned.length === 0) {
          setCustomAmounts(buildEqualShares(nextIds, parsedAmount));
        }
      }
    } else {
      setError('');
      const nextIds = users
        .map((u) => u._id)
        .filter((id) => id === userId || splitBetween.includes(id));
      setSplitBetween(nextIds);

      if (splitMode === 'custom') {
        if (pinnedUserIds.length === 0) {
          setCustomAmounts(buildEqualShares(nextIds, parsedAmount));
        } else {
          const currentAssigned = orderedSelectedUsers.reduce(
            (sum, u) => sum + (parseFloat(customAmounts[u._id]) || 0),
            0
          );
          const remaining = Math.max(0, round2(parsedAmount - currentAssigned));
          setCustomAmounts((prev) => ({
            ...prev,
            [userId]: String(remaining),
          }));
        }
      }
    }
  };

  const handleSelectAll = () => {
    const allIds = users.map((u) => u._id);
    setSplitBetween(allIds);
    setError('');
    if (splitMode === 'custom') {
      if (pinnedUserIds.length === 0) {
        setCustomAmounts(buildEqualShares(allIds, parsedAmount));
      } else {
        setCustomAmounts((prev) => {
          const next = { ...prev };
          allIds.forEach((id) => {
            if (next[id] === undefined) next[id] = '0';
          });
          return next;
        });
      }
    }
  };

  const handleCustomInputChange = (userId, rawVal) => {
    setError('');
    const selectedIds = orderedSelectedUsers.map((u) => u._id);
    const { nextAmounts, nextPinned } = applyCustomAmountEdit({
      participantIds: selectedIds,
      currentAmounts: customAmounts,
      pinnedIds: pinnedUserIds,
      targetUserId: userId,
      rawValue: rawVal,
      totalAmount: parsedAmount,
      preserveInputText: true,
    });
    setCustomAmounts(nextAmounts);
    setPinnedUserIds(nextPinned);
  };

  const handleSetSingleAmountFromBar = (userId, numericVal) => {
    setError('');
    const selectedIds = orderedSelectedUsers.map((u) => u._id);
    const { nextAmounts, nextPinned } = applyCustomAmountEdit({
      participantIds: selectedIds,
      currentAmounts: customAmounts,
      pinnedIds: pinnedUserIds,
      targetUserId: userId,
      rawValue: String(numericVal),
      totalAmount: parsedAmount,
      preserveInputText: false,
    });
    setCustomAmounts(nextAmounts);
    setPinnedUserIds(nextPinned);
  };

  const handleCustomDragChange = (nextAmountsByUserId, touchedIds = []) => {
    setError('');
    setCustomAmounts((prev) => {
      const next = { ...prev };
      Object.entries(nextAmountsByUserId).forEach(([id, val]) => {
        next[id] = String(round2(Math.max(0, Number(val) || 0)));
      });
      return next;
    });
    if (touchedIds.length > 0) {
      setPinnedUserIds((prev) => Array.from(new Set([...prev, ...touchedIds])));
    }
  };

  const handleEqualizeCustom = () => {
    const selectedIds = orderedSelectedUsers.map((u) => u._id);
    setCustomAmounts(buildEqualShares(selectedIds, parsedAmount));
    setPinnedUserIds([]);
    setError('');
  };

  const splitBarParticipants = orderedSelectedUsers.map((u) => ({
    user: u,
    color: userColorMap[u._id] || u.avatarColor || 'var(--accent)',
    amount:
      splitMode === 'custom'
        ? Math.max(0, parseFloat(customAmounts[u._id]) || 0)
        : round2(perPersonShare),
  }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a title for the expense');
      return;
    }
    if (!parsedAmount || parsedAmount <= 0) {
      setError('Please enter a valid amount greater than 0');
      return;
    }
    if (orderedSelectedUsers.length === 0) {
      setError('Please select at least one person to split this with');
      return;
    }

    const selectedIds = orderedSelectedUsers.map((u) => u._id);
    let customSplitsPayload = [];

    if (splitMode === 'custom') {
      customSplitsPayload = orderedSelectedUsers.map((u) => ({
        user: u._id,
        amount: round2(Math.max(0, parseFloat(customAmounts[u._id]) || 0)),
      }));
      const customSum = round2(
        customSplitsPayload.reduce((sum, item) => sum + item.amount, 0)
      );
      if (customSum > parsedAmount + 0.05) {
        setError(
          `Custom split total (${formatMMK(customSum)}) cannot exceed Total Amount (${formatMMK(parsedAmount)})`
        );
        return;
      }
      if (Math.abs(customSum - parsedAmount) > 0.05) {
        setError(
          `Custom split total (${formatMMK(customSum)}) must equal Total Amount (${formatMMK(parsedAmount)}) — use "Fill Remaining" or "Set Total"`
        );
        return;
      }
    }

    setLoading(true);
    setError('');

    try {
      const res = await api.post('/expenses', {
        title: title.trim(),
        amount: parsedAmount,
        paidBy,
        splitBetween: selectedIds,
        splitType: splitMode,
        customSplits: splitMode === 'custom' ? customSplitsPayload : undefined,
        date: date ? new Date(date) : new Date(),
      });

      if (res.data.success) {
        if (onExpenseAdded) onExpenseAdded();
        onClose();
      }
    } catch (err) {
      console.error('Failed to create expense:', err);
      setError(err.response?.data?.message || 'Failed to save expense');
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-start sm:items-center justify-center p-2.5 pt-3 sm:p-4 overflow-y-auto bg-[var(--bg-base)]/85 backdrop-blur-xs animate-fade-in text-[var(--text-primary)]">
      <div className="bg-[var(--bg-surface)] rounded-lg shadow-2xl border border-[var(--border)] w-full max-w-xl overflow-hidden flex flex-col my-1 sm:my-auto max-h-[calc(100dvh-1rem)] sm:max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[var(--border)] flex items-center justify-between bg-[var(--bg-deep)]/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent)]/15 text-[var(--accent)] flex items-center justify-center border border-[var(--accent)]/30">
              <Receipt className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-bright)]">Add New Expense</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-bright)] hover:bg-[var(--bg-elevated)] rounded-lg transition"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-3.5 sm:space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="p-3 bg-[var(--negative)]/10 border border-[var(--negative)]/30 rounded-lg text-[var(--negative)] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
              Expense Description
            </label>
            <input
              type="text"
              placeholder="e.g. Costco groceries, WiFi bill"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[var(--bg-base)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)] transition"
              required
            />
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                Total Amount
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  min="1"
                  placeholder="0"
                  value={amount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  className="w-full pl-3.5 pr-12 py-2.5 text-sm bg-[var(--bg-base)] border border-[var(--border)] text-[var(--text-bright)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)] font-bold transition"
                  required
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] font-black text-xs pointer-events-none">
                  MMK
                </span>
              </div>
            </div>

            <CustomDatePicker
              label="Date"
              value={date}
              onChange={setDate}
            />
          </div>

          {/* Paid By */}
          <div>
            <label className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
              Who Paid?
            </label>
            <select
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[var(--bg-base)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)] transition font-medium"
            >
              {users.map((u) => (
                <option key={u._id} value={u._id} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                  {u.name} {u._id === currentUser?._id ? '(You)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Split Between + Equal/Custom Dropdown */}
          <div>
            <div className="flex items-center justify-between mb-1.5 gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  Split
                </span>
                <select
                  value={splitMode}
                  onChange={(e) => handleSplitModeChange(e.target.value)}
                  aria-label="Split mode"
                  className="px-2 py-0.5 text-xs font-bold bg-[var(--bg-base)] border border-[var(--border)] hover:border-[var(--border-hover)] text-[var(--accent)] rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)] transition cursor-pointer"
                >
                  <option value="equal" className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                    Equal
                  </option>
                  <option value="custom" className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                    Custom
                  </option>
                </select>
                <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  Between
                </span>
              </div>

              <button
                type="button"
                onClick={handleSelectAll}
                className="text-xs font-bold text-[var(--accent)] hover:underline"
              >
                Select All
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 bg-[var(--bg-deep)] p-3 rounded-lg border border-[var(--border)]">
              {users.map((u) => {
                const isChecked = splitBetween.includes(u._id);
                const participantColor = userColorMap[u._id] || u.avatarColor || 'var(--accent)';

                return (
                  <div
                    key={u._id}
                    className={`flex items-center justify-between gap-2 p-2 rounded-md border transition text-sm ${
                      isChecked
                        ? 'bg-[var(--bg-surface)] border-[var(--border-hover)] text-[var(--text-bright)] font-medium shadow-2xs'
                        : 'bg-transparent border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleToggleParticipant(u._id)}
                        className="w-4 h-4 accent-[var(--accent)] rounded border-[var(--border)] shrink-0"
                      />
                      <div
                        className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] text-[var(--on-accent)] font-black shrink-0"
                        style={{ backgroundColor: participantColor }}
                      >
                        {u.name.charAt(0)}
                      </div>
                      <span className="truncate">
                        {u.name} {u._id === currentUser?._id ? '(You)' : ''}
                      </span>
                    </label>

                    {isChecked && splitMode === 'equal' && parsedAmount > 0 && (
                      <span
                        className="text-xs font-bold shrink-0"
                        style={{ color: participantColor }}
                      >
                        {formatMMK(perPersonShare)}
                      </span>
                    )}

                    {isChecked && splitMode === 'custom' && (
                      <div className="relative w-32 sm:w-36 shrink-0">
                        <input
                          type="number"
                          step="any"
                          min="0"
                          max={parsedAmount > 0 ? parsedAmount : undefined}
                          placeholder="0"
                          value={customAmounts[u._id] ?? ''}
                          onChange={(e) => handleCustomInputChange(u._id, e.target.value)}
                          className="w-full pl-2.5 pr-10 py-1.5 text-xs bg-[var(--bg-base)] border border-[var(--border)] text-[var(--text-bright)] rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)] font-bold text-right transition"
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-black text-[var(--text-muted)] pointer-events-none">
                          MMK
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Glass Tube Split Bar */}
          <SplitBar
            participants={splitBarParticipants}
            totalAmount={parsedAmount}
            mode={splitMode}
            onDragChange={handleCustomDragChange}
            onSetSingleAmount={handleSetSingleAmountFromBar}
            onSetTotalAmount={(nextTotal) => setAmount(String(round2(nextTotal)))}
            onEqualize={handleEqualizeCustom}
          />

          {/* Submit Buttons */}
          <div className="pt-1 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 text-sm font-semibold text-[var(--text-muted)] hover:text-[var(--text-bright)] hover:bg-[var(--bg-elevated)] rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 text-sm font-black text-[var(--on-accent)] bg-[var(--accent)] hover:bg-[var(--accent)]/90 active:bg-[#68c9b8] rounded-lg shadow-md shadow-[var(--accent)]/20 transition flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Expense'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
