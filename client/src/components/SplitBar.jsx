import { useState, useRef, useEffect, useCallback, useMemo, Fragment } from 'react';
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
  if (total >= 100) return 100;
  if (total >= 10) return 10;
  return 1;
};

const getRulerTickStep = (total, baseStep) => {
  if (!total || total <= 0 || baseStep <= 0) return baseStep;
  const maxTicks = 40;
  if (total / baseStep <= maxTicks) return baseStep;
  const multipliers = [2, 5, 10, 20, 25, 50, 100, 250, 500, 1000];
  for (const mult of multipliers) {
    const candidate = baseStep * mult;
    if (total / candidate <= maxTicks) return candidate;
  }
  return baseStep * Math.ceil(total / (baseStep * maxTicks));
};

export default function SplitBar({
  participants = [],
  totalAmount = 0,
  mode = 'equal',
  pinnedIds = [],
  isBlurred = false,
  isExpanded = true,
  onToggleExpand,
  onDragChange,
  onDragSingle,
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
  const pinnedSet = useMemo(() => new Set(pinnedIds), [pinnedIds]);
  const sumAmounts = round2(
    participants.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
  );
  const barMax = Math.max(totalAmount || 0, 1);
  const diff = round2((totalAmount || 0) - sumAmounts);
  const hasGap = isCustom && totalAmount > 0 && diff > 0.05;
  const rulerStep = getDragStep(totalAmount);

  const rulerTicks = useMemo(() => {
    if (!isCustom || totalAmount <= 0) return [];
    const tickStep = getRulerTickStep(totalAmount, rulerStep);
    if (!tickStep || tickStep <= 0) return [];
    const ticks = [];
    let index = 1;
    while (index * tickStep < totalAmount - 0.01) {
      const value = round2(index * tickStep);
      ticks.push({
        value,
        pct: (value / barMax) * 100,
        isMajor: index % 5 === 0,
      });
      index += 1;
    }
    return ticks;
  }, [isCustom, totalAmount, rulerStep, barMax]);

  const handleDiamondKeyDown = useCallback(
    (e, index) => {
      if (!isCustom || totalAmount <= 0) return;
      const isInc = e.key === 'ArrowRight' || e.key === 'ArrowUp';
      const isDec = e.key === 'ArrowLeft' || e.key === 'ArrowDown';
      if (!isInc && !isDec) return;

      e.preventDefault();
      const target = participants[index];
      if (!target) return;

      const step = e.shiftKey ? 1 : rulerStep;
      const currentVal = Math.max(0, Number(target.amount) || 0);
      const pinnedOthersSum = round2(
        participants.reduce(
          (sum, p, idx) =>
            idx !== index && pinnedSet.has(p.user?._id)
              ? sum + Math.max(0, Number(p.amount) || 0)
              : sum,
          0
        )
      );
      const maxAllowed = Math.max(0, round2(totalAmount - pinnedOthersSum));

      let nextVal;
      if (isInc) {
        nextVal = Math.floor((currentVal + 0.001) / step) * step + step;
      } else {
        nextVal = Math.ceil((currentVal - 0.001) / step) * step - step;
      }
      nextVal = round2(Math.min(maxAllowed, Math.max(0, nextVal)));

      if (onSetSingleAmount) {
        onSetSingleAmount(target.user._id, nextVal);
      }
    },
    [isCustom, totalAmount, participants, rulerStep, pinnedSet, onSetSingleAmount]
  );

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
      pinnedIds: [...pinnedIds],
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
      const { index, snapshot, pinnedIds: dragPinnedIds } = state;
      if (index >= snapshot.length - 1) return;

      const localMax = Math.max(totalAmount || 0, 1);
      const targetCumulative = ratio * localMax;
      const draggedId = snapshot[index].id;
      const dragPinnedSet = new Set(dragPinnedIds);

      let pinnedOthersSum = 0;
      let pinnedLeftSum = 0;
      let unpinnedLeftCount = 0;
      let unpinnedRightCount = 0;

      for (let j = 0; j < snapshot.length; j++) {
        if (j === index) continue;
        if (dragPinnedSet.has(snapshot[j].id)) {
          pinnedOthersSum += snapshot[j].amount;
          if (j < index) pinnedLeftSum += snapshot[j].amount;
        } else {
          if (j < index) unpinnedLeftCount += 1;
          else unpinnedRightCount += 1;
        }
      }

      const unpinnedTotalCount = unpinnedLeftCount + unpinnedRightCount;
      const maxForDragged = Math.max(0, round2(localMax - pinnedOthersSum));

      let rawNewAi;
      if (unpinnedTotalCount > 0 && unpinnedRightCount > 0) {
        // Keep the dragged diamond aligned with the pointer while all unpinned
        // others (both left and right) split the remaining total equally.
        rawNewAi =
          (unpinnedTotalCount * (targetCumulative - pinnedLeftSum) -
            unpinnedLeftCount * maxForDragged) /
          unpinnedRightCount;
      } else if (unpinnedTotalCount > 0) {
        let snapshotPrevSum = 0;
        for (let j = 0; j < index; j++) {
          snapshotPrevSum += snapshot[j].amount;
        }
        rawNewAi = targetCumulative - snapshotPrevSum;
      } else {
        rawNewAi = targetCumulative - pinnedLeftSum;
      }

      rawNewAi = Math.min(maxForDragged, Math.max(0, rawNewAi));

      const step = e.shiftKey ? 1 : getDragStep(totalAmount);
      if (rawNewAi < step * 0.35) {
        rawNewAi = 0;
      } else if (maxForDragged - rawNewAi < step * 0.35) {
        rawNewAi = maxForDragged;
      } else {
        rawNewAi = Math.min(maxForDragged, Math.max(0, Math.round(rawNewAi / step) * step));
      }

      const roundedNewAi = round2(rawNewAi);

      if (onDragSingle) {
        onDragSingle(draggedId, roundedNewAi, snapshot, dragPinnedIds);
      } else if (onDragChange) {
        const nextMap = {};
        snapshot.forEach((item) => {
          nextMap[item.id] = item.amount;
        });
        nextMap[draggedId] = roundedNewAi;
        onDragChange(nextMap, [draggedId]);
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
  }, [draggingIndex, onDragChange, onDragSingle, openInlineEdit, totalAmount]);

  // Build liquid segments, unfilled gap (before right-anchored last user), & staggered diamond tiers
  const { segments, gapPct, markerTiers, hasStaggeredMarkers } = useMemo(() => {
    const builtSegments = [];
    const lastIdx = participants.length - 1;
    let cumulative = 0;

    for (let index = 0; index < participants.length; index++) {
      const p = participants[index];
      const val = Math.max(0, Number(p.amount) || 0);
      const rawWidthPct = Math.min(100, (val / barMax) * 100);
      const isPinned = isCustom && pinnedSet.has(p.user?._id);

      if (hasGap && index === lastIdx) {
        const prevEnd = Math.min(100, (cumulative / barMax) * 100);
        const startPct = Math.max(prevEnd, 100 - rawWidthPct);
        builtSegments.push({
          ...p,
          index,
          val,
          startPct,
          endPct: 100,
          widthPct: Math.max(0, 100 - startPct),
          label: getInitials(p.user?.name),
          isPinned,
        });
      } else {
        const startPct = Math.min(100, (cumulative / barMax) * 100);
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
          isPinned,
        });
      }
    }

    const computedGapPct =
      hasGap && builtSegments.length > 0
        ? Math.max(
            0,
            builtSegments.length === 1
              ? builtSegments[0].startPct
              : builtSegments[lastIdx].startPct - builtSegments[lastIdx - 1].endPct
          )
        : 0;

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
      gapPct: computedGapPct,
      markerTiers: tiers,
      hasStaggeredMarkers: isCustom && tiers.some((t) => t === 1),
    };
  }, [participants, barMax, isCustom, hasGap, pinnedSet]);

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
      totalAmount > 0 && (segments.some((s) => s.widthPct > 0) || hasGap)
        ? segments
        : participants.map((p) => ({
            user: p.user,
            color: p.color,
            label: getInitials(p.user?.name),
            widthPct: participants.length > 0 ? 100 / participants.length : 0,
            val: 0,
            isPinned: isCustom && pinnedSet.has(p.user?._id),
          }));
    const compactGapPct =
      totalAmount > 0 && (segments.some((s) => s.widthPct > 0) || hasGap) ? gapPct : 0;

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
                    style={{
                      backgroundColor: seg.color,
                      boxShadow: seg.isPinned ? `0 0 6px 1px ${seg.color}` : undefined,
                    }}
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
          {compactSegments.map((seg, idx) => {
            const isLast = idx === compactSegments.length - 1;
            return (
              <Fragment key={`compact-line-wrap-${seg.user._id}`}>
                {isLast && compactGapPct > 0 && (
                  <div
                    className="h-full bg-transparent shrink-0"
                    style={{ width: `${compactGapPct}%` }}
                    title={`Remaining unfilled: ${formatMMK(diff)}`}
                  />
                )}
                <div
                  className={`h-full transition-[width] duration-200 ease-out ${
                    !isLast ? 'border-r border-[var(--bg-deep)]' : ''
                  } ${totalAmount <= 0 ? 'opacity-55' : ''}`}
                  style={{
                    width: `${seg.widthPct}%`,
                    backgroundColor: seg.color,
                    boxShadow: seg.isPinned ? `0 0 6px ${seg.color}99` : undefined,
                  }}
                />
              </Fragment>
            );
          })}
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
                Drag ◇ ({formatNumber(rulerStep)} MMK step) • Click number to set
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
                          title={
                            seg.isPinned
                              ? `${seg.user?.name} (pinned) — click to change amount`
                              : `Click to set ${seg.user?.name}'s amount`
                          }
                          className={`px-1.5 py-0.5 rounded text-[10px] font-black whitespace-nowrap transition border shadow-2xs ${
                            isDragging
                              ? 'scale-105 bg-[var(--bg-surface)]'
                              : 'bg-[var(--bg-surface)]/95 hover:bg-[var(--bg-elevated)]'
                          }`}
                          style={{
                            color: seg.color,
                            borderColor: seg.isPinned ? seg.color : `${seg.color}55`,
                            boxShadow: seg.isPinned
                              ? `0 0 10px -1px ${seg.color}80, 0 0 2px 0 ${seg.color}66`
                              : undefined,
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
                      onKeyDown={(e) => handleDiamondKeyDown(e, idx)}
                      onClick={() => {
                        if (isLast) openInlineEdit(idx);
                      }}
                      title={
                        isLast
                          ? `Click to set ${seg.user?.name}'s amount (Arrow keys: ±${formatNumber(rulerStep)} MMK)`
                          : `Drag or use arrow keys (±${formatNumber(rulerStep)} MMK) • Click to set ${seg.user?.name}'s amount`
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
                        backgroundColor:
                          isDragging || seg.isPinned ? seg.color : 'var(--bg-surface)',
                        boxShadow: seg.isPinned
                          ? `0 0 9px 1px ${seg.color}99, 0 0 0 2px var(--bg-surface) inset`
                          : isDragging
                          ? `0 0 8px 1px ${seg.color}88`
                          : undefined,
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
              {/* Colored Liquid Segments (last user stays anchored right when unfilled gap exists) */}
              {segments.map((seg, idx) => {
                const isLast = idx === segments.length - 1;
                return (
                  <Fragment key={`liquid-wrap-${seg.user._id}`}>
                    {isLast && gapPct > 0 && (
                      <div
                        className={`h-full relative shrink-0 transition-[width] ${
                          draggingIndex !== null ? 'duration-0' : 'duration-200 ease-out'
                        }`}
                        style={{
                          width: `${gapPct}%`,
                          backgroundImage:
                            'repeating-linear-gradient(-45deg, transparent, transparent 4px, rgba(245, 158, 11, 0.14) 4px, rgba(245, 158, 11, 0.14) 8px)',
                        }}
                        title={`Remaining unfilled: ${formatMMK(diff)}`}
                      >
                        {idx > 0 && segments[idx - 1].widthPct > 0 && (
                          <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-white/45 pointer-events-none" />
                        )}
                        {seg.widthPct > 0 && (
                          <div className="absolute right-0 top-0 bottom-0 w-[2px] bg-white/45 pointer-events-none" />
                        )}
                      </div>
                    )}
                    <div
                      onClick={() => {
                        if (isCustom) openInlineEdit(idx);
                      }}
                      title={`${seg.user?.name}${seg.isPinned ? ' (pinned)' : ''}: ${formatMMK(seg.val)}`}
                      className={`h-full relative flex items-center justify-center overflow-hidden transition-[width] ${
                        draggingIndex !== null ? 'duration-0' : 'duration-200 ease-out'
                      } ${isCustom ? 'cursor-pointer' : ''} ${
                        idx < segments.length - 1 && !(gapPct > 0 && idx === segments.length - 2)
                          ? 'border-r border-white/25'
                          : ''
                      } ${isLast && gapPct > 0 && seg.widthPct > 0 ? 'border-l border-white/35' : ''}`}
                      style={{
                        width: `${seg.widthPct}%`,
                        background: `linear-gradient(180deg, ${seg.color}D9 0%, ${seg.color} 48%, ${seg.color}CC 100%)`,
                        boxShadow: seg.isPinned
                          ? `inset 0 1px 0 rgba(255,255,255,0.5), inset 0 -2px 4px rgba(0,0,0,0.2), inset 0 0 10px ${seg.color}66`
                          : 'inset 0 1px 0 rgba(255,255,255,0.35), inset 0 -2px 4px rgba(0,0,0,0.22)',
                      }}
                    >
                      {seg.widthPct >= 7 && (
                        <span className="text-[10px] font-black tracking-wide px-1.5 truncate text-[var(--on-accent)] relative z-10">
                          {seg.label}
                        </span>
                      )}
                    </div>
                  </Fragment>
                );
              })}

              {/* Ruler Tick Marks (Custom Mode) */}
              {isCustom && rulerTicks.length > 0 && (
                <div className="absolute inset-0 pointer-events-none z-10">
                  {rulerTicks.map((tick) => (
                    <div
                      key={`tick-${tick.value}`}
                      className={`absolute bottom-0 w-[1px] -translate-x-1/2 ${
                        tick.isMajor ? 'h-2.5' : 'h-1.5'
                      }`}
                      style={{
                        left: `${tick.pct}%`,
                        backgroundColor: 'var(--text-bright)',
                        opacity: tick.isMajor ? 0.38 : 0.22,
                      }}
                    />
                  ))}
                </div>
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
