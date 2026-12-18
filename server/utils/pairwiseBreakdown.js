const round2 = (num) => Math.round((num + Number.EPSILON) * 100) / 100;

const toIdString = (val) => {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (val._id) return val._id.toString();
  return val.toString();
};

const getChronologicalTime = (doc) => {
  const primary = new Date(doc.date || doc.createdAt || 0).getTime();
  const secondary = new Date(doc.createdAt || doc.date || 0).getTime();
  return { primary, secondary };
};

const compareAsc = (a, b) => {
  const ta = getChronologicalTime(a);
  const tb = getChronologicalTime(b);
  if (ta.primary !== tb.primary) return ta.primary - tb.primary;
  return ta.secondary - tb.secondary;
};

const compareDesc = (a, b) => compareAsc(b, a);

const serializeUser = (userDoc, userMap) => {
  const id = toIdString(userDoc);
  if (userDoc && typeof userDoc === 'object' && userDoc.name) {
    return {
      _id: id,
      name: userDoc.name,
      email: userDoc.email,
      avatarColor: userDoc.avatarColor,
    };
  }
  return userMap[id] || { _id: id, name: 'Unknown', email: '', avatarColor: '#7f8c8d' };
};

const getExpenseParticipantIds = (exp) => {
  if (exp.splitType === 'custom' && Array.isArray(exp.customSplits) && exp.customSplits.length > 0) {
    return exp.customSplits.map((s) => toIdString(s.user));
  }
  return (exp.splitBetween || []).map(toIdString);
};

const getParticipantShare = (exp, targetUserId) => {
  if (exp.splitType === 'custom' && Array.isArray(exp.customSplits) && exp.customSplits.length > 0) {
    const entry = exp.customSplits.find((s) => toIdString(s.user) === targetUserId);
    return entry ? Number(entry.amount) || 0 : 0;
  }
  const splitIds = (exp.splitBetween || []).map(toIdString);
  return splitIds.length > 0 ? exp.amount / splitIds.length : 0;
};

const serializeItems = (items = []) =>
  Array.isArray(items)
    ? items.map((item) => ({
        _id: item._id ? toIdString(item._id) : undefined,
        name: item.name || '',
        amount: round2(Number(item.amount) || 0),
      }))
    : [];

/**
 * Compute FIFO unsettled expense records and settlement/offset history
 * for a pair of users (idA, idB).
 */
export function computePairwiseBreakdown({
  idA,
  idB,
  debtorId,
  creditorId,
  netAmount,
  expenses,
  settlements,
  userMap,
}) {
  const pairSettlements = settlements
    .filter((s) => {
      const pId = toIdString(s.payer);
      const rId = toIdString(s.receiver);
      return (pId === idA && rId === idB) || (pId === idB && rId === idA);
    })
    .sort(compareDesc)
    .map((s) => ({
      _id: toIdString(s._id),
      amount: round2(s.amount || 0),
      date: s.date,
      createdAt: s.createdAt,
      notes: s.notes || '',
      payer: serializeUser(s.payer, userMap),
      receiver: serializeUser(s.receiver, userMap),
      createdBy: s.createdBy ? serializeUser(s.createdBy, userMap) : null,
      updatedBy: s.updatedBy ? serializeUser(s.updatedBy, userMap) : null,
      editedAt: s.editedAt || null,
      isEdited: Array.isArray(s.editHistory) && s.editHistory.length > 0,
    }));

  // Expenses involving both users directly (one paid, the other is in splitBetween)
  const sharedExpenses = expenses.filter((exp) => {
    const payerId = toIdString(exp.paidBy);
    const splitIds = getExpenseParticipantIds(exp);
    if (splitIds.length === 0) return false;
    return (
      (payerId === idA && splitIds.includes(idB)) ||
      (payerId === idB && splitIds.includes(idA))
    );
  });

  if (!debtorId || !creditorId || netAmount <= 0.01) {
    const settledExpenses = [...sharedExpenses].sort(compareDesc).map((exp) => {
      const splitIds = getExpenseParticipantIds(exp);
      const payerId = toIdString(exp.paidBy);
      const otherId = payerId === idA ? idB : idA;
      const share = getParticipantShare(exp, otherId);
      return {
        _id: toIdString(exp._id),
        title: exp.title,
        items: serializeItems(exp.items),
        category: exp.category,
        date: exp.date,
        createdAt: exp.createdAt,
        notes: exp.notes || '',
        totalExpenseAmount: round2(exp.amount),
        splitType: exp.splitType || 'equal',
        splitCount: splitIds.length,
        paidBy: serializeUser(exp.paidBy, userMap),
        createdBy: exp.createdBy ? serializeUser(exp.createdBy, userMap) : null,
        updatedBy: exp.updatedBy ? serializeUser(exp.updatedBy, userMap) : null,
        editedAt: exp.editedAt || null,
        isEdited: Array.isArray(exp.editHistory) && exp.editHistory.length > 0,
        originalShare: round2(share),
        paidAmount: round2(share),
        remainingAmount: 0,
        isPartial: false,
        isSettled: true,
      };
    });

    return {
      unsettledRecords: [],
      settledRecords: settledExpenses,
      counterExpenses: [],
      pairSettlements,
      breakdownSummary: {
        grossOwed: 0,
        totalCovered: 0,
        unsettledCount: 0,
        partialCount: 0,
        unallocatedBalance: 0,
      },
    };
  }

  // Expenses paid by creditor that created debt for debtor (oldest first for FIFO)
  const creditorPaidExpenses = sharedExpenses
    .filter((exp) => toIdString(exp.paidBy) === creditorId)
    .sort(compareAsc);

  // Expenses paid by debtor that offset debt owed to creditor (newest first for display)
  const counterExpenses = sharedExpenses
    .filter((exp) => toIdString(exp.paidBy) === debtorId)
    .sort(compareDesc)
    .map((exp) => {
      const splitCount = getExpenseParticipantIds(exp).length || 1;
      const offsetShare = getParticipantShare(exp, creditorId);
      return {
        _id: toIdString(exp._id),
        title: exp.title,
        items: serializeItems(exp.items),
        category: exp.category,
        date: exp.date,
        createdAt: exp.createdAt,
        notes: exp.notes || '',
        totalExpenseAmount: round2(exp.amount),
        splitType: exp.splitType || 'equal',
        splitCount,
        paidBy: serializeUser(exp.paidBy, userMap),
        createdBy: exp.createdBy ? serializeUser(exp.createdBy, userMap) : null,
        updatedBy: exp.updatedBy ? serializeUser(exp.updatedBy, userMap) : null,
        editedAt: exp.editedAt || null,
        isEdited: Array.isArray(exp.editHistory) && exp.editHistory.length > 0,
        offsetShare: round2(offsetShare),
      };
    });

  const grossOwed = creditorPaidExpenses.reduce((sum, exp) => {
    return sum + getParticipantShare(exp, debtorId);
  }, 0);

  // Total debt already cleared via settlements and counter-expenses
  const totalCovered = Math.max(0, grossOwed - netAmount);
  let remainingCover = totalCovered;

  const allocated = creditorPaidExpenses.map((exp) => {
    const splitCount = getExpenseParticipantIds(exp).length || 1;
    const share = getParticipantShare(exp, debtorId);
    const paidPortion = Math.min(share, remainingCover);
    remainingCover = Math.max(0, remainingCover - paidPortion);
    const remainingShare = Math.max(0, share - paidPortion);

    const remainingRounded = round2(remainingShare);
    const paidRounded = round2(paidPortion);
    const originalRounded = round2(share);

    return {
      _id: toIdString(exp._id),
      title: exp.title,
      items: serializeItems(exp.items),
      category: exp.category,
      date: exp.date,
      createdAt: exp.createdAt,
      notes: exp.notes || '',
      totalExpenseAmount: round2(exp.amount),
      splitType: exp.splitType || 'equal',
      splitCount,
      paidBy: serializeUser(exp.paidBy, userMap),
      createdBy: exp.createdBy ? serializeUser(exp.createdBy, userMap) : null,
      updatedBy: exp.updatedBy ? serializeUser(exp.updatedBy, userMap) : null,
      editedAt: exp.editedAt || null,
      isEdited: Array.isArray(exp.editHistory) && exp.editHistory.length > 0,
      originalShare: originalRounded,
      paidAmount: paidRounded,
      remainingAmount: remainingRounded,
      isPartial: paidRounded > 0.01 && remainingRounded > 0.01,
      isSettled: remainingRounded <= 0.01,
    };
  });

  // Display newest first so the latest unpaid records appear at the top
  const unsettledRecords = allocated.filter((r) => !r.isSettled).reverse();
  const settledRecords = allocated.filter((r) => r.isSettled).reverse();
  const unallocatedBalance = round2(Math.max(0, netAmount - grossOwed));

  return {
    unsettledRecords,
    settledRecords,
    counterExpenses,
    pairSettlements,
    breakdownSummary: {
      grossOwed: round2(grossOwed),
      totalCovered: round2(totalCovered),
      unsettledCount: unsettledRecords.length,
      partialCount: unsettledRecords.filter((r) => r.isPartial).length,
      unallocatedBalance,
    },
  };
}
