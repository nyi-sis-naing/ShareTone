import { ChevronRight } from 'lucide-react';
import { formatNumber } from '../utils/format';

export default function PairwiseCard({ pair, currentUser, onClick }) {
  const { userA, userB, amount, status, debtor, breakdownSummary, unsettledRecords } = pair;
  const unsettledCount =
    breakdownSummary?.unsettledCount ?? unsettledRecords?.length ?? 0;

  const currentUserId = currentUser?._id;
  const isUserA = userA._id === currentUserId;
  const isUserB = userB._id === currentUserId;
  const isMeInvolved = isUserA || isUserB;

  let roleType = 'settled';
  let badgeColor = 'border-[var(--accent)]/50 text-[var(--accent)] bg-transparent';
  let amountColor = 'text-[var(--accent)]';

  if (status === 'settled') {
    roleType = 'settled';
    badgeColor = 'border-[var(--positive)]/50 text-[var(--positive)] bg-transparent';
    amountColor = 'text-[var(--positive)]';
  } else if (isMeInvolved) {
    if (debtor?._id === currentUserId) {
      roleType = 'i_owe';
      badgeColor = 'border-[var(--negative)]/50 text-[var(--negative)] bg-transparent';
      amountColor = 'text-[var(--negative)]';
    } else {
      roleType = 'i_am_owed';
      badgeColor = 'border-[var(--positive)]/50 text-[var(--positive)] bg-transparent';
      amountColor = 'text-[var(--positive)]';
    }
  } else {
    roleType = 'third_party';
    badgeColor = 'border-[#ecc48d]/50 text-[#ecc48d] bg-transparent';
    amountColor = 'text-[#ecc48d]';
  }

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`bg-[var(--bg-surface)] rounded-lg p-5 shadow-sm border border-[var(--border)] hover:border-[#234d70] hover:shadow-lg hover:shadow-[var(--bg-base)]/50 transition-all flex flex-col justify-between relative overflow-hidden group ${
        onClick ? 'cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40' : ''
      }`}
    >
      {/* Top accent line */}
      <div
        className={`absolute top-0 left-0 right-0 h-1.5 ${
          roleType === 'i_am_owed'
            ? 'bg-[var(--positive)]'
            : roleType === 'i_owe'
            ? 'bg-[var(--negative)]'
            : roleType === 'third_party'
            ? 'bg-[#ecc48d]'
            : 'bg-[var(--border)]'
        }`}
      />

      {/* Card Header: 2 Users */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2">
            {/* User A Avatar */}
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--on-accent)] text-xs font-black shadow-sm ring-1 ring-[var(--border)]"
              style={{ backgroundColor: userA.avatarColor || 'var(--accent-blue)' }}
              title={userA.name}
            >
              {userA.name.charAt(0).toUpperCase()}
            </div>
            <span className="text-xs font-semibold text-[var(--text-dimmer)]">&</span>
            {/* User B Avatar */}
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--on-accent)] text-xs font-black shadow-sm ring-1 ring-[var(--border)]"
              style={{ backgroundColor: userB.avatarColor || 'var(--accent)' }}
              title={userB.name}
            >
              {userB.name.charAt(0).toUpperCase()}
            </div>
          </div>

          {/* Badge: square with small border radius, no bg color */}
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded-md border ${badgeColor}`}
          >
            {status === 'settled'
              ? 'Settled'
              : roleType === 'i_owe'
              ? 'You Owe'
              : roleType === 'i_am_owed'
              ? 'Owed to You'
              : 'Roommate Debt'}
          </span>
        </div>

        {/* Pair Description */}
        <h3 className="font-bold text-[var(--text-bright)] text-sm mb-1 tracking-tight">
          {userA.name} & {userB.name}
        </h3>

        {/* Amount display with 'MMK' smaller than amount and no 'outstanding' text */}
        <div className="mt-3 flex items-baseline gap-1">
          <span className={`text-xl font-black tracking-tight ${amountColor}`}>
            {formatNumber(amount)}
          </span>
          <span className={`text-[11px] font-bold ml-1 ${amountColor} opacity-75`}>
            MMK
          </span>
        </div>
      </div>

      {/* Subtle footer showing unsettled record count and clickable hint */}
      {onClick && (
        <div className="mt-4 pt-3 border-t border-[var(--border)]/60 flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)]">
          <span>
            {status === 'settled'
              ? 'All settled'
              : unsettledCount > 0
              ? `${unsettledCount} unsettled ${unsettledCount === 1 ? 'record' : 'records'}`
              : 'View breakdown'}
          </span>
          <span className="inline-flex items-center gap-0.5 text-[var(--accent)] group-hover:translate-x-0.5 transition-transform">
            <span>{status === 'settled' ? 'History' : 'Details'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      )}
    </div>
  );
}
