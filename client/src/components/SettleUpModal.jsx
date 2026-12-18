import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import api from '../services/api';
import { X, CheckCircle, ArrowRight, AlertCircle, Loader2, Pencil, UserCheck } from 'lucide-react';
import { getTodayDateString, toDateInputString } from '../utils/date';
import CustomDatePicker from './CustomDatePicker';

const getId = (val) => (val && typeof val === 'object' ? val._id : val) || '';

export default function SettleUpModal({
  isOpen,
  onClose,
  users = [],
  prefillPair,
  currentUser,
  onSettled,
  settlementToEdit = null,
  onSettlementUpdated,
}) {
  const isEditMode = Boolean(settlementToEdit);

  const [payer, setPayer] = useState('');
  const [receiver, setReceiver] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [notes, setNotes] = useState('Payment settled via Venmo/Cash');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const originalValues = useMemo(() => {
    if (!settlementToEdit) return null;
    return {
      payer: getId(settlementToEdit.payer),
      receiver: getId(settlementToEdit.receiver),
      amount: settlementToEdit.amount != null ? String(settlementToEdit.amount) : '',
      date: toDateInputString(settlementToEdit.date),
      notes: settlementToEdit.notes || '',
    };
  }, [settlementToEdit]);

  useEffect(() => {
    if (!isOpen) return;

    setError('');
    if (settlementToEdit && originalValues) {
      setPayer(originalValues.payer);
      setReceiver(originalValues.receiver);
      setAmount(originalValues.amount);
      setDate(originalValues.date);
      setNotes(originalValues.notes);
      return;
    }

    setDate(getTodayDateString());
    if (prefillPair?.debtor && prefillPair?.creditor) {
      setPayer(prefillPair.debtor._id);
      setReceiver(prefillPair.creditor._id);
      setAmount(prefillPair.amount > 0 ? String(prefillPair.amount) : '');
      setNotes(`Paid ${prefillPair.creditor.name} via KBZPay / Cash`);
    } else {
      const otherUser = users.find((u) => u._id !== currentUser?._id) || users[1];
      setPayer(currentUser?._id || users[0]?._id || '');
      setReceiver(otherUser?._id || '');
      setAmount('');
      setNotes('Payment settled');
    }
  }, [isOpen, settlementToEdit, originalValues, prefillPair, currentUser, users]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);

    if (!payer || !receiver) {
      setError('Please select both payer and recipient');
      return;
    }
    if (payer === receiver) {
      setError('Payer and recipient cannot be the same person');
      return;
    }
    if (!parsedAmount || parsedAmount <= 0) {
      setError('Please enter a valid payment amount greater than 0');
      return;
    }

    setLoading(true);
    setError('');

    const payload = {
      payer,
      receiver,
      amount: parsedAmount,
      date: date || getTodayDateString(),
      notes: notes.trim(),
    };

    try {
      if (isEditMode) {
        const res = await api.put(`/settlements/${settlementToEdit._id}`, payload);
        if (res.data.success) {
          if (onSettlementUpdated) onSettlementUpdated(res.data.settlement);
          else if (onSettled) onSettled(res.data.settlement);
          onClose();
        }
      } else {
        const res = await api.post('/settlements', payload);
        if (res.data.success) {
          if (onSettled) onSettled(res.data.settlement);
          onClose();
        }
      }
    } catch (err) {
      console.error(isEditMode ? 'Failed to update settlement:' : 'Failed to record settlement:', err);
      setError(err.response?.data?.message || 'Failed to save payment');
    } finally {
      setLoading(false);
    }
  };

  const payerObj = users.find((u) => u._id === payer);
  const receiverObj = users.find((u) => u._id === receiver);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-start sm:items-center justify-center p-2.5 pt-3 sm:p-4 overflow-y-auto bg-[var(--bg-base)]/85 backdrop-blur-xs animate-fade-in text-[var(--text-primary)]">
      <div className="bg-[var(--bg-surface)] rounded-lg shadow-2xl border border-[var(--border)] w-full max-w-md overflow-hidden flex flex-col my-1 sm:my-auto max-h-[calc(100dvh-1rem)] sm:max-h-[92vh]">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[var(--border)] flex items-center justify-between bg-[var(--bg-deep)]/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[var(--positive)]/15 text-[var(--positive)] flex items-center justify-center border border-[var(--positive)]/30">
              {isEditMode ? <Pencil className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
            </div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-bright)]">
                {isEditMode ? 'Edit Settlement' : 'Settle Up Balance'}
              </h2>
              {isEditMode && settlementToEdit?.editHistory?.length > 0 && (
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-3.5 sm:space-y-4 overflow-y-auto">
          {isEditMode ? (
            <div className="px-3 py-2 bg-[var(--bg-deep)] border border-[var(--border)] rounded-lg text-[11px] text-[var(--text-muted)] flex items-center justify-between gap-2 flex-wrap">
              <span>Current values are prefilled — change only what you need to fix.</span>
              {settlementToEdit?.createdBy?.name && (
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                  <UserCheck className="w-3.5 h-3.5 text-[var(--positive)]" />
                  Added by {settlementToEdit.createdBy._id === currentUser?._id ? 'You' : settlementToEdit.createdBy.name}
                </span>
              )}
            </div>
          ) : (
            currentUser?.name && (
              <div className="px-3 py-2 bg-[var(--bg-deep)] border border-[var(--border)] rounded-lg text-[11px] text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[var(--positive)]" />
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

          {/* Visual Transfer Pill */}
          {payerObj && receiverObj && (
            <div className="p-3 bg-[var(--bg-deep)] rounded-lg border border-[var(--border)] flex items-center justify-between text-xs font-bold text-[var(--text-primary)]">
              <div className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--on-accent)] text-[10px] font-black"
                  style={{ backgroundColor: payerObj.avatarColor || 'var(--accent-blue)' }}
                >
                  {payerObj.name.charAt(0)}
                </div>
                <span>{payerObj.name}</span>
              </div>
              <div className="flex items-center gap-1 text-[var(--accent)] font-black">
                <span>pays</span>
                <ArrowRight className="w-4 h-4" />
              </div>
              <div className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--on-accent)] text-[10px] font-black"
                  style={{ backgroundColor: receiverObj.avatarColor || 'var(--positive)' }}
                >
                  {receiverObj.name.charAt(0)}
                </div>
                <span>{receiverObj.name}</span>
              </div>
            </div>
          )}

          {/* Payer and Receiver Selectors */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                Payer (Who pays)
              </label>
              <select
                value={payer}
                onChange={(e) => setPayer(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[var(--bg-base)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)] transition font-medium"
                required
              >
                {users.map((u) => (
                  <option key={u._id} value={u._id} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                    {u.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                Recipient (Who receives)
              </label>
              <select
                value={receiver}
                onChange={(e) => setReceiver(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[var(--bg-base)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)] transition font-medium"
                required
              >
                {users.map((u) => (
                  <option key={u._id} value={u._id} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                Settlement Amount
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  min="1"
                  placeholder={isEditMode && originalValues?.amount ? originalValues.amount : '0'}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full pl-3.5 pr-12 py-2 text-base font-black text-[var(--text-bright)] bg-[var(--bg-base)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--positive)]/20 focus:border-[var(--positive)] transition"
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

          {/* Note / Method */}
          <div>
            <label className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
              Payment Note
            </label>
            <input
              type="text"
              placeholder={isEditMode && originalValues?.notes ? originalValues.notes : 'e.g. Paid via Apple Pay / Cash'}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[var(--bg-base)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 focus:border-[var(--accent)] transition"
            />
          </div>

          {/* Buttons */}
          <div className="pt-2 flex items-center justify-end gap-3">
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
              className="px-5 py-2.5 text-sm font-black text-[var(--on-accent)] bg-[var(--positive)] hover:bg-[var(--positive)]/90 active:bg-[#1bb85c] rounded-lg shadow-md shadow-[var(--positive)]/20 transition flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : isEditMode ? (
                'Save Changes'
              ) : (
                'Confirm Settlement'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
