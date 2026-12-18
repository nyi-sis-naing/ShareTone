import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ExpenseList from '../components/ExpenseList';
import RecentTransactions from '../components/RecentTransactions';
import ActivityDetailModal from '../components/ActivityDetailModal';
import AddExpenseModal from '../components/AddExpenseModal';
import SettleUpModal from '../components/SettleUpModal';
import { History, RefreshCw, Loader2 } from 'lucide-react';

export default function HistoryPage() {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [householdUsers, setHouseholdUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Edit modals state
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState(null);
  const [isSettlementModalOpen, setIsSettlementModalOpen] = useState(false);
  const [settlementToEdit, setSettlementToEdit] = useState(null);

  const fetchHistoryData = useCallback(async () => {
    try {
      const [expRes, setRes, usrRes] = await Promise.all([
        api.get('/expenses'),
        api.get('/settlements'),
        api.get('/users'),
      ]);
      if (expRes.data.success) setExpenses(expRes.data.expenses || []);
      if (setRes.data.success) setSettlements(setRes.data.settlements || []);
      if (usrRes.data.success) setHouseholdUsers(usrRes.data.users || []);
    } catch (err) {
      console.error('Failed to load history data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchHistoryData();
  }, [fetchHistoryData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchHistoryData();
  };

  const handleExpenseDeleted = (deletedId) => {
    setExpenses((prev) => prev.filter((e) => e._id !== deletedId));
  };

  const handleSettlementDeleted = (deletedId) => {
    setSettlements((prev) => prev.filter((s) => s._id !== deletedId));
  };

  const handleStartEditExpense = (expense) => {
    setSelectedActivity(null);
    setExpenseToEdit(expense);
    setIsExpenseModalOpen(true);
  };

  const handleStartEditSettlement = (settlement) => {
    setSelectedActivity(null);
    setSettlementToEdit(settlement);
    setIsSettlementModalOpen(true);
  };

  const handleEditActivity = (item) => {
    if (item.activityType === 'settlement') {
      handleStartEditSettlement(item);
    } else {
      handleStartEditExpense(item);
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
        handleExpenseDeleted(id);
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
        handleSettlementDeleted(id);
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

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in text-[var(--text-primary)]">
      {/* Top Navigation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[var(--border)]">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[var(--accent)]/15 text-[var(--accent)] flex items-center justify-center border border-[var(--accent)]/30">
              <History className="w-5 h-5 stroke-[2.25]" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-bright)] tracking-tight">
              Household Activity History
            </h1>
            <button
              onClick={handleRefresh}
              className={`p-1.5 text-[var(--text-muted)] hover:text-[var(--accent)] rounded-lg hover:bg-[var(--bg-surface)] transition ${
                refreshing ? 'animate-spin text-[var(--accent)]' : ''
              }`}
              title="Refresh history"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-muted)]">
            Detailed monthly log of shared household expenses and debt repayments
          </p>
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-[var(--text-muted)]">
          <Loader2 className="w-8 h-8 animate-spin text-[var(--accent)]" />
          <p className="text-sm font-semibold">Loading transaction records...</p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Recently Added Section (Last 7 Days, List Mode) */}
          <RecentTransactions
            expenses={expenses}
            settlements={settlements}
            currentUser={user}
            onSelectActivity={setSelectedActivity}
            onEditActivity={handleEditActivity}
            onDeleteActivity={handleDeleteActivity}
            deletingId={deletingId}
            initialViewMode="list"
            allowModeSwitch={false}
            showViewAllLink={false}
          />

          {/* Full Activity History Section */}
          <div className="shadow-lg rounded-lg overflow-hidden border border-[var(--border)]">
            <ExpenseList
              expenses={expenses}
              settlements={settlements}
              currentUser={user}
              onExpenseDeleted={handleExpenseDeleted}
              onSettlementDeleted={handleSettlementDeleted}
              onHistoryCleared={fetchHistoryData}
              onEditActivity={handleEditActivity}
              onDeleteActivity={handleDeleteActivity}
              deletingId={deletingId}
            />
          </div>
        </div>
      )}

      {/* Activity Detail Modal for items clicked in RecentTransactions */}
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

      {/* Edit Expense Modal */}
      <AddExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => {
          setIsExpenseModalOpen(false);
          setExpenseToEdit(null);
        }}
        users={householdUsers}
        currentUser={user}
        expenseToEdit={expenseToEdit}
        onExpenseUpdated={fetchHistoryData}
      />

      {/* Edit Settlement Modal */}
      <SettleUpModal
        isOpen={isSettlementModalOpen}
        onClose={() => {
          setIsSettlementModalOpen(false);
          setSettlementToEdit(null);
        }}
        users={householdUsers}
        currentUser={user}
        settlementToEdit={settlementToEdit}
        onSettlementUpdated={fetchHistoryData}
      />
    </div>
  );
}
