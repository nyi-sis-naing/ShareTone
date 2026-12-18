import { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Receipt,
  CheckCircle,
  ArrowRight,
  Sparkles,
  Pencil,
  Trash2,
} from 'lucide-react';
import { formatNumber } from '../utils/format';
import { formatFullDate } from '../utils/date';

const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const toDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function ActivityCalendarView({
  expenses = [],
  settlements = [],
  onSelectActivity,
  currentUser,
  onEditActivity,
  onDeleteActivity,
  deletingId = null,
}) {
  const now = new Date();
  const todayStr = toDateString(now);

  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDateStr, setSelectedDateStr] = useState(todayStr);

  // Group all transactions by "YYYY-MM-DD"
  const activityByDay = useMemo(() => {
    const map = {};

    expenses.forEach((e) => {
      if (!e.date) return;
      const key = toDateString(new Date(e.date));
      if (!map[key]) {
        map[key] = { expenses: [], settlements: [], totalExpense: 0, totalSettlement: 0 };
      }
      map[key].expenses.push(e);
      map[key].totalExpense += e.amount || 0;
    });

    settlements.forEach((s) => {
      if (!s.date) return;
      const key = toDateString(new Date(s.date));
      if (!map[key]) {
        map[key] = { expenses: [], settlements: [], totalExpense: 0, totalSettlement: 0 };
      }
      map[key].settlements.push(s);
      map[key].totalSettlement += s.amount || 0;
    });

    return map;
  }, [expenses, settlements]);

  // Generate 35 or 42 grid cells for the current viewMonth
  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells = [];

    // 1. Previous month trailing days
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const dayNum = daysInPrevMonth - i;
      const dateObj = new Date(viewYear, viewMonth - 1, dayNum);
      const dateStr = toDateString(dateObj);
      cells.push({
        dateObj,
        dayNum,
        dateStr,
        isCurrentMonth: false,
        data: activityByDay[dateStr] || null,
      });
    }

    // 2. Current month days
    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      const dateObj = new Date(viewYear, viewMonth, dayNum);
      const dateStr = toDateString(dateObj);
      cells.push({
        dateObj,
        dayNum,
        dateStr,
        isCurrentMonth: true,
        data: activityByDay[dateStr] || null,
      });
    }

    // 3. Next month leading days (fill up to 35 or 42)
    const totalCells = cells.length <= 35 ? 35 : 42;
    const remaining = totalCells - cells.length;
    for (let dayNum = 1; dayNum <= remaining; dayNum++) {
      const dateObj = new Date(viewYear, viewMonth + 1, dayNum);
      const dateStr = toDateString(dateObj);
      cells.push({
        dateObj,
        dayNum,
        dateStr,
        isCurrentMonth: false,
        data: activityByDay[dateStr] || null,
      });
    }

    return cells;
  }, [viewYear, viewMonth, activityByDay]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToToday = () => {
    const d = new Date();
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDateStr(toDateString(d));
  };

  const selectedDayData = activityByDay[selectedDateStr] || { expenses: [], settlements: [] };
  const hasSelectedDayActivity =
    selectedDayData.expenses.length > 0 || selectedDayData.settlements.length > 0;

  const monthlyTotalSpend = calendarCells
    .filter((c) => c.isCurrentMonth && c.data)
    .reduce((sum, c) => sum + (c.data.totalExpense || 0), 0);

  return (
    <div className="space-y-3.5 animate-fade-in text-[var(--text-primary)]">
      {/* Calendar Navigation Header - Compact */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 sm:p-3.5 bg-[var(--bg-deep)] rounded-lg border border-[var(--border)]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[var(--accent)]/15 text-[var(--accent)] flex items-center justify-center border border-[var(--accent)]/30 shrink-0">
            <CalendarIcon className="w-4 h-4 stroke-[2.25]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-[var(--text-bright)] tracking-tight">
                {MONTH_NAMES[viewMonth]} {viewYear}
              </h3>
              <button
                type="button"
                onClick={handleJumpToToday}
                className="px-1.5 py-0.5 text-[9px] font-black uppercase rounded bg-[var(--bg-surface)] text-[var(--accent)] border border-[var(--border)] hover:border-[var(--accent)]/50 transition"
              >
                Today
              </button>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] leading-tight mt-0.5">
              Monthly spend:{' '}
              <span className="font-extrabold text-[var(--accent)]">
                {formatNumber(monthlyTotalSpend)} MMK
              </span>
            </p>
          </div>
        </div>

        {/* Prev / Next controls */}
        <div className="flex items-center gap-1 self-end sm:self-auto">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="p-1.5 rounded-md bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-bright)] border border-[var(--border)] transition"
            title="Previous Month"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            className="p-1.5 rounded-md bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-bright)] border border-[var(--border)] transition"
            title="Next Month"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Themed Calendar Grid - Compact Height */}
      <div className="bg-[var(--bg-surface)] rounded-lg border border-[var(--border)] overflow-hidden shadow-xs">
        {/* Days of week */}
        <div className="grid grid-cols-7 border-b border-[var(--border)] bg-[var(--bg-deep)]/95 text-center">
          {DAYS_OF_WEEK.map((dayName, idx) => (
            <div
              key={dayName}
              className={`py-1.5 text-[11px] font-bold uppercase tracking-wider ${
                idx === 0 || idx === 6 ? 'text-[var(--negative)]/80' : 'text-[var(--text-muted)]'
              }`}
            >
              {dayName}
            </div>
          ))}
        </div>

        {/* Calendar Day Cells - Compact heights: h-12 on mobile, h-14 on desktop */}
        <div className="grid grid-cols-7 divide-x divide-y divide-[var(--border)]/60">
          {calendarCells.map((cell) => {
            const isToday = cell.dateStr === todayStr;
            const isSelected = cell.dateStr === selectedDateStr;
            const hasData = !!cell.data;
            const expenseCount = cell.data?.expenses?.length || 0;
            const settlementCount = cell.data?.settlements?.length || 0;

            return (
              <button
                key={cell.dateStr}
                type="button"
                onClick={() => setSelectedDateStr(cell.dateStr)}
                className={`h-12 sm:h-14 p-1 sm:p-1.5 text-left transition-all flex flex-col justify-between relative group ${
                  isSelected
                    ? 'bg-[var(--bg-elevated)] ring-2 ring-inset ring-[var(--accent)]'
                    : cell.isCurrentMonth
                    ? 'bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]'
                    : 'bg-[var(--bg-deep)]/60 text-[var(--text-dimmer)] hover:bg-[var(--bg-surface)]/40'
                }`}
              >
                {/* Header of cell: day number + indicator dots */}
                <div className="flex items-center justify-between w-full leading-none">
                  <span
                    className={`text-[11px] font-black px-1 py-0.2 rounded ${
                      isToday
                        ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                        : isSelected
                        ? 'text-[var(--accent)]'
                        : cell.isCurrentMonth
                        ? 'text-[var(--text-primary)]'
                        : 'text-[#486b88]'
                    }`}
                  >
                    {cell.dayNum}
                  </span>

                  {/* Tiny dot indicators */}
                  {hasData && (
                    <div className="flex items-center gap-0.5">
                      {expenseCount > 0 && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]"
                          title={`${expenseCount} expense(s)`}
                        />
                      )}
                      {settlementCount > 0 && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-[var(--positive)]"
                          title={`${settlementCount} settlement(s)`}
                        />
                      )}
                    </div>
                  )}
                </div>

                {/* Body of cell: Daily amount spent */}
                <div className="w-full text-right leading-none mt-auto">
                  {cell.data?.totalExpense > 0 ? (
                    <div className="inline-flex items-baseline gap-0.5 justify-end">
                      <span className="text-[10px] sm:text-[11px] font-black text-[var(--accent)] leading-none truncate max-w-full">
                        {formatNumber(cell.data.totalExpense)}
                      </span>
                      <span className="text-[8px] font-bold text-[var(--accent)]/75 hidden sm:inline leading-none">
                        MMK
                      </span>
                    </div>
                  ) : cell.data?.totalSettlement > 0 ? (
                    <div className="inline-flex items-center justify-end gap-0.5 text-right">
                      <CheckCircle className="w-2.5 h-2.5 text-[var(--positive)]" />
                      <span className="text-[9px] font-bold text-[var(--positive)] leading-none">
                        Paid
                      </span>
                    </div>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Inspector Panel - Compact */}
      <div className="p-3 sm:p-4 bg-[var(--bg-deep)] rounded-lg border border-[var(--border)] shadow-xs space-y-2.5">
        <div className="flex items-center justify-between pb-1.5 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
            <h4 className="text-xs sm:text-sm font-bold text-[var(--text-bright)]">
              Transactions on {formatFullDate(selectedDateStr)}
            </h4>
          </div>
          <span className="text-[11px] text-[var(--text-muted)]">
            {selectedDayData.expenses.length + selectedDayData.settlements.length} total
          </span>
        </div>

        {!hasSelectedDayActivity ? (
          <div className="py-4 text-center text-[var(--text-dimmer)] text-xs">
            No expenses or settlements recorded on this day.
          </div>
        ) : (
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {/* Expenses on this day */}
            {selectedDayData.expenses.map((item) => (
              <div
                key={`day-exp-${item._id}`}
                onClick={() => onSelectActivity({ ...item, activityType: 'expense' })}
                className="p-2 sm:p-2.5 bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] rounded-lg border border-[var(--border)] hover:border-[var(--accent)]/40 transition flex items-center justify-between cursor-pointer group"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-md bg-[var(--bg-elevated)] text-[var(--accent-blue)] flex items-center justify-center border border-[var(--border)] shrink-0">
                    <Receipt className="w-3 h-3" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs font-bold text-[var(--text-bright)] group-hover:text-[var(--accent)] transition truncate">
                        {item.title}
                      </p>
                      {Array.isArray(item.items) && item.items.length > 0 && (
                        <span className="text-[9px] font-bold px-1 py-0.2 rounded bg-[var(--accent)]/12 text-[var(--accent)] border border-[var(--accent)]/30 shrink-0">
                          {item.items.length} items
                        </span>
                      )}
                      {(item.editHistory?.length > 0 || item.isEdited) && (
                        <span className="text-[9px] font-black uppercase tracking-wider px-1 py-0.2 rounded bg-[#ecc48d]/15 text-[#ecc48d] border border-[#ecc48d]/30">
                          Edited
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-[var(--text-muted)]">
                      Paid by{' '}
                      <strong className="text-[var(--text-primary)]">
                        {item.paidBy?._id === currentUser?._id ? 'You' : item.paidBy?.name}
                      </strong>
                      {item.createdBy?.name && (
                        <span className="text-[var(--text-dimmer)]">
                          {' '}• Added by {item.createdBy._id === currentUser?._id ? 'You' : item.createdBy.name}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 flex items-center gap-1.5">
                  <div className="flex items-baseline gap-0.5">
                    <span className="font-extrabold text-[var(--text-bright)] text-xs">
                      {formatNumber(item.amount)}
                    </span>
                    <span className="text-[9px] font-bold text-[var(--text-muted)]">
                      MMK
                    </span>
                  </div>
                  {onEditActivity || onDeleteActivity ? (
                    <div className="flex items-center gap-0.5">
                      {onEditActivity && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditActivity({ ...item, activityType: 'expense' });
                          }}
                          disabled={deletingId === item._id}
                          className="p-1 text-[var(--text-dimmer)] hover:text-[var(--accent)] hover:bg-[var(--accent)]/15 rounded-md transition"
                          title="Edit expense"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                      )}
                      {onDeleteActivity && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteActivity({ ...item, activityType: 'expense' });
                          }}
                          disabled={deletingId === item._id}
                          className="p-1 text-[var(--text-dimmer)] hover:text-[var(--negative)] hover:bg-[var(--negative)]/15 rounded-md transition disabled:opacity-40"
                          title="Delete expense"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <ArrowRight className="w-3 h-3 text-[var(--text-dimmer)] group-hover:text-[var(--accent)] transition" />
                  )}
                </div>
              </div>
            ))}

            {/* Settlements on this day */}
            {selectedDayData.settlements.map((item) => (
              <div
                key={`day-set-${item._id}`}
                onClick={() => onSelectActivity({ ...item, activityType: 'settlement' })}
                className="p-2 sm:p-2.5 bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] rounded-lg border border-[var(--border)] hover:border-[var(--positive)]/40 transition flex items-center justify-between cursor-pointer group"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-md bg-[var(--positive)]/15 text-[var(--positive)] flex items-center justify-center border border-[var(--positive)]/30 shrink-0">
                    <CheckCircle className="w-3 h-3" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs font-bold text-[var(--text-bright)] group-hover:text-[var(--accent)] transition truncate">
                        {item.payer?.name} paid {item.receiver?.name}
                      </p>
                      {(item.editHistory?.length > 0 || item.isEdited) && (
                        <span className="text-[9px] font-black uppercase tracking-wider px-1 py-0.2 rounded bg-[#ecc48d]/15 text-[#ecc48d] border border-[#ecc48d]/30">
                          Edited
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-[var(--text-muted)]">
                      Debt repayment settled
                      {item.createdBy?.name && (
                        <span className="text-[var(--text-dimmer)]">
                          {' '}• Added by {item.createdBy._id === currentUser?._id ? 'You' : item.createdBy.name}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 flex items-center gap-1.5">
                  <div className="flex items-baseline gap-0.5">
                    <span className="font-extrabold text-[var(--positive)] text-xs">
                      {formatNumber(item.amount)}
                    </span>
                    <span className="text-[9px] font-bold text-[var(--positive)]/80">
                      MMK
                    </span>
                  </div>
                  {onEditActivity || onDeleteActivity ? (
                    <div className="flex items-center gap-0.5">
                      {onEditActivity && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditActivity({ ...item, activityType: 'settlement' });
                          }}
                          disabled={deletingId === item._id}
                          className="p-1 text-[var(--text-dimmer)] hover:text-[var(--accent)] hover:bg-[var(--accent)]/15 rounded-md transition"
                          title="Edit settlement"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                      )}
                      {onDeleteActivity && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteActivity({ ...item, activityType: 'settlement' });
                          }}
                          disabled={deletingId === item._id}
                          className="p-1 text-[var(--text-dimmer)] hover:text-[var(--negative)] hover:bg-[var(--negative)]/15 rounded-md transition disabled:opacity-40"
                          title="Delete settlement"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <ArrowRight className="w-3 h-3 text-[var(--text-dimmer)] group-hover:text-[var(--positive)] transition" />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
