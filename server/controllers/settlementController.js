import mongoose from 'mongoose';
import Settlement from '../models/Settlement.js';
import User from '../models/User.js';

const USER_SELECT = 'name email avatarColor';

const populateSettlementQuery = (query) =>
  query
    .populate('payer', USER_SELECT)
    .populate('receiver', USER_SELECT)
    .populate('createdBy', USER_SELECT)
    .populate('updatedBy', USER_SELECT)
    .populate('editHistory.editedBy', USER_SELECT)
    .populate('editHistory.previousState.payer', USER_SELECT)
    .populate('editHistory.previousState.receiver', USER_SELECT);

const round2 = (num) => Math.round((num + Number.EPSILON) * 100) / 100;

const toDateKey = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseInputDate = (value, fallbackDate = new Date()) => {
  if (!value) return fallbackDate;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallbackDate : parsed;
};

const validateSettlementPayload = async (body, existing = null) => {
  const { payer, receiver, amount, date, notes } = body;

  const payerId = payer || existing?.payer;
  const receiverId = receiver || existing?.receiver;
  const parsedAmount = amount !== undefined ? parseFloat(amount) : existing?.amount;

  if (!payerId || !receiverId || !parsedAmount || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    return {
      errorStatus: 400,
      errorMessage: 'Please provide valid payer, receiver, and amount > 0',
    };
  }

  if (
    !mongoose.Types.ObjectId.isValid(payerId) ||
    !mongoose.Types.ObjectId.isValid(receiverId)
  ) {
    return {
      errorStatus: 400,
      errorMessage: 'Invalid payer or receiver user ID',
    };
  }

  if (payerId.toString() === receiverId.toString()) {
    return {
      errorStatus: 400,
      errorMessage: 'Payer and receiver cannot be the same user',
    };
  }

  const [payerUser, receiverUser] = await Promise.all([
    User.findById(payerId),
    User.findById(receiverId),
  ]);

  if (!payerUser || !receiverUser) {
    return {
      errorStatus: 404,
      errorMessage: 'One or both users involved in the settlement were not found',
    };
  }

  const normalizedNotes =
    notes !== undefined
      ? String(notes).trim()
      : existing?.notes ?? `Payment settled between ${payerUser.name} and ${receiverUser.name}`;

  return {
    data: {
      payer: payerId.toString(),
      receiver: receiverId.toString(),
      amount: round2(parsedAmount),
      date: date !== undefined ? parseInputDate(date, existing?.date || new Date()) : existing?.date || new Date(),
      notes: normalizedNotes || `Payment settled between ${payerUser.name} and ${receiverUser.name}`,
    },
  };
};

// @desc    Record a new settlement (debt repayment)
// @route   POST /api/settlements
export const createSettlement = async (req, res) => {
  try {
    const { data, errorStatus, errorMessage } = await validateSettlementPayload(req.body);
    if (errorMessage) {
      return res.status(errorStatus || 400).json({
        success: false,
        message: errorMessage,
      });
    }

    const settlement = await Settlement.create({
      ...data,
      createdBy: req.user._id,
    });

    const populated = await populateSettlementQuery(Settlement.findById(settlement._id));

    res.status(201).json({
      success: true,
      settlement: populated,
    });
  } catch (error) {
    console.error('Create settlement error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error recording settlement',
    });
  }
};

// @desc    Update an existing settlement and record previous state in editHistory
// @route   PUT /api/settlements/:id
export const updateSettlement = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid settlement ID',
      });
    }

    const settlement = await Settlement.findById(req.params.id);
    if (!settlement) {
      return res.status(404).json({
        success: false,
        message: 'Settlement not found',
      });
    }

    const { data, errorStatus, errorMessage } = await validateSettlementPayload(
      req.body,
      settlement
    );
    if (errorMessage) {
      return res.status(errorStatus || 400).json({
        success: false,
        message: errorMessage,
      });
    }

    const hasChanges =
      data.payer !== settlement.payer.toString() ||
      data.receiver !== settlement.receiver.toString() ||
      Math.abs(data.amount - settlement.amount) > 0.001 ||
      toDateKey(data.date) !== toDateKey(settlement.date) ||
      data.notes !== (settlement.notes || '');

    if (hasChanges) {
      const now = new Date();
      settlement.editHistory.push({
        editedBy: req.user._id,
        editedAt: now,
        previousState: {
          payer: settlement.payer,
          receiver: settlement.receiver,
          amount: settlement.amount,
          date: settlement.date,
          notes: settlement.notes || '',
        },
      });

      settlement.payer = data.payer;
      settlement.receiver = data.receiver;
      settlement.amount = data.amount;
      settlement.date = data.date;
      settlement.notes = data.notes;
      settlement.updatedBy = req.user._id;
      settlement.editedAt = now;

      await settlement.save();
    }

    const populated = await populateSettlementQuery(Settlement.findById(settlement._id));

    res.json({
      success: true,
      edited: hasChanges,
      settlement: populated,
    });
  } catch (error) {
    console.error('Update settlement error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error updating settlement',
    });
  }
};

// @desc    Delete a settlement
// @route   DELETE /api/settlements/:id
export const deleteSettlement = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid settlement ID',
      });
    }

    const settlement = await Settlement.findById(req.params.id);
    if (!settlement) {
      return res.status(404).json({
        success: false,
        message: 'Settlement not found',
      });
    }

    await settlement.deleteOne();

    res.json({
      success: true,
      message: 'Settlement removed successfully',
      id: req.params.id,
    });
  } catch (error) {
    console.error('Delete settlement error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete settlement',
    });
  }
};

// @desc    Get all settlement history
// @route   GET /api/settlements
export const getSettlements = async (req, res) => {
  try {
    const settlements = await populateSettlementQuery(Settlement.find({})).sort({
      date: -1,
      createdAt: -1,
    });

    res.json({
      success: true,
      count: settlements.length,
      settlements,
    });
  } catch (error) {
    console.error('Get settlements error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch settlements',
    });
  }
};
