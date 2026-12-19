import { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import api from '../services/api';
import { X, Receipt, AlertCircle, Loader2, Pencil, UserCheck, Plus, Trash2, Pin, Equal, SlidersHorizontal } from 'lucide-react';
import { formatMMK } from '../utils/format';
import { getTodayDateString, toDateInputString } from '../utils/date';
import CustomDatePicker from './CustomDatePicker';
import SplitBar from './SplitBar';
import { assignParticipantColors } from '../utils/splitColors';
import { useTheme } from '../context/ThemeContext';
import {
  round2,
  buildEqualShares,
  applyCustomAmountEdit,
  unpinCustomParticipant,
} from '../utils/splitMath';

const getId = (val) => (val && typeof val === 'object' ? val._id : val) || '';

export default function AddExpenseModal({
  isOpen,
  onClose,
  users = [],
  currentUser,
  onExpenseAdded,
  expenseToEdit = null,
  onExpenseUpdated,
}) {
  const { theme } = useTheme();
  const isEditMode = Boolean(expenseToEdit);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [isMultiItem, setIsMultiItem] = useState(false);
  const [items, setItems] = useState([]);
  const [date, setDate] = useState(getTodayDateString());
  const [paidBy, setPaidBy] = useState('');
  const [splitBetween, setSplitBetween] = useState([]);
  const [splitMode, setSplitMode] = useState('equal'); // 'equal' | 'custom'
  const [customAmounts, setCustomAmounts] = useState({});
  const [pinnedUserIds, setPinnedUserIds] = useState([]);
  const [isEditingTotal, setIsEditingTotal] = useState(false);
  const [isBarExpanded, setIsBarExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pinNotice, setPinNotice] = useState('');
  const customRatiosRef = useRef(null);

  const buildRatiosSnapshot = (participantIds, amountsMap, total) => {
    if (!total || total <= 0 || participantIds.length === 0) return null;
    const sum = participantIds.reduce(
      (acc, id) => acc + Math.max(0, parseFloat(amountsMap[id]) || 0),
      0
    );
    if (sum <= 0) return null;
    const ratios = {};
    participantIds.forEach((id) => {
      ratios[id] = Math.max(0, parseFloat(amountsMap[id]) || 0) / total;
    });
    return ratios;
  };

  const scaleAmountsFromRatios = (participantIds, ratios, nextTotal) => {
    if (nextTotal <= 0) {
      const zeros = {};
      participantIds.forEach((id) => {
        zeros[id] = '0';
      });
      return zeros;
    }

    const ratioSum = participantIds.reduce((acc, id) => acc + (ratios?.[id] || 0), 0);
    if (!ratios || ratioSum <= 0) {
      return buildEqualShares(participantIds, nextTotal);
    }

    const isFullyAllocated = Math.abs(ratioSum - 1) <= 0.002;
    const scaled = {};
    let assigned = 0;

    participantIds.forEach((id, idx) => {
      if (isFullyAllocated && idx === participantIds.length - 1) {
        scaled[id] = String(Math.max(0, round2(nextTotal - assigned)));
      } else {
        const share = round2((ratios[id] || 0) * nextTotal);
        scaled[id] = String(share);
        assigned += share;
      }
    });
    return scaled;
  };

  const originalValues = useMemo(() => {
    if (!expenseToEdit) return null;
    const isCustom =
      expenseToEdit.splitType === 'custom' &&
      Array.isArray(expenseToEdit.customSplits) &&
      expenseToEdit.customSplits.length > 0;
    const participantIds = isCustom
      ? expenseToEdit.customSplits.map((s) => getId(s.user)).filter(Boolean)
      : (expenseToEdit.splitBetween || []).map(getId).filter(Boolean);
    const customMap = {};
    if (isCustom) {
      expenseToEdit.customSplits.forEach((s) => {
        const uid = getId(s.user);
        if (uid) customMap[uid] = String(s.amount ?? 0);
      });
    }
    const rawItems = Array.isArray(expenseToEdit.items)
      ? expenseToEdit.items.map((item) => ({
          name: item.name || '',
          amount: item.amount != null ? String(item.amount) : '',
        }))
      : [];
    return {
      title: expenseToEdit.title || '',
      amount: expenseToEdit.amount != null ? String(expenseToEdit.amount) : '',
      items: rawItems,
      date: toDateInputString(expenseToEdit.date),
      paidBy: getId(expenseToEdit.paidBy),
      splitBetween: participantIds,
      splitType: isCustom ? 'custom' : 'equal',
      customAmounts: customMap,
    };
  }, [expenseToEdit]);

  useEffect(() => {
    if (!isOpen) {
      setIsEditingTotal(false);
      setIsBarExpanded(false);
      return;
    }

    setError('');
    setPinNotice('');
    setIsEditingTotal(false);
    setIsBarExpanded(false);
    if (expenseToEdit && originalValues) {
      const validUserIds = new Set(users.map((u) => u._id));
      const nextSplit = originalValues.splitBetween.filter(
        (id) => validUserIds.size === 0 || validUserIds.has(id)
      );
      const resolvedSplit = nextSplit.length > 0 ? nextSplit : users.map((u) => u._id);
      setTitle(originalValues.title);
      setAmount(originalValues.amount);
      if (originalValues.items.length >= 2) {
        setIsMultiItem(true);
        setItems(originalValues.items.map((item) => ({ ...item })));
      } else {
        setIsMultiItem(false);
        setItems([]);
      }
      setDate(originalValues.date);
      setPaidBy(originalValues.paidBy || currentUser?._id || users[0]?._id || '');
      setSplitBetween(resolvedSplit);
      setSplitMode(originalValues.splitType);
      if (originalValues.splitType === 'custom') {
        setCustomAmounts(originalValues.customAmounts);
        setPinnedUserIds(resolvedSplit);
        customRatiosRef.current = buildRatiosSnapshot(
          resolvedSplit,
          originalValues.customAmounts,
          parseFloat(originalValues.amount) || 0
        );
      } else {
        setCustomAmounts({});
        setPinnedUserIds([]);
        customRatiosRef.current = null;
      }
      return;
    }

    setTitle('');
    setAmount('');
    setIsMultiItem(false);
    setItems([]);
    setDate(getTodayDateString());
    setPaidBy(currentUser?._id || users[0]?._id || '');
    setSplitBetween(users.map((u) => u._id));
    setSplitMode('equal');
    setCustomAmounts({});
    setPinnedUserIds([]);
    customRatiosRef.current = null;
  }, [isOpen, expenseToEdit, originalValues, currentUser, users]);

  // Keep selected participants in consistent display order matching `users`
  const orderedSelectedUsers = useMemo(
    () => users.filter((u) => splitBetween.includes(u._id)),
    [users, splitBetween]
  );

  // Assign distinct Palette A colors matching the active theme
  const userColorMap = useMemo(() => {
    const colors = assignParticipantColors(users, theme);
    const map = {};
    users.forEach((u, idx) => {
      map[u._id] = colors[idx];
    });
    return map;
  }, [users, theme]);

  const parsedAmount = parseFloat(amount) || 0;
  const numParticipants = orderedSelectedUsers.length;
  const perPersonShare = numParticipants > 0 ? parsedAmount / numParticipants : 0;

  if (!isOpen) return null;

  const computeItemsSum = (list) =>
    round2(
      list.reduce((sum, item) => {
        const val = parseFloat(item.amount);
        return sum + (Number.isFinite(val) && val > 0 ? val : 0);
      }, 0)
    );

  const handleAmountChange = (nextVal) => {
    setAmount(nextVal);
    setError('');
    setPinNotice('');
    const nextParsed = parseFloat(nextVal) || 0;
    if (splitMode !== 'custom') return;

    const selectedIds = orderedSelectedUsers.map((u) => u._id);
    if (pinnedUserIds.length === 0 || !customRatiosRef.current) {
      setCustomAmounts(buildEqualShares(selectedIds, nextParsed));
      return;
    }

    // Two-way proportional scaling using the saved ratio snapshot so shrinking,
    // backspacing, clearing, or raising Total Amount always preserves exact proportions.
    setCustomAmounts(scaleAmountsFromRatios(selectedIds, customRatiosRef.current, nextParsed));
  };

  const handleEnterMultiItem = () => {
    const seedItems = [
      { name: title, amount },
      { name: '', amount: '' },
    ];
    setItems(seedItems);
    setIsMultiItem(true);
    setError('');
    const sum = computeItemsSum(seedItems);
    handleAmountChange(sum > 0 ? String(sum) : '');
  };

  const handleAddItemRow = () => {
    setItems((prev) => [...prev, { name: '', amount: '' }]);
    setError('');
  };

  const handleItemChange = (index, field, value) => {
    const nextItems = items.map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item
    );
    setItems(nextItems);
    setError('');
    if (field === 'amount') {
      const sum = computeItemsSum(nextItems);
      handleAmountChange(sum > 0 ? String(sum) : '');
    }
  };

  const handleRemoveItemRow = (index) => {
    const nextItems = items.filter((_, idx) => idx !== index);
    setError('');
    if (nextItems.length <= 1) {
      const remaining = nextItems[0] || { name: '', amount: '' };
      setIsMultiItem(false);
      setItems([]);
      setTitle(remaining.name || '');
      handleAmountChange(remaining.amount || '');
      return;
    }
    setItems(nextItems);
    const sum = computeItemsSum(nextItems);
    handleAmountChange(sum > 0 ? String(sum) : '');
  };

  const handleSplitModeChange = (nextMode) => {
    setSplitMode(nextMode);
    setError('');
    setPinNotice('');
    if (nextMode === 'custom') {
      const selectedIds = orderedSelectedUsers.map((u) => u._id);
      setCustomAmounts(buildEqualShares(selectedIds, parsedAmount));
      setPinnedUserIds([]);
      customRatiosRef.current = null;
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
          customRatiosRef.current = null;
        } else {
          customRatiosRef.current = buildRatiosSnapshot(nextIds, customAmounts, parsedAmount);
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
          customRatiosRef.current = null;
        } else {
          const currentAssigned = orderedSelectedUsers.reduce(
            (sum, u) => sum + (parseFloat(customAmounts[u._id]) || 0),
            0
          );
          const remaining = Math.max(0, round2(parsedAmount - currentAssigned));
          const nextAmounts = {
            ...customAmounts,
            [userId]: String(remaining),
          };
          setCustomAmounts(nextAmounts);
          customRatiosRef.current = buildRatiosSnapshot(nextIds, nextAmounts, parsedAmount);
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
        customRatiosRef.current = null;
      } else {
        const next = { ...customAmounts };
        allIds.forEach((id) => {
          if (next[id] === undefined) next[id] = '0';
        });
        setCustomAmounts(next);
        customRatiosRef.current = buildRatiosSnapshot(allIds, next, parsedAmount);
      }
    }
  };

  const handleCustomInputChange = (userId, rawVal) => {
    setError('');
    const selectedIds = orderedSelectedUsers.map((u) => u._id);
    const { nextAmounts, nextPinned, clamped, maxAllowed } = applyCustomAmountEdit({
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
    setPinNotice(
      clamped
        ? `Capped at ${formatMMK(maxAllowed)} — other pinned amounts stay fixed (click their pin to unpin).`
        : ''
    );
    customRatiosRef.current = buildRatiosSnapshot(selectedIds, nextAmounts, parsedAmount);
  };

  const handleSetSingleAmountFromBar = (userId, numericVal) => {
    setError('');
    const selectedIds = orderedSelectedUsers.map((u) => u._id);
    const { nextAmounts, nextPinned, clamped, maxAllowed } = applyCustomAmountEdit({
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
    setPinNotice(
      clamped
        ? `Capped at ${formatMMK(maxAllowed)} — other pinned amounts stay fixed (click their pin to unpin).`
        : ''
    );
    customRatiosRef.current = buildRatiosSnapshot(selectedIds, nextAmounts, parsedAmount);
  };

  const handleCustomDragSingle = (draggedId, numericVal, snapshot, dragPinnedIds) => {
    setError('');
    setPinNotice('');
    const selectedIds = orderedSelectedUsers.map((u) => u._id);
    const snapshotAmounts = {};
    snapshot.forEach((item) => {
      snapshotAmounts[item.id] = String(item.amount);
    });
    const { nextAmounts, nextPinned } = applyCustomAmountEdit({
      participantIds: selectedIds,
      currentAmounts: snapshotAmounts,
      pinnedIds: dragPinnedIds,
      targetUserId: draggedId,
      rawValue: String(numericVal),
      totalAmount: parsedAmount,
      preserveInputText: false,
    });
    setCustomAmounts(nextAmounts);
    setPinnedUserIds(nextPinned);
    customRatiosRef.current = buildRatiosSnapshot(selectedIds, nextAmounts, parsedAmount);
  };

  const handleUnpinUser = (userId) => {
    setError('');
    setPinNotice('');
    const selectedIds = orderedSelectedUsers.map((u) => u._id);
    const { nextAmounts, nextPinned } = unpinCustomParticipant({
      participantIds: selectedIds,
      currentAmounts: customAmounts,
      pinnedIds: pinnedUserIds,
      targetUserId: userId,
      totalAmount: parsedAmount,
    });
    setCustomAmounts(nextAmounts);
    setPinnedUserIds(nextPinned);
    customRatiosRef.current =
      nextPinned.length === 0
        ? null
        : buildRatiosSnapshot(selectedIds, nextAmounts, parsedAmount);
  };

  const handleCustomDragChange = (nextAmountsByUserId, touchedIds = []) => {
    setError('');
    setPinNotice('');
    const selectedIds = orderedSelectedUsers.map((u) => u._id);
    const next = { ...customAmounts };
    Object.entries(nextAmountsByUserId).forEach(([id, val]) => {
      next[id] = String(round2(Math.max(0, Number(val) || 0)));
    });
    setCustomAmounts(next);
    if (touchedIds.length > 0) {
      setPinnedUserIds((prev) => Array.from(new Set([...prev, ...touchedIds])));
    }
    customRatiosRef.current = buildRatiosSnapshot(selectedIds, next, parsedAmount);
  };

  const handleEqualizeCustom = () => {
    const selectedIds = orderedSelectedUsers.map((u) => u._id);
    setCustomAmounts(buildEqualShares(selectedIds, parsedAmount));
    setPinnedUserIds([]);
    setPinNotice('');
    customRatiosRef.current = null;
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
    let resolvedTitle = title.trim();
    let resolvedAmount = parsedAmount;
    let itemsPayload = [];

    if (isMultiItem) {
      const cleaned = [];
      for (let i = 0; i < items.length; i++) {
        const name = (items[i]?.name || '').trim();
        const itemAmount = parseFloat(items[i]?.amount);
        if (!name) {
          setError(`Please enter a description for item #${i + 1}`);
          return;
        }
        if (!Number.isFinite(itemAmount) || itemAmount <= 0) {
          setError(`Please enter a valid amount greater than 0 for "${name}"`);
          return;
        }
        cleaned.push({ name, amount: round2(itemAmount) });
      }
      if (cleaned.length === 0) {
        setError('Please add at least one item');
        return;
      }
      if (cleaned.length === 1) {
        resolvedTitle = cleaned[0].name;
        resolvedAmount = cleaned[0].amount;
        itemsPayload = [];
      } else {
        const joined = cleaned.map((item) => item.name).join(', ');
        resolvedTitle = joined.length <= 200 ? joined : `${joined.slice(0, 197).trimEnd()}...`;
        resolvedAmount = round2(cleaned.reduce((sum, item) => sum + item.amount, 0));
        itemsPayload = cleaned;
      }
    } else {
      if (!resolvedTitle) {
        setError('Please enter a title for the expense');
        return;
      }
      if (!resolvedAmount || resolvedAmount <= 0) {
        setError('Please enter a valid amount greater than 0');
        return;
      }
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
      if (customSum > resolvedAmount + 0.05) {
        setError(
          `Custom split total (${formatMMK(customSum)}) cannot exceed Total Amount (${formatMMK(resolvedAmount)})`
        );
        return;
      }
      if (Math.abs(customSum - resolvedAmount) > 0.05) {
        setError(
          isMultiItem
            ? `Custom split total (${formatMMK(customSum)}) must equal Total Amount (${formatMMK(resolvedAmount)}) — use "Fill Remaining"`
            : `Custom split total (${formatMMK(customSum)}) must equal Total Amount (${formatMMK(resolvedAmount)}) — use "Fill Remaining" or "Set Total"`
        );
        return;
      }
    }

    setLoading(true);
    setError('');

    const payload = {
      title: resolvedTitle,
      items: itemsPayload,
      amount: resolvedAmount,
      paidBy,
      splitBetween: selectedIds,
      splitType: splitMode,
      customSplits: splitMode === 'custom' ? customSplitsPayload : [],
      date: date || getTodayDateString(),
    };

    try {
      if (isEditMode) {
        const res = await api.put(`/expenses/${expenseToEdit._id}`, payload);
        if (res.data.success) {
          if (onExpenseUpdated) onExpenseUpdated(res.data.expense);
          else if (onExpenseAdded) onExpenseAdded(res.data.expense);
          onClose();
        }
      } else {
        const res = await api.post('/expenses', payload);
        if (res.data.success) {
          if (onExpenseAdded) onExpenseAdded(res.data.expense);
          onClose();
        }
      }
    } catch (err) {
      console.error(isEditMode ? 'Failed to update expense:' : 'Failed to create expense:', err);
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
              {isEditMode ? <Pencil className="w-4 h-4" /> : <Receipt className="w-4 h-4" />}
            </div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-bright)]">
                {isEditMode ? 'Edit Expense' : 'Add New Expense'}
              </h2>
              {isEditMode && expenseToEdit?.editHistory?.length > 0 && (
                <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#ecc48d]/15 text-[#ecc48d] border border-[#ecc48d]/30">
                  Edited
                </span>
              )}
            </div>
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
          {isEditMode ? (
            <div className="px-3 py-2 bg-[var(--bg-deep)] border border-[var(--border)] rounded-lg text-[11px] text-[var(--text-muted)] flex items-center justify-between gap-2 flex-wrap">
              <span>Current values are prefilled — change only what you need to fix.</span>
              {expenseToEdit?.createdBy?.name && (
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                  <UserCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
                  Added by {expenseToEdit.createdBy._id === currentUser?._id ? 'You' : expenseToEdit.createdBy.name}
                </span>
              )}
            </div>
          ) : (
            currentUser?.name && (
              <div className="px-3 py-2 bg-[var(--bg-deep)] border border-[var(--border)] rounded-lg text-[11px] text-[var(--text-muted)] flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
                  Recorded by <strong className="text-[var(--text-primary)]">{currentUser.name} (You)</strong>
                </span>
              </div>
            )
          )}

          {error && (
            <div className="p-3 bg-[var(--negative)]/10 border border-[var(--negative)]/30 rounded-lg text-[var(--negative)] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Single Description/Amount OR Multiple Items List */}
          {!isMultiItem ? (
            <>
              {/* Title */}
              <div>
                <div className="flex items-center justify-between mb-1.5 gap-2">
                  <label className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                    Expense Description
                  </label>
                  <button
                    type="button"
                    onClick={handleEnterMultiItem}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent)] hover:underline transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add item</span>
                  </button>
                </div>
                <input
                  type="text"
                  placeholder={isEditMode && originalValues?.title ? originalValues.title : 'e.g. Eggs, WiFi bill'}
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
                      placeholder={isEditMode && originalValues?.amount ? originalValues.amount : '0'}
                      value={amount}
                      onChange={(e) => handleAmountChange(e.target.value)}
                      onFocus={() => setIsEditingTotal(true)}
                      onBlur={() => setIsEditingTotal(false)}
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
            </>
          ) : (
            <>
              {/* Items Box */}
              <div>
                <div className="flex items-center justify-between mb-1.5 gap-2">
                  <label className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                    Items ({items.length})
                  </label>
                  <span className="text-[11px] text-[var(--text-dimmer)]">
                    Title will be saved from these names
                  </span>
                </div>

                <div className="p-2.5 sm:p-3 bg-[var(--bg-deep)] border border-[var(--border)] rounded-lg space-y-2">
                  {items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder={idx === 0 ? 'e.g. Eggs' : idx === 1 ? 'e.g. Snack' : `Item ${idx + 1}`}
                        value={item.name}
                        onChange={(e) => handleItemChange(idx, 'name', e.target.value)}
                        className="flex-1 min-w-0 px-3 py-2 text-sm bg-[var(--bg-base)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)] transition"
                        required
                      />
                      <div className="relative w-28 sm:w-32 shrink-0">
                        <input
                          type="number"
                          step="any"
                          min="1"
                          placeholder="0"
                          value={item.amount}
                          onChange={(e) => handleItemChange(idx, 'amount', e.target.value)}
                          onFocus={() => setIsEditingTotal(true)}
                          onBlur={() => setIsEditingTotal(false)}
                          className="w-full pl-2.5 pr-10 py-2 text-sm bg-[var(--bg-base)] border border-[var(--border)] text-[var(--text-bright)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)] font-bold text-right transition"
                          required
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-black text-[var(--text-muted)] pointer-events-none">
                          MMK
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveItemRow(idx)}
                        className="p-2 text-[var(--text-dimmer)] hover:text-[var(--negative)] hover:bg-[var(--negative)]/15 rounded-lg transition shrink-0"
                        title={items.length <= 2 ? 'Remove item and switch to single' : 'Remove item'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={handleAddItemRow}
                    className="w-full py-2 mt-1 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent)]/10 border border-dashed border-[var(--accent)]/40 rounded-lg transition flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add another item</span>
                  </button>
                </div>
              </div>

              {/* Separate Total Sum Box & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                    Total Amount (Sum)
                  </label>
                  <div className="w-full px-3.5 py-2.5 text-sm bg-[var(--bg-deep)] border border-[var(--accent)]/40 text-[var(--accent)] rounded-lg flex items-center justify-between font-black">
                    <span>{parsedAmount > 0 ? parsedAmount.toLocaleString('en-US') : '0'}</span>
                    <span className="text-xs text-[var(--text-muted)] font-black">MMK</span>
                  </div>
                </div>

                <CustomDatePicker
                  label="Date"
                  value={date}
                  onChange={setDate}
                />
              </div>
            </>
          )}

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

          {/* Split + Equal/Custom Toggle Button */}
          <div>
            <div className="flex items-center justify-between mb-1.5 gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  Split
                </span>
                <button
                  type="button"
                  onClick={() => handleSplitModeChange(splitMode === 'equal' ? 'custom' : 'equal')}
                  title={splitMode === 'equal' ? 'Switch to custom split' : 'Switch to equal split'}
                  aria-label="Toggle split mode"
                  aria-pressed={splitMode === 'custom'}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold bg-[var(--bg-base)] border border-[var(--border)] hover:border-[var(--accent)]/50 hover:bg-[var(--bg-surface)] text-[var(--accent)] rounded-lg transition-colors cursor-pointer"
                >
                  {splitMode === 'equal' ? (
                    <Equal className="w-3.5 h-3.5" />
                  ) : (
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  )}
                  <span>{splitMode === 'equal' ? 'Equal' : 'Custom'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleSelectAll}
                className="text-xs font-bold text-[var(--accent)] hover:underline"
              >
                Select All
              </button>
            </div>

            <div
              className={`grid grid-cols-1 gap-2 bg-[var(--bg-deep)] p-3 border border-[var(--border)] ${
                isBarExpanded ? 'rounded-lg' : 'rounded-t-lg border-b-0'
              }`}
            >
              {users.map((u) => {
                const isChecked = splitBetween.includes(u._id);
                const participantColor = userColorMap[u._id] || u.avatarColor || 'var(--accent)';
                const isPinned =
                  splitMode === 'custom' && isChecked && pinnedUserIds.includes(u._id);

                return (
                  <div
                    key={u._id}
                    className={`flex items-center justify-between gap-2 p-2 rounded-md border transition text-sm ${
                      isChecked
                        ? 'bg-[var(--bg-surface)] border-[var(--border-hover)] text-[var(--text-bright)] font-medium shadow-2xs'
                        : 'bg-transparent border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]'
                    }`}
                    style={
                      isPinned
                        ? {
                            borderColor: `${participantColor}88`,
                            boxShadow: `0 0 11px -3px ${participantColor}66, inset 0 0 0 1px ${participantColor}20`,
                          }
                        : undefined
                    }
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
                        style={{
                          backgroundColor: participantColor,
                          boxShadow: isPinned ? `0 0 8px 0 ${participantColor}88` : undefined,
                        }}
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
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isPinned && (
                          <button
                            type="button"
                            onClick={() => handleUnpinUser(u._id)}
                            title="Pinned — stays fixed while auto users split the rest. Click to unpin."
                            aria-label={`Unpin ${u.name}`}
                            className="p-1 rounded transition hover:bg-[var(--bg-elevated)] cursor-pointer"
                            style={{
                              color: participantColor,
                              filter: `drop-shadow(0 0 4px ${participantColor}99)`,
                            }}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <div className="relative w-32 sm:w-36 shrink-0">
                          <input
                            type="number"
                            step="any"
                            min="0"
                            max={parsedAmount > 0 ? parsedAmount : undefined}
                            placeholder={
                              isEditMode && originalValues?.customAmounts?.[u._id] !== undefined
                                ? originalValues.customAmounts[u._id]
                                : '0'
                            }
                            value={customAmounts[u._id] ?? ''}
                            onChange={(e) => handleCustomInputChange(u._id, e.target.value)}
                            className="w-full pl-2.5 pr-10 py-1.5 text-xs bg-[var(--bg-base)] border border-[var(--border)] text-[var(--text-bright)] rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)] font-bold text-right transition"
                            style={
                              isPinned
                                ? {
                                    borderColor: `${participantColor}99`,
                                    boxShadow: `0 0 8px -2px ${participantColor}66`,
                                  }
                                : undefined
                            }
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-black text-[var(--text-muted)] pointer-events-none">
                            MMK
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Collapsed Split Bar attached flush to bottom of user list */}
            {!isBarExpanded && (
              <SplitBar
                participants={splitBarParticipants}
                totalAmount={parsedAmount}
                mode={splitMode}
                pinnedIds={pinnedUserIds}
                isBlurred={isEditingTotal}
                isExpanded={false}
                onToggleExpand={() => setIsBarExpanded(true)}
              />
            )}

            {splitMode === 'custom' && pinNotice && (
              <p className="mt-1.5 px-1 text-[11px] font-semibold text-[#F59E0B]">
                {pinNotice}
              </p>
            )}
          </div>

          {/* Expanded Interactive Glass Tube Split Bar */}
          {isBarExpanded && (
            <SplitBar
              participants={splitBarParticipants}
              totalAmount={parsedAmount}
              mode={splitMode}
              pinnedIds={pinnedUserIds}
              isBlurred={isEditingTotal}
              isExpanded={true}
              onToggleExpand={() => setIsBarExpanded(false)}
              onDragChange={handleCustomDragChange}
              onDragSingle={handleCustomDragSingle}
              onSetSingleAmount={handleSetSingleAmountFromBar}
              onSetTotalAmount={
                isMultiItem
                  ? undefined
                  : (nextTotal) => {
                      const rounded = round2(nextTotal);
                      setAmount(String(rounded));
                      const selectedIds = orderedSelectedUsers.map((u) => u._id);
                      customRatiosRef.current = buildRatiosSnapshot(selectedIds, customAmounts, rounded);
                    }
              }
              onEqualize={handleEqualizeCustom}
            />
          )}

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
              ) : isEditMode ? (
                'Save Changes'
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
