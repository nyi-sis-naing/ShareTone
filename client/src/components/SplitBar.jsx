import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { formatMMK, formatNumber } from '../utils/format';

const round2 = (num) => Math.round((num + Number.EPSILON) * 100) / 100;

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return parts.map((p) => p[0]).join('').toUpperCase().slice(0, 4);
  }
  return name.trim().slice(0, 6);
};

const getDragStep = (total) => {
  if (total >= 5000) return 100;
  if (total >= 1000) return 50;
  if (total >= 200) return 10;
  if (total >= 20) return 1;
  return 0.5;
};

export default function SplitBar({
  participants = [],
  totalAmount = 0,
  mode = 'equal',
  isBlurred = false,
  isExpanded = true,
  onToggleExpand,
  onDragChange,
  onSetSingleAmount,
  onSetTotalAmount,
  onEqualize,
}) {
  const barRef = useRef(null);
  const dragStateRef = useRef(null);

  const [draggingIndex, setDraggingIndex] = useState(null);
  const [editingIndex, setEditingIndex] = useState(null);
  const [editValue, setEditValue] = useState('');

  const isCustom = mode === 'custom';
  const sumAmounts = round2(
    participants.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
  );
  const barMax = Math.max(totalAmount || 0, 1);
  const diff = round2((totalAmount || 0) - sumAmounts);

  const openInlineEdit = useCallback(
    (index) => {
      const target = participants[index];
      if (!target) return;
      setEditingIndex(index);
      setEditValue(String(round2(Number(target.amount) || 0)));
    },
    [participants]
  );

  const commitInlineEdit = useCallback(
    (index) => {
      if (index === null || index < 0 || index >= participants.length) {
        setEditingIndex(null);
        return;
      }
      const target = participants[index];
      const parsed = Math.max(0, round2(parseFloat(editValue) || 0));
      if (onSetSingleAmount && target) {
        onSetSingleAmount(target.user._id, parsed);
      }
      setEditingIndex(null);
    },
    [editValue, onSetSingleAmount, participants]
  );

  const handlePointerDown = (e, index) => {
    const isLast = index === participants.length - 1;
    // Last diamond is fixed in position (not draggable), only clickable to set number
    if (!isCustom || totalAmount <= 0 || !barRef.current || isLast) return;
    e.preventDefault();
    e.stopPropagation();

    dragStateRef.current = {
      index,
      startX: e.clientX,
      moved: false,
      snapshot: participants.map((p) => ({
        id: p.user._id,
        amount: Math.max(0, Number(p.amount) || 0),
      })),
    };
    setDraggingIndex(index);
  };

  useEffect(() => {
    if (draggingIndex === null) return;

    const handlePointerMove = (e) => {
      const state = dragStateRef.current;
      if (!state || !barRef.current) return;

      if (Math.abs(e.clientX - state.startX) >= 4) {
        state.moved = true;
      }
      if (!state.moved) return;

      const rect = barRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;

      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const { index, snapshot } = state;
      if (index >= snapshot.length - 1) return;

      const localMax = Math.max(totalAmount || 0, 1);
      const targetCumulative = ratio * localMax;

      let prevSum = 0;
      for (let j = 0; j < index; j++) {
        prevSum += snapshot[j].amount;
      }

      const pairSum = snapshot[index].amount + snapshot[index + 1].amount;
      const clampedCumulative = Math.min(
        prevSum + pairSum,
        Math.max(prevSum, targetCumulative)
      );
      let rawNewAi = clampedCumulative - prevSum;

      const step = e.shiftKey ? 1 : getDragStep(totalAmount);
      if (rawNewAi < step * 0.35) {
        rawNewAi = 0;
      } else if (pairSum - rawNewAi < step * 0.35) {
        rawNewAi = pairSum;
      } else {
        rawNewAi = Math.min(pairSum, Math.max(0, Math.round(rawNewAi / step) * step));
      }

      const nextMap = {};
      snapshot.forEach((item) => {
        nextMap[item.id] = item.amount;
      });
      nextMap[snapshot[index].id] = round2(rawNewAi);
      nextMap[snapshot[index + 1].id] = round2(Math.max(0, pairSum - rawNewAi));

      if (onDragChange) {
        onDragChange(nextMap, [snapshot[index].id, snapshot[index + 1].id]);
      }
    };

    const handlePointerUp = () => {
      const state = dragStateRef.current;
      const wasClick = state && !state.moved;
      const idx = state?.index;
      dragStateRef.current = null;
      setDraggingIndex(null);

      if (wasClick && idx !== undefined) {
        openInlineEdit(idx);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [draggingIndex, onDragChange, openInlineEdit, totalAmount]);

  // Build liquid segments & staggered diamond marker tiers
  const { segments, markerTiers, hasStaggeredMarkers } = useMemo(() => {
    const builtSegments = [];
    let cumulative = 0;

    for (let index = 0; index < participants.length; index++) {
      const p = participants[index];
      const val = Math.max(0, Number(p.amount) || 0);
      const startPct = (cumulative / barMax) * 100;
      cumulative += val;
      const endPct = Math.min(100, (cumulative / barMax) * 100);
      const widthPct = Math.max(0, endPct - startPct);
      builtSegments.push({
        ...p,
        index,
        val,
        startPct,
        endPct,
        widthPct,
        label: getInitials(p.user?.name),
      });
    }

    const tiers = [];
    for (let idx = 0; idx < builtSegments.length; idx++) {
      if (idx === 0) {
        tiers.push(0);
      } else {
        const prevEnd = builtSegments[idx - 1].endPct;
        if (Math.abs(builtSegments[idx].endPct - prevEnd) < 18) {
          tiers.push((tiers[idx - 1] + 1) % 2);
        } else {
          tiers.push(0);
        }
      }
    }

    return {
      segments: builtSegments,
      markerTiers: tiers,
      hasStaggeredMarkers: isCustom && tiers.some((t) => t === 1),
    };
  }, [participants, barMax, isCustom]);

  const handleDistributeRemaining = () => {
    if (!onDragChange || participants.length === 0 || totalAmount <= 0 || diff <= 0.01) return;
    const count = participants.length;
    const perAdd = diff / count;
    const nextMap = {};
    let added = 0;
    participants.forEach((p, idx) => {
      const current = Math.max(0, Number(p.amount) || 0);
      if (idx === count - 1) {
        nextMap[p.user._id] = round2(current + (diff - added));
      } else {
        const shareAdd = round2(perAdd);
        nextMap[p.user._id] = round2(current + shareAdd);
        added += shareAdd;
      }
    });
    onDragChange(nextMap, []);
  };

  // Collapsed compact mode (Option 2): micro dot/initials row + 6px bottom edge accent line
  if (!isExpanded) {
    const compactSegments =
      totalAmount > 0 && segments.some((s) => s.widthPct > 0)
        ? segments
        : participants.map((p) => ({
            user: p.user,
            color: p.color,
            label: getInitials(p.user?.name),
            widthPct: participants.length > 0 ? 100 / participants.length : 0,
            val: 0,
          }));

    return (
      <div
        className={`rounded-b-lg border border-t border-[var(--border)] bg-[var(--bg-deep)] overflow-hidden select-none transition-all duration-300 ease-out ${
          isBlurred ? 'border-[var(--accent)]/40' : ''
        }`}
      >
        {/* Micro legend row + <> expand trigger */}
        <div className="px-3 py-1.5 flex items-center justify-between gap-2">
          <div
            className={`flex items-center gap-2.5 flex-wrap min-w-0 transition-all duration-300 ease-out ${
              isBlurred ? 'blur-[2px] opacity-55' : 'blur-0 opacity-100'
            }`}
          >
            {participants.length === 0 ? (
              <span className="text-[10px] text-[var(--text-dimmer)]">
                No roommates selected
              </span>
            ) : (
              compactSegments.map((seg) => (
                <span
                  key={`compact-legend-${seg.user._id}`}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--text-muted)] leading-none"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="text-[var(--text-primary)] font-bold">{seg.label}</span>
                  {totalAmount > 0 && (
                    <span className="text-[9px] text-[var(--text-dimmer)]">
                      {Math.round(seg.widthPct)}%
                    </span>
                  )}
                </span>
              ))
            )}
          </div>

          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              className="px-1.5 py-0.5 rounded border border-[var(--border)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] hover:border-[var(--accent)]/50 text-[var(--accent)] hover:text-[var(--text-bright)] font-mono text-[10px] font-black leading-none tracking-tighter transition cursor-pointer shrink-0"
              title="Expand split bar"
              aria-label="Expand split bar"
            >
              &lt;&gt;
            </button>
          )}
        </div>

        {/* Sleek 6px flat color line running along the bottom edge */}
        <div
          className={`flex h-1.5 w-full bg-[var(--bg-base)]/50 transition-all duration-300 ease-out ${
            isBlurred ? 'blur-[2px] opacity-55' : 'blur-0 opacity-100'
          }`}
          title="Expand to adjust split bar"
        >
          {compactSegments.map((seg, idx) => (
            <div
              key={`compact-line-${seg.user._id}`}
              className={`h-full transition-[width] duration-200 ease-out ${
                idx < compactSegments.length - 1 ? 'border-r border-[var(--bg-deep)]' : ''
              } ${totalAmount <= 0 ? 'opacity-55' : ''}`}
              style={{
                width: `${seg.widthPct}%`,
                backgroundColor: seg.color,
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative bg-[var(--bg-deep)] rounded-xl border p-3.5 sm:p-4 space-y-2.5 select-none transition-all duration-300 ease-out overflow-hidden ${
        isBlurred
          ? 'border-[var(--accent)]/40 shadow-inner'
          : 'border-[var(--border)]'
      }`}
    >
      <div
        className={`space-y-2.5 transition-all duration-300 ease-out ${
          isBlurred
            ? 'blur-[3px] opacity-60 scale-[0.985] pointer-events-none'
            : 'blur-0 opacity-100 scale-100'
        }`}
      >
        {/* Header Row */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-extrabold text-[var(--text-bright)] tracking-tight">
              {isCustom ? 'Uneven Splitter' : 'Equal Split'}
            </span>
            {isCustom && totalAmount > 0 && (
              <span className="text-[10px] font-semibold text-[var(--text-muted)] px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border)]">
                Drag ◇ to adjust • Click number to set
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="text-xs font-bold text-[var(--text-muted)] sm:hidden">
              Total Cost :{' '}
              <span className="text-[var(--accent)] font-black">{formatMMK(totalAmount)}</span>
            </div>

            {onToggleExpand && (
              <button
                type="button"
                onClick={onToggleExpand}
                className="px-2 py-0.5 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] hover:border-[var(--accent)]/50 text-[var(--text-muted)] hover:text-[var(--accent)] font-mono text-[11px] font-black tracking-tighter transition cursor-pointer"
                title="Collapse split bar"
                aria-label="Collapse split bar"
              >
                &gt;&lt;
              </button>
            )}
          </div>
        </div>

      {participants.length === 0 ? (
        <div className="py-4 text-center text-xs text-[var(--text-dimmer)]">
          Select at least one roommate to preview the split tube.
        </div>
      ) : totalAmount <= 0 ? (
        <div className="h-7 rounded-full border border-[var(--border-hover)] bg-[var(--bg-base)]/60 flex items-center justify-center text-[11px] text-[var(--text-dimmer)] px-3 shadow-inner">
          Enter a total amount above to fill the split tube
        </div>
      ) : (
        <div className="flex items-end gap-3">
          {/* Glass Tube + Diamond Markers Area */}
          <div
            className={`flex-1 min-w-0 relative ${
              isCustom ? (hasStaggeredMarkers ? 'pt-[94px]' : 'pt-[68px]') : 'pt-1'
            }`}
          >
            {/* Diamond Markers & Labels (Custom Mode Only) */}
            {isCustom &&
              segments.map((seg, idx) => {
                const isLast = idx === segments.length - 1;
                const isDragging = draggingIndex === idx;
                const isEditing = editingIndex === idx;
                const tier = markerTiers[idx] || 0;
                const alignClass =
                  seg.endPct > 84
                    ? '-translate-x-[88%]'
                    : seg.endPct < 16
                    ? '-translate-x-[12%]'
                    : '-translate-x-1/2';

                return (
                  <div
                    key={`marker-${seg.user._id}`}
                    className={`absolute top-0 bottom-0 pointer-events-none ${
                      isDragging || isEditing ? 'z-30' : 'z-10'
                    }`}
                    style={{ left: `${seg.endPct}%` }}
                  >
                    {tier === 1 && !isEditing && (
                      <div
                        className="absolute bottom-[48px] h-[24px] w-[1px] -translate-x-1/2 opacity-60 pointer-events-none"
                        style={{ backgroundColor: seg.color }}
                      />
                    )}

                    {/* Clickable Amount Pill / Inline Input */}
                    <div
                      className={`absolute pointer-events-auto ${alignClass} ${
                        tier === 1 ? 'bottom-[72px]' : 'bottom-[48px]'
                      }`}
                    >
                      {isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            commitInlineEdit(idx);
                          }}
                          className="flex items-center bg-[var(--bg-surface)] border-2 rounded-md shadow-lg overflow-hidden"
                          style={{ borderColor: seg.color }}
                        >
                          <input
                            type="number"
                            step="any"
                            min="0"
                            max={totalAmount}
                            autoFocus
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => commitInlineEdit(idx)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') setEditingIndex(null);
                            }}
                            className="w-20 px-1.5 py-0.5 text-[11px] font-black text-[var(--text-bright)] bg-transparent focus:outline-none text-center"
                          />
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openInlineEdit(idx)}
                          title={`Click to set ${seg.user?.name}'s amount`}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-black whitespace-nowrap transition border shadow-2xs ${
                            isDragging
                              ? 'scale-105 bg-[var(--bg-surface)]'
                              : 'bg-[var(--bg-surface)]/95 hover:bg-[var(--bg-elevated)]'
                          }`}
                          style={{
                            color: seg.color,
                            borderColor: `${seg.color}55`,
                          }}
                        >
                          {formatNumber(seg.val)} MMK
                        </button>
                      )}
                    </div>

                    {/* Diamond Marker (Movable for 0..N-2, Fixed & Settable for Last) */}
                    <button
                      type="button"
                      onPointerDown={(e) => handlePointerDown(e, idx)}
                      onClick={() => {
                        if (isLast) openInlineEdit(idx);
                      }}
                      title={
                        isLast
                          ? `Click to set ${seg.user?.name}'s amount`
                          : `Drag to move or click to set ${seg.user?.name}'s amount`
                      }
                      aria-label={
                        isLast
                          ? `Set ${seg.user?.name} share (${formatMMK(seg.val)})`
                          : `Adjust ${seg.user?.name} share (${formatMMK(seg.val)})`
                      }
                      className={`pointer-events-auto absolute bottom-[32px] -translate-x-1/2 w-3.5 h-3.5 rotate-45 rounded-[2px] border-2 bg-[var(--bg-surface)] transition-transform shadow-sm ${
                        isLast
                          ? 'cursor-pointer hover:scale-120'
                          : 'cursor-ew-resize touch-none hover:scale-125'
                      } ${isDragging ? 'scale-125' : ''}`}
                      style={{
                        borderColor: seg.color,
                        backgroundColor: isDragging ? seg.color : 'var(--bg-surface)',
                      }}
                    />

                    {/* Thin Tick Connecting Diamond to Tube */}
                    <div
                      className="absolute bottom-[28px] h-[5px] w-[1.5px] -translate-x-1/2 opacity-80 pointer-events-none"
                      style={{ backgroundColor: seg.color }}
                    />

                    {/* Liquid Boundary Marker Inside Glass Tube */}
                    {seg.endPct > 0.5 && seg.endPct < 99.5 && (
                      <div
                        className="absolute bottom-0 h-7 w-[2px] -translate-x-1/2 pointer-events-none opacity-85"
                        style={{ backgroundColor: seg.color }}
                      />
                    )}
                  </div>
                );
              })}

            {/* Horizontal Thin Long Glass Tube */}
            <div
              ref={barRef}
              className="h-7 rounded-full border border-[var(--border-hover)] bg-[var(--bg-base)]/75 relative overflow-hidden flex items-center"
              style={{
                boxShadow:
                  'inset 0 2px 6px rgba(0,0,0,0.28), inset 0 -1px 2px rgba(255,255,255,0.14), 0 1px 2px rgba(0,0,0,0.08)',
              }}
            >
              {/* Colored Liquid Segments */}
              {segments.map((seg, idx) => (
                <div
                  key={`liquid-${seg.user._id}`}
                  onClick={() => {
                    if (isCustom) openInlineEdit(idx);
                  }}
                  title={`${seg.user?.name}: ${formatMMK(seg.val)}`}
                  className={`h-full relative flex items-center justify-center overflow-hidden transition-[width] ${
                    draggingIndex !== null ? 'duration-0' : 'duration-200 ease-out'
                  } ${isCustom ? 'cursor-pointer' : ''} ${
                    idx < segments.length - 1 ? 'border-r border-white/25' : ''
                  }`}
                  style={{
                    width: `${seg.widthPct}%`,
                    background: `linear-gradient(180deg, ${seg.color}D9 0%, ${seg.color} 48%, ${seg.color}CC 100%)`,
                    boxShadow:
                      'inset 0 1px 0 rgba(255,255,255,0.35), inset 0 -2px 4px rgba(0,0,0,0.22)',
                  }}
                >
                  {seg.widthPct >= 7 && (
                    <span className="text-[10px] font-black tracking-wide px-1.5 truncate text-[var(--on-accent)] relative z-10">
                      {seg.label}
                    </span>
                  )}
                </div>
              ))}

              {/* Liquid Meniscus Shine when Partially Filled */}
              {isCustom && diff > 0.05 && sumAmounts > 0 && (
                <div
                  className="h-full w-[3px] -ml-[2px] bg-white/55 blur-[0.5px] pointer-events-none shrink-0 z-10"
                  title={`Remaining empty capacity: ${formatMMK(diff)}`}
                />
              )}

              {/* Glass Tube Top Specular Reflection Streak */}
              <div
                className="absolute inset-x-1.5 top-[2px] h-[6px] rounded-full pointer-events-none z-20"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.04) 100%)',
                }}
              />
            </div>
          </div>

          {/* Right-side Total Cost Label (Desktop / Tablet) */}
          <div className="hidden sm:flex flex-col justify-center shrink-0 h-7 pl-1">
            <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)] leading-none">
              Total Cost
            </span>
            <span className="text-xs font-black text-[var(--text-bright)] leading-tight mt-0.5 whitespace-nowrap">
              {formatMMK(totalAmount)}
            </span>
          </div>
        </div>
      )}

      {/* Equal Mode Colored Legend */}
      {!isCustom && participants.length > 0 && totalAmount > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
          {segments.map((seg) => (
            <div key={`leg-${seg.user._id}`} className="flex items-center gap-1.5 text-[11px]">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="font-bold text-[var(--text-primary)]">{seg.label}</span>
              <span className="font-extrabold" style={{ color: seg.color }}>
                {formatMMK(seg.val)}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Custom Mode Balance Status & Quick Actions */}
      {isCustom && participants.length > 0 && totalAmount > 0 && (
        <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5 text-[11px]">
          {Math.abs(diff) <= 0.05 ? (
            <span className="font-bold text-[var(--positive)]">
              Filled: {formatMMK(sumAmounts)} / {formatMMK(totalAmount)}
            </span>
          ) : (
            <span className="font-bold text-[#F59E0B]">
              Remaining unfilled: {formatMMK(diff)} ({formatMMK(sumAmounts)} / {formatMMK(totalAmount)})
            </span>
          )}

          <div className="flex items-center gap-2.5">
            {diff > 0.05 && (
              <>
                <button
                  type="button"
                  onClick={handleDistributeRemaining}
                  className="font-bold text-[var(--accent)] hover:underline"
                >
                  Fill Remaining
                </button>
                {onSetTotalAmount && sumAmounts > 0 && (
                  <button
                    type="button"
                    onClick={() => onSetTotalAmount(sumAmounts)}
                    className="font-bold text-[var(--accent-blue)] hover:underline"
                  >
                    Set Total to {formatNumber(sumAmounts)}
                  </button>
                )}
              </>
            )}
            {onEqualize && (
              <button
                type="button"
                onClick={onEqualize}
                className="font-semibold text-[var(--text-muted)] hover:text-[var(--text-bright)] hover:underline"
              >
                Reset Equal
              </button>
            )}
          </div>
        </div>
      )}
      </div>

      {/* Subtle focus overlay while typing Total Amount */}
      <div
        className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-all duration-300 ease-out ${
          isBlurred ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
        }`}
        aria-hidden={!isBlurred}
      >
        <span className="px-3 py-1 rounded-full bg-[var(--bg-surface)]/85 backdrop-blur-xs border border-[var(--accent)]/40 shadow-md text-[11px] font-bold text-[var(--accent)] tracking-wide">
          {totalAmount > 0 ? `Updating split for ${formatMMK(totalAmount)}...` : 'Setting total amount...'}
        </span>
      </div>
    </div>
  );
}
