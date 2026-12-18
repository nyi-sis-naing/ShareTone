import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import PairwiseCard from '../components/PairwiseCard';
import PairwiseBreakdownModal from '../components/PairwiseBreakdownModal';
import AddExpenseModal from '../components/AddExpenseModal';
import SettleUpModal from '../components/SettleUpModal';
import ActivityDetailModal from '../components/ActivityDetailModal';
import RecentTransactions from '../components/RecentTransactions';
import {
  Plus,
  CheckCircle2,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  RefreshCw,
  ArrowLeftRight,
} from 'lucide-react';
import { formatNumber, formatSignedNumber } from '../utils/format';

export default function Dashboard() {
  const { user } = useAuth();

  const [balances, setBalances] = useState(null);
  const [householdUsers, setHouseholdUsers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Modals
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState(null);
  const [isSettleUpOpen, setIsSettleUpOpen] = useState(false);
  const [settlementToEdit, setSettlementToEdit] = useState(null);
  const [settlePrefillPair, setSettlePrefillPair] = useState(null);
  const [selectedPairId, setSelectedPairId] = useState(null);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fetchDashboardData = useCallback(async () => {
    try {
      const [balRes, usrRes, expRes, setRes] = await Promise.all([
        api.get('/balances'),
        api.get('/users'),
        api.get('/expenses'),
        api.get('/settlements'),
      ]);

      if (balRes.data?.success) setBalances(balRes.data);
      if (usrRes.data?.success) setHouseholdUsers(usrRes.data.users || []);
      if (expRes.data?.success) setExpenses(expRes.data.expenses || []);
      if (setRes.data?.success) setSettlements(setRes.data.settlements || []);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const handleGeneralSettle = () => {
    setSettlementToEdit(null);
    setSettlePrefillPair(null);
    setIsSettleUpOpen(true);
  };

  const handlePairSettle = (pair) => {
    setSettlementToEdit(null);
    setSettlePrefillPair(pair);
    setIsSettleUpOpen(true);
  };

  const handleOpenAddExpense = () => {
    setExpenseToEdit(null);
    setIsAddExpenseOpen(true);
  };

  const handleStartEditExpense = (expense) => {
    setSelectedActivity(null);
    setExpenseToEdit(expense);
    setIsAddExpenseOpen(true);
  };

  const handleStartEditSettlement = (settlement) => {
    setSelectedActivity(null);
    setSettlePrefillPair(null);
    setSettlementToEdit(settlement);
    setIsSettleUpOpen(true);
  };

  const handleEditActivity = (item) => {
    if (item.activityType === 'settlement') {
      handleStartEditSettlement(item);
    } else {
      handleStartEditExpense(item);
    }
  };

  const handleSelectExpenseFromPair = (expenseId) => {
    const exp = expenses.find((e) => e._id === expenseId);
    if (exp) {
      setSelectedActivity({ ...exp, activityType: 'expense' });
    }
  };

  const handleSelectSettlementFromPair = (settlementId) => {
    const settlement = settlements.find((s) => s._id === settlementId);
    if (settlement) {
      setSelectedActivity({ ...settlement, activityType: 'settlement' });
    }
  };

  const handleEditExpenseFromPair = (expenseId) => {
    const exp = expenses.find((e) => e._id === expenseId);
    if (exp) {
      handleStartEditExpense(exp);
    }
  };

  const handleEditSettlementFromPair = (settlementId) => {
    const settlement = settlements.find((s) => s._id === settlementId);
    if (settlement) {
      handleStartEditSettlement(settlement);
    }
  };

  const handleDeleteExpense = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) {
      return;
    }

    setDeletingId(id);
    try {
      const res = await api.delete(`/expenses/${id}`);
      if (res.data?.success) {
        if (selectedActivity && selectedActivity._id === id) {
          setSelectedActivity(null);
        }
        fetchDashboardData();
      }
    } catch (err) {
      console.error('Failed to delete expense:', err);
      alert(err.response?.data?.message || 'Failed to delete expense');
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteSettlement = async (id, label) => {
    if (!window.confirm(`Are you sure you want to delete settlement "${label}"?`)) {
      return;
    }

    setDeletingId(id);
    try {
      const res = await api.delete(`/settlements/${id}`);
      if (res.data?.success) {
        if (selectedActivity && selectedActivity._id === id) {
          setSelectedActivity(null);
        }
        fetchDashboardData();
      }
    } catch (err) {
      console.error('Failed to delete settlement:', err);
      alert(err.response?.data?.message || 'Failed to delete settlement');
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteActivity = (item) => {
    if (item.activityType === 'settlement') {
      const label = `${item.payer?.name || 'Someone'} paid ${item.receiver?.name || 'Someone'}`;
      handleDeleteSettlement(item._id, label);
    } else {
      handleDeleteExpense(item._id, item.title);
    }
  };

  const mySummary = balances?.mySummary || {
    totalOwed: 0,
    totalOwe: 0,
    netBalance: 0,
  };

  const pairs = balances?.pairs || [];
  const selectedPair = pairs.find((p) => p.pairId === selectedPairId) || null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in text-[var(--text-primary)]">
      {/* Hero / Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-bright)] tracking-tight">
              Household Balances
            </h1>
            <button
              onClick={handleRefresh}
              className={`p-1.5 text-[var(--text-muted)] hover:text-[var(--accent)] rounded-lg hover:bg-[var(--bg-surface)] transition ${
                refreshing ? 'animate-spin text-[var(--accent)]' : ''
              }`}
              title="Refresh balances"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Real-time pairwise debt tracking for your 3-roommate home
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
          <button
            onClick={handleGeneralSettle}
            className="flex-1 sm:flex-none justify-center px-4 py-2.5 bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] active:bg-[var(--bg-elevated)] text-[var(--text-primary)] text-sm font-bold rounded-lg border border-[var(--border)] hover:border-[var(--border-hover)] transition flex items-center gap-2 shadow-xs"
          >
            <CheckCircle2 className="w-4 h-4 text-[var(--positive)]" />
            <span>Settle Up</span>
          </button>
          <button
            onClick={handleOpenAddExpense}
            className="flex-1 sm:flex-none justify-center px-4 py-2.5 bg-[var(--accent)] hover:bg-[var(--accent)]/90 active:bg-[#68c9b8] text-[var(--on-accent)] text-sm font-black rounded-lg shadow-md shadow-[var(--accent)]/20 transition flex items-center gap-2 hover:scale-[1.02]"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Net Summary Cards Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Your Net Position */}
        <div className="bg-[var(--bg-surface)] rounded-lg p-5 border border-[var(--border)] shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Your Net Position
            </span>
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                mySummary.netBalance > 0
                  ? 'bg-[var(--positive)]/15 text-[var(--positive)]'
                  : mySummary.netBalance < 0
                  ? 'bg-[var(--negative)]/15 text-[var(--negative)]'
                  : 'bg-[var(--bg-elevated)] text-[var(--accent)]'
              }`}
            >
              <ShieldCheck className="w-4 h-4 stroke-[2]" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span
              className={`text-2xl font-black tracking-tight ${
                mySummary.netBalance > 0
                  ? 'text-[var(--positive)]'
                  : mySummary.netBalance < 0
                  ? 'text-[var(--negative)]'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              {formatSignedNumber(mySummary.netBalance)}
            </span>
            <span
              className={`text-xs font-bold ml-1 ${
                mySummary.netBalance > 0
                  ? 'text-[var(--positive)]/80'
                  : mySummary.netBalance < 0
                  ? 'text-[var(--negative)]/80'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              MMK
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {mySummary.netBalance > 0
              ? 'You are owed money overall'
              : mySummary.netBalance < 0
              ? 'You owe money overall'
              : 'All balances squared away'}
          </p>
        </div>

        {/* Card 2: You are Owed */}
        <div className="bg-[var(--bg-surface)] rounded-lg p-5 border border-[var(--border)] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              You are Owed
            </span>
            <div className="w-8 h-8 rounded-lg bg-[var(--positive)]/15 text-[var(--positive)] flex items-center justify-center">
              <ArrowDownLeft className="w-4 h-4 stroke-[2]" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-2xl font-black tracking-tight text-[var(--positive)]">
              +{formatNumber(mySummary.totalOwed)}
            </span>
            <span className="text-xs font-bold text-[var(--positive)]/80 ml-1">
              MMK
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">From roommate shares</p>
        </div>

        {/* Card 3: You Owe */}
        <div className="bg-[var(--bg-surface)] rounded-lg p-5 border border-[var(--border)] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              You Owe
            </span>
            <div className="w-8 h-8 rounded-lg bg-[var(--negative)]/15 text-[var(--negative)] flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4 stroke-[2]" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-2xl font-black tracking-tight text-[var(--negative)]">
              -{formatNumber(mySummary.totalOwe)}
            </span>
            <span className="text-xs font-bold text-[var(--negative)]/80 ml-1">
              MMK
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">To other roommates</p>
        </div>
      </div>

      {/* Recently Added Transactions (Last 7 Days) - Above Pairwise Cards */}
      <RecentTransactions
        expenses={expenses}
        settlements={settlements}
        currentUser={user}
        onSelectActivity={setSelectedActivity}
        onEditActivity={handleEditActivity}
        onDeleteActivity={handleDeleteActivity}
        deletingId={deletingId}
        initialViewMode="squares"
        allowModeSwitch={true}
        showViewAllLink={true}
        onAddExpenseClick={handleOpenAddExpense}
      />

      {/* 3 Distinct Pairwise Summary Cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-black text-[var(--text-bright)] tracking-tight flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-[var(--accent)] stroke-[2.25]" />
              <span>Exact Pairwise Balances</span>
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Direct debt relationship between each pair of roommates
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {pairs.length > 0 ? (
            pairs.map((pair) => (
              <PairwiseCard
                key={pair.pairId}
                pair={pair}
                currentUser={user}
                onClick={() => setSelectedPairId(pair.pairId)}
              />
            ))
          ) : (
            <div className="col-span-3 py-12 text-center bg-[var(--bg-surface)] rounded-lg border border-[var(--border)] text-[var(--text-muted)]">
              <p className="text-sm font-semibold">Loading pairwise balances...</p>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <AddExpenseModal
        isOpen={isAddExpenseOpen}
        onClose={() => {
          setIsAddExpenseOpen(false);
          setExpenseToEdit(null);
        }}
        users={householdUsers}
        currentUser={user}
        expenseToEdit={expenseToEdit}
        onExpenseAdded={fetchDashboardData}
        onExpenseUpdated={fetchDashboardData}
      />

      <SettleUpModal
        isOpen={isSettleUpOpen}
        onClose={() => {
          setIsSettleUpOpen(false);
          setSettlementToEdit(null);
        }}
        users={householdUsers}
        prefillPair={settlePrefillPair}
        currentUser={user}
        settlementToEdit={settlementToEdit}
        onSettled={fetchDashboardData}
        onSettlementUpdated={fetchDashboardData}
      />

      {/* Pairwise Unsettled Transactions Breakdown Modal */}
      <PairwiseBreakdownModal
        pair={selectedPair}
        onClose={() => setSelectedPairId(null)}
        currentUser={user}
        onSettleUp={handlePairSettle}
        onSelectExpense={handleSelectExpenseFromPair}
        onSelectSettlement={handleSelectSettlementFromPair}
        onEditExpense={handleEditExpenseFromPair}
        onDeleteExpense={handleDeleteExpense}
        onEditSettlement={handleEditSettlementFromPair}
        onDeleteSettlement={handleDeleteSettlement}
        deletingId={deletingId}
      />

      {/* Activity Detail Modal */}
      <ActivityDetailModal
        activity={selectedActivity}
        onClose={() => setSelectedActivity(null)}
        currentUser={user}
        onEditExpense={handleStartEditExpense}
        onDeleteExpense={handleDeleteExpense}
        onEditSettlement={handleStartEditSettlement}
        onDeleteSettlement={handleDeleteSettlement}
        isDeleting={deletingId === selectedActivity?._id}
      />
    </div>
  );
}
