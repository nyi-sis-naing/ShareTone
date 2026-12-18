import mongoose from 'mongoose';
import Expense from '../models/Expense.js';
import Settlement from '../models/Settlement.js';
import User from '../models/User.js';

const USER_SELECT = 'name email avatarColor';

const populateExpenseQuery = (query) =>
  query
    .populate('paidBy', USER_SELECT)
    .populate('splitBetween', USER_SELECT)
    .populate('customSplits.user', USER_SELECT)
    .populate('createdBy', USER_SELECT)
    .populate('updatedBy', USER_SELECT)
    .populate('editHistory.editedBy', USER_SELECT)
    .populate('editHistory.previousState.paidBy', USER_SELECT)
    .populate('editHistory.previousState.splitBetween', USER_SELECT)
    .populate('editHistory.previousState.customSplits.user', USER_SELECT);

const toDateKey = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const round2 = (num) => Math.round((num + Number.EPSILON) * 100) / 100;

const parseInputDate = (value, fallbackDate = new Date()) => {
  if (!value) return fallbackDate;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallbackDate : parsed;
};

const areIdArraysEqual = (a = [], b = []) => {
  const normA = [...new Set(a.map((id) => id.toString()))].sort();
  const normB = [...new Set(b.map((id) => id.toString()))].sort();
  if (normA.length !== normB.length) return false;
  return normA.every((id, idx) => id === normB[idx]);
};

const areCustomSplitsEqual = (a = [], b = []) => {
  const normA = a
    .map((s) => `${s.user?.toString() || ''}:${round2(Number(s.amount) || 0)}`)
    .sort();
  const normB = b
    .map((s) => `${s.user?.toString() || ''}:${round2(Number(s.amount) || 0)}`)
    .sort();
  if (normA.length !== normB.length) return false;
  return normA.every((entry, idx) => entry === normB[idx]);
};

const areItemsEqual = (a = [], b = []) => {
  if (a.length !== b.length) return false;
  return a.every((item, idx) => {
    const other = b[idx];
    return (
      String(item?.name || '').trim() === String(other?.name || '').trim() &&
      Math.abs((Number(item?.amount) || 0) - (Number(other?.amount) || 0)) <= 0.001
    );
  });
};

const buildTitleFromItems = (items = []) => {
  const joined = items.map((item) => item.name).join(', ');
  if (joined.length <= 200) return joined;
  return `${joined.slice(0, 197).trimEnd()}...`;
};

const validateAndNormalizeExpensePayload = async (body, fallbackPayerId, existing = null) => {
  const {
    title,
    amount,
    items,
    category,
    paidBy,
    splitBetween,
    splitType,
    customSplits,
    date,
    notes,
  } = body;

  const rawItems =
    items !== undefined
      ? items
      : existing?.items?.map((item) => ({ name: item.name, amount: item.amount })) || [];

  if (!Array.isArray(rawItems)) {
    return {
      errorStatus: 400,
      errorMessage: 'Items must be a list of name and amount pairs',
    };
  }

  let normalizedItems = [];
  let normalizedTitle = title !== undefined ? String(title).trim() : existing?.title || '';
  let parsedAmount = amount !== undefined ? parseFloat(amount) : existing?.amount;

  if (rawItems.length > 0) {
    for (const entry of rawItems) {
      const itemName = String(entry?.name || '').trim();
      const itemAmount = parseFloat(entry?.amount);

      if (!itemName) {
        return {
          errorStatus: 400,
          errorMessage: 'Each item must have a description',
        };
      }
      if (!Number.isFinite(itemAmount) || itemAmount <= 0) {
        return {
          errorStatus: 400,
          errorMessage: `Item "${itemName}" must have an amount greater than 0`,
        };
      }

      normalizedItems.push({
        name: itemName,
        amount: round2(itemAmount),
      });
    }

    if (normalizedItems.length === 1) {
      normalizedTitle = normalizedItems[0].name;
      parsedAmount = normalizedItems[0].amount;
      normalizedItems = [];
    } else {
      normalizedTitle = buildTitleFromItems(normalizedItems);
      parsedAmount = round2(normalizedItems.reduce((sum, item) => sum + item.amount, 0));
    }
  } else if (!normalizedTitle || !parsedAmount || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    return {
      errorStatus: 400,
      errorMessage: 'Please provide a valid title and amount greater than 0',
    };
  }

  const normalizedSplitType = splitType !== undefined ? splitType : existing?.splitType || 'equal';
  if (!['equal', 'custom'].includes(normalizedSplitType)) {
    return {
      errorStatus: 400,
      errorMessage: 'Invalid split type. Must be "equal" or "custom"',
    };
  }

  const payerId = paidBy || existing?.paidBy || fallbackPayerId;
  if (!mongoose.Types.ObjectId.isValid(payerId)) {
    return {
      errorStatus: 400,
      errorMessage: 'Invalid payer user ID',
    };
  }

  const payerUser = await User.findById(payerId);
  if (!payerUser) {
    return {
      errorStatus: 404,
      errorMessage: 'Payer user not found',
    };
  }

  let participants =
    splitBetween !== undefined
      ? splitBetween
      : existing?.splitBetween?.map((id) => id.toString());
  let normalizedCustomSplits = [];

  if (normalizedSplitType === 'custom') {
    const rawCustomSplits =
      customSplits !== undefined
        ? customSplits
        : existing?.customSplits?.map((s) => ({ user: s.user, amount: s.amount }));

    if (!Array.isArray(rawCustomSplits) || rawCustomSplits.length === 0) {
      return {
        errorStatus: 400,
        errorMessage: 'Please provide custom split amounts for selected participants',
      };
    }

    const seenUsers = new Set();
    let customTotal = 0;

    for (const entry of rawCustomSplits) {
      const userId = entry?.user?._id?.toString() || entry?.user?.toString();
      const shareAmount = Number(entry?.amount);

      if (!userId || !mongoose.Types.ObjectId.isValid(userId) || seenUsers.has(userId)) {
        return {
          errorStatus: 400,
          errorMessage: 'Each participant can appear only once in custom splits',
        };
      }
      if (!Number.isFinite(shareAmount) || shareAmount < 0) {
        return {
          errorStatus: 400,
          errorMessage: 'Custom split amounts must be 0 or greater',
        };
      }

      seenUsers.add(userId);
      customTotal += shareAmount;
      normalizedCustomSplits.push({
        user: userId,
        amount: round2(shareAmount),
      });
    }

    if (Math.abs(customTotal - parsedAmount) > 0.05) {
      return {
        errorStatus: 400,
        errorMessage: `Custom split total (${customTotal.toLocaleString('en-US')}) must equal expense amount (${parsedAmount.toLocaleString('en-US')})`,
      };
    }

    participants = normalizedCustomSplits.map((s) => s.user);
  } else if (!participants || !Array.isArray(participants) || participants.length === 0) {
    const allUsers = await User.find().select('_id');
    participants = allUsers.map((u) => u._id.toString());
  } else {
    const uniqueIds = [];
    const seen = new Set();
    for (const rawId of participants) {
      const id = rawId?._id?.toString() || rawId?.toString();
      if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        return {
          errorStatus: 400,
          errorMessage: 'Invalid participant user ID in splitBetween',
        };
      }
      if (!seen.has(id)) {
        seen.add(id);
        uniqueIds.push(id);
      }
    }
    participants = uniqueIds;
  }

  return {
    data: {
      title: normalizedTitle,
      items: normalizedItems,
      amount: round2(parsedAmount),
      category: category !== undefined ? category : existing?.category || 'Household',
      paidBy: payerId.toString(),
      splitBetween: participants.map((id) => id.toString()),
      splitType: normalizedSplitType,
      customSplits: normalizedSplitType === 'custom' ? normalizedCustomSplits : [],
      date: date !== undefined ? parseInputDate(date, existing?.date || new Date()) : existing?.date || new Date(),
      notes: notes !== undefined ? String(notes).trim() : existing?.notes || '',
    },
  };
};

// @desc    Create a new expense
// @route   POST /api/expenses
export const createExpense = async (req, res) => {
  try {
    const { data, errorStatus, errorMessage } = await validateAndNormalizeExpensePayload(
      req.body,
      req.user._id
    );

    if (errorMessage) {
      return res.status(errorStatus || 400).json({
        success: false,
        message: errorMessage,
      });
    }

    const expense = await Expense.create({
      ...data,
      createdBy: req.user._id,
    });

    const populatedExpense = await populateExpenseQuery(Expense.findById(expense._id));

    res.status(201).json({
      success: true,
      expense: populatedExpense,
    });
  } catch (error) {
    console.error('Create expense error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error creating expense',
    });
  }
};

// @desc    Update an existing expense and record previous state in editHistory
// @route   PUT /api/expenses/:id
export const updateExpense = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid expense ID',
      });
    }

    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({
        success: false,
        message: 'Expense not found',
      });
    }

    const { data, errorStatus, errorMessage } = await validateAndNormalizeExpensePayload(
      req.body,
      expense.paidBy,
      expense
    );

    if (errorMessage) {
      return res.status(errorStatus || 400).json({
        success: false,
        message: errorMessage,
      });
    }

    const existingCustomSplits = (expense.customSplits || []).map((s) => ({
      user: s.user,
      amount: s.amount,
    }));
    const existingItems = (expense.items || []).map((item) => ({
      name: item.name,
      amount: item.amount,
    }));

    const hasChanges =
      data.title !== expense.title ||
      !areItemsEqual(data.items, existingItems) ||
      Math.abs(data.amount - expense.amount) > 0.001 ||
      data.category !== expense.category ||
      data.paidBy !== expense.paidBy.toString() ||
      data.splitType !== (expense.splitType || 'equal') ||
      !areIdArraysEqual(data.splitBetween, expense.splitBetween) ||
      !areCustomSplitsEqual(data.customSplits, existingCustomSplits) ||
      toDateKey(data.date) !== toDateKey(expense.date) ||
      data.notes !== (expense.notes || '');

    if (hasChanges) {
      const now = new Date();
      expense.editHistory.push({
        editedBy: req.user._id,
        editedAt: now,
        previousState: {
          title: expense.title,
          items: existingItems,
          amount: expense.amount,
          category: expense.category,
          paidBy: expense.paidBy,
          splitBetween: expense.splitBetween,
          splitType: expense.splitType || 'equal',
          customSplits: existingCustomSplits,
          date: expense.date,
          notes: expense.notes || '',
        },
      });

      expense.title = data.title;
      expense.items = data.items;
      expense.amount = data.amount;
      expense.category = data.category;
      expense.paidBy = data.paidBy;
      expense.splitBetween = data.splitBetween;
      expense.splitType = data.splitType;
      expense.customSplits = data.customSplits;
      expense.date = data.date;
      expense.notes = data.notes;
      expense.updatedBy = req.user._id;
      expense.editedAt = now;

      await expense.save();
    }

    const populatedExpense = await populateExpenseQuery(Expense.findById(expense._id));

    res.json({
      success: true,
      edited: hasChanges,
      expense: populatedExpense,
    });
  } catch (error) {
    console.error('Update expense error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error updating expense',
    });
  }
};

// @desc    Get all expenses
// @route   GET /api/expenses
export const getExpenses = async (req, res) => {
  try {
    const expenses = await populateExpenseQuery(Expense.find({})).sort({
      date: -1,
      createdAt: -1,
    });

    res.json({
      success: true,
      count: expenses.length,
      expenses,
    });
  } catch (error) {
    console.error('Get expenses error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch expenses',
    });
  }
};

// @desc    Delete an expense
// @route   DELETE /api/expenses/:id
export const deleteExpense = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid expense ID',
      });
    }

    const expense = await Expense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: 'Expense not found',
      });
    }

    await expense.deleteOne();

    res.json({
      success: true,
      message: 'Expense removed successfully',
      id: req.params.id,
    });
  } catch (error) {
    console.error('Delete expense error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete expense',
    });
  }
};

// @desc    Clear expense and settlement history (all or by month)
// @route   DELETE /api/expenses/clear?month=YYYY-MM
export const clearHistory = async (req, res) => {
  try {
    const { month } = req.query; // e.g. '2026-10' or 'all'
    let dateFilter = {};

    if (month && month !== 'all') {
      const [year, m] = month.split('-').map(Number);
      if (!isNaN(year) && !isNaN(m)) {
        const start = new Date(year, m - 1, 1);
        const end = new Date(year, m, 1);
        dateFilter = { date: { $gte: start, $lt: end } };
      }
    }

    const [expResult, setResult] = await Promise.all([
      Expense.deleteMany(dateFilter),
      Settlement.deleteMany(dateFilter),
    ]);

    res.json({
      success: true,
      message: month && month !== 'all' ? `Cleared history for ${month}` : 'All history cleared successfully',
      deletedExpenses: expResult.deletedCount,
      deletedSettlements: setResult.deletedCount,
    });
  } catch (error) {
    console.error('Clear history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to clear history',
    });
  }
};
