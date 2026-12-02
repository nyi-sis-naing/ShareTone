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
 * - Custom total never exceeds totalAmount.
 * - Editing a participant redistributes remaining total equally among unpinned others.
 * - Editing the last participant to a lower value keeps others intact (allowing unfilled remainder).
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
  const clampedVal = numTotal > 0 ? Math.min(numTotal, numericVal) : numericVal;

  if (preserveInputText && rawValue === '') {
    nextAmounts[targetUserId] = '';
  } else if (numTotal > 0 && numericVal > numTotal) {
    nextAmounts[targetUserId] = String(numTotal);
  } else if (preserveInputText) {
    nextAmounts[targetUserId] = rawValue;
  } else {
    nextAmounts[targetUserId] = String(clampedVal);
  }

  let nextPinned = Array.from(new Set([...pinnedIds, targetUserId]));

  if (numTotal <= 0 || participantIds.length <= 1) {
    return { nextAmounts, nextPinned };
  }

  const isLast = targetUserId === participantIds[participantIds.length - 1];
  const otherIds = participantIds.filter((id) => id !== targetUserId);
  const getVal = (id) => Math.max(0, parseFloat(currentAmounts[id]) || 0);

  if (isLast) {
    const othersSum = round2(otherIds.reduce((sum, id) => sum + getVal(id), 0));
    if (othersSum + clampedVal > numTotal + 0.001) {
      const remainingForOthers = Math.max(0, round2(numTotal - clampedVal));
      const distributed = buildEqualShares(otherIds, remainingForOthers);
      Object.assign(nextAmounts, distributed);
      nextPinned = [targetUserId];
    }
    return { nextAmounts, nextPinned };
  }

  const unpinnedOthers = otherIds.filter((id) => !nextPinned.includes(id));
  const pinnedOthers = otherIds.filter((id) => nextPinned.includes(id));
  const pinnedOthersSum = round2(pinnedOthers.reduce((sum, id) => sum + getVal(id), 0));

  if (unpinnedOthers.length > 0 && pinnedOthersSum + clampedVal <= numTotal + 0.001) {
    const remaining = Math.max(0, round2(numTotal - pinnedOthersSum - clampedVal));
    const distributed = buildEqualShares(unpinnedOthers, remaining);
    Object.assign(nextAmounts, distributed);
    return { nextAmounts, nextPinned };
  }

  if (unpinnedOthers.length === 0) {
    const othersSum = round2(otherIds.reduce((sum, id) => sum + getVal(id), 0));
    if (othersSum + clampedVal <= numTotal + 0.001) {
      return { nextAmounts, nextPinned };
    }
  }

  const remainingForOthers = Math.max(0, round2(numTotal - clampedVal));
  const distributed = buildEqualShares(otherIds, remainingForOthers);
  Object.assign(nextAmounts, distributed);
  nextPinned = [targetUserId];

  return { nextAmounts, nextPinned };
}
