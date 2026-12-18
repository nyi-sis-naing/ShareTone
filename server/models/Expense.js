import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide an expense title'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    items: [
      {
        name: {
          type: String,
          required: true,
          trim: true,
          maxlength: [100, 'Item name cannot exceed 100 characters'],
        },
        amount: {
          type: Number,
          required: true,
          min: [0.01, 'Item amount must be greater than 0'],
        },
      },
    ],
    amount: {
      type: Number,
      required: [true, 'Please provide an amount'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    category: {
      type: String,
      required: [true, 'Please select a category'],
      enum: [
        'Groceries',
        'Utilities',
        'Rent',
        'Dining',
        'Household',
        'Entertainment',
        'Other',
      ],
      default: 'Household',
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Please specify who paid for this expense'],
    },
    splitBetween: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],
    splitType: {
      type: String,
      enum: ['equal', 'custom'],
      default: 'equal',
    },
    customSplits: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        amount: {
          type: Number,
          required: true,
          min: [0, 'Split amount cannot be negative'],
        },
      },
    ],
    date: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    editedAt: {
      type: Date,
      default: null,
    },
    editHistory: [
      {
        editedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          default: null,
        },
        editedAt: {
          type: Date,
          default: Date.now,
        },
        previousState: {
          title: String,
          items: [
            {
              name: String,
              amount: Number,
            },
          ],
          amount: Number,
          category: String,
          paidBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
          },
          splitBetween: [
            {
              type: mongoose.Schema.Types.ObjectId,
              ref: 'User',
            },
          ],
          splitType: {
            type: String,
            enum: ['equal', 'custom'],
          },
          customSplits: [
            {
              user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
              },
              amount: Number,
            },
          ],
          date: Date,
          notes: String,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Expense', expenseSchema);
