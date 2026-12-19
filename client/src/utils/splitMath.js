export const round2 = (num) => Math.round((num + Number.EPSILON) * 100) / 100;

export function buildEqualShares(participantIds, totalAmount) {
  const result = {};
  const count = participantIds.length;
  if (count === 0) return result;

  if (!totalAmount || totalAmount <= 0) {
    participantIds.forEach((id) => {
      result[id] = '0';
    });
    return result;
  }

  const isWholeTotal = Math.abs(totalAmount - Math.round(totalAmount)) < 0.0001;
  if (isWholeTotal && totalAmount >= count) {
    const wholeTotal = Math.round(totalAmount);
    const base = Math.floor(wholeTotal / count);
    const remainder = wholeTotal - base * count;
    participantIds.forEach((id, idx) => {
      result[id] = String(base + (idx < remainder ? 1 : 0));
    });
    return result;
  }

  const totalCents = Math.round(totalAmount * 100);
  const baseCents = Math.floor(totalCents / count);
  const remCents = totalCents - baseCents * count;
  participantIds.forEach((id, idx) => {
    const val = (baseCents + (idx < remCents ? 1 : 0)) / 100;
    result[id] = String(round2(val));
  });
  return result;
}

/**
 * Applies a single participant's custom amount edit while enforcing:
 * - Pinned (manually edited) participants stay fixed while editing other users.
 * - Unpinned (auto) participants — including the last person until manually edited —
 *   equally split whatever remains of totalAmount.
 * - Manually editing the last person splits equally among any other auto users;
 *   if all other users are already pinned, they stay intact and any shortfall
 *   becomes remaining unfilled capacity.
 * - On overflow (exceeding totalAmount - sum of other pinned users), the edited
 *   value is clamped so pinned users are never silently overwritten.
 */
export function applyCustomAmountEdit({
  participantIds,
  currentAmounts,
  pinnedIds,
  targetUserId,
  rawValue,
  totalAmount,
  preserveInputText = false,
}) {
  const nextAmounts = { ...currentAmounts };
  const numTotal = totalAmount > 0 ? totalAmount : 0;
  const rawNum = parseFloat(rawValue);
  const numericVal = Number.isFinite(rawNum) && rawNum >= 0 ? round2(rawNum) : 0;

  const nextPinned = Array.from(new Set([...pinnedIds, targetUserId]));

  if (numTotal <= 0 || participantIds.length <= 1) {
    const clampedVal = numTotal > 0 ? Math.min(numTotal, numericVal) : numericVal;
    const wasClamped = numTotal > 0 && numericVal > numTotal + 0.001;
    if (preserveInputText && rawValue === '') {
      nextAmounts[targetUserId] = '';
    } else if (wasClamped) {
      nextAmounts[targetUserId] = String(numTotal);
    } else if (preserveInputText) {
      nextAmounts[targetUserId] = rawValue;
    } else {
      nextAmounts[targetUserId] = String(clampedVal);
    }
    return { nextAmounts, nextPinned, clamped: wasClamped, maxAllowed: numTotal };
  }

  const otherIds = participantIds.filter((id) => id !== targetUserId);
  const getVal = (id) => Math.max(0, parseFloat(currentAmounts[id]) || 0);
  const pinnedOthers = otherIds.filter((id) => pinnedIds.includes(id));
  const unpinnedOthers = otherIds.filter((id) => !pinnedIds.includes(id));
  const pinnedOthersSum = round2(pinnedOthers.reduce((sum, id) => sum + getVal(id), 0));

  const maxAllowed = Math.max(0, round2(numTotal - pinnedOthersSum));
  const wasClamped = numericVal > maxAllowed + 0.001;
  const clampedVal = wasClamped ? maxAllowed : numericVal;

  if (preserveInputText && rawValue === '') {
    nextAmounts[targetUserId] = '';
  } else if (wasClamped) {
    nextAmounts[targetUserId] = String(maxAllowed);
  } else if (preserveInputText) {
    nextAmounts[targetUserId] = rawValue;
  } else {
    nextAmounts[targetUserId] = String(clampedVal);
  }

  if (unpinnedOthers.length > 0) {
    const remaining = Math.max(0, round2(numTotal - pinnedOthersSum - clampedVal));
    const distributed = buildEqualShares(unpinnedOthers, remaining);
    Object.assign(nextAmounts, distributed);
  }

  return { nextAmounts, nextPinned, clamped: wasClamped, maxAllowed };
}

/**
 * Unpins a single participant and redistributes the remaining total equally
 * across all unpinned participants.
 */
export function unpinCustomParticipant({
  participantIds,
  currentAmounts,
  pinnedIds,
  targetUserId,
  totalAmount,
}) {
  const nextPinned = pinnedIds.filter((id) => id !== targetUserId);
  const nextAmounts = { ...currentAmounts };
  const numTotal = totalAmount > 0 ? totalAmount : 0;

  if (numTotal <= 0 || participantIds.length === 0) {
    return { nextAmounts, nextPinned };
  }

  if (nextPinned.length === 0) {
    return { nextAmounts: buildEqualShares(participantIds, numTotal), nextPinned };
  }

  const getVal = (id) => Math.max(0, parseFloat(currentAmounts[id]) || 0);
  const pinnedSum = round2(
    participantIds
      .filter((id) => nextPinned.includes(id))
      .reduce((sum, id) => sum + getVal(id), 0)
  );
  const unpinnedIds = participantIds.filter((id) => !nextPinned.includes(id));
  if (unpinnedIds.length > 0) {
    const remaining = Math.max(0, round2(numTotal - pinnedSum));
    Object.assign(nextAmounts, buildEqualShares(unpinnedIds, remaining));
  }

  return { nextAmounts, nextPinned };
}
