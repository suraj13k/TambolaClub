import React from 'react';
import { Play, Pause, Shuffle, Flag } from 'lucide-react';
import { TAMBOLA_CALLS } from '../game/tambolaEngine';
import { RoomPhase, RoomSettings } from '../game/types';

interface CallerBoardProps {
  calledNumbers: number[];
  phase: RoomPhase;
  settings: RoomSettings;
  isHost: boolean;
  autoCountdown: number | null;
  compact?: boolean;
  onDrawNumber: () => void;
  onTogglePause: () => void;
  onToggleCallMode: () => void;
  onEndRound: () => void;
}

export const CallerBoard: React.FC<CallerBoardProps> = ({
  calledNumbers,
  phase,
  settings,
  isHost,
  autoCountdown,
  compact = false,
  onDrawNumber,
  onTogglePause,
  onToggleCallMode,
  onEndRound,
}) => {
  const calledSet = new Set(calledNumbers);
  const currentNumber = calledNumbers.length > 0 ? calledNumbers[calledNumbers.length - 1] : null;
  const recentHistory = calledNumbers.slice(0, -1).slice(-5).reverse();
  const remainingCount = 90 - calledNumbers.length;
  const isFinished = phase === 'ROUND_OVER' || remainingCount === 0;

  return (
    <section className="rounded-xl bg-[#0A2218]/95 border border-[#E2B14B]/22 p-4 sm:p-5 flex flex-col gap-4">
      {/* Current Coin Stage + Host Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="flex items-center gap-4 min-w-0">
          {/* Brass & Ivory Drawn Coin */}
          <div
            key={currentNumber ?? 'empty'}
            className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full shrink-0 flex items-center justify-center border-2 shadow-lg select-none ${
              currentNumber !== null
                ? 'animate-coin-pop bg-gradient-to-br from-[#F7DC94] via-[#DFA230] to-[#A66F14] border-[#FCE6AC] text-[#1A1207]'
                : 'bg-[#061710] border-white/15 text-[#6D8B7C]'
            }`}
            aria-live="polite"
            aria-atomic="true"
          >
            <span className="font-mono-tabular text-3xl sm:text-4xl font-bold leading-none">
              {currentNumber !== null ? currentNumber : '—'}
            </span>
          </div>

          <div className="min-w-0">
            <div className="text-xs text-[#A3BCB0] tabular-nums">
              {currentNumber !== null
                ? `Call ${calledNumbers.length} of 90 · ${remainingCount} left`
                : 'Ready to draw first number'}
            </div>
            <div className="font-display text-lg sm:text-xl font-bold text-[#FAF6EE] truncate mt-0.5">
              {currentNumber !== null
                ? settings.showNicknames
                  ? TAMBOLA_CALLS[currentNumber]
                  : `Number ${currentNumber}`
                : isHost
                  ? 'Press Draw to Begin'
                  : 'Waiting for Host'}
            </div>

            {/* Recent Numbers Trail (clean unboxed text) */}
            <div className="mt-1.5 flex items-center gap-2 text-xs text-[#9BB6A8]">
              <span>Recent:</span>
              {recentHistory.length > 0 ? (
                <span className="font-mono-tabular text-[#D7E3DC] tracking-wide">
                  {recentHistory.join(' · ')}
                </span>
              ) : (
                <span className="text-[#6B877A]">None yet</span>
              )}
            </div>
          </div>
        </div>

        {/* Host Action Cluster */}
        {isHost && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isFinished}
              onClick={onDrawNumber}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3E] disabled:opacity-45 disabled:cursor-not-allowed text-[#17120A] font-semibold text-sm py-2.5 px-4 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D588]"
            >
              <Shuffle className="w-4 h-4" />
              <span>{currentNumber === null ? 'Draw First' : 'Draw Next'}</span>
            </button>

            <button
              type="button"
              disabled={isFinished}
              onClick={settings.callMode === 'auto' ? onTogglePause : onToggleCallMode}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#133828] hover:bg-[#1B4A36] disabled:opacity-45 border border-white/15 text-[#FAF6EE] font-medium text-xs py-2.5 px-3.5 transition-colors whitespace-nowrap"
              title={
                settings.callMode === 'auto'
                  ? phase === 'PAUSED'
                    ? 'Resume Auto-Call'
                    : 'Pause Auto-Call'
                  : 'Switch to Auto-Call'
              }
            >
              {settings.callMode === 'auto' && phase === 'PLAYING' ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-[#E2B14B]" />
                  <span className="tabular-nums">
                    Auto {autoCountdown !== null ? `(${autoCountdown}s)` : ''}
                  </span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-[#E2B14B]" />
                  <span>
                    {settings.callMode === 'auto' ? 'Resume Auto' : 'Auto-Call'}
                  </span>
                </>
              )}
            </button>

            {phase !== 'ROUND_OVER' && calledNumbers.length > 0 && (
              <button
                type="button"
                onClick={onEndRound}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2A1B14] hover:bg-[#3C251B] border border-white/12 text-[#E5C5B5] font-medium text-xs py-2.5 px-3 transition-colors whitespace-nowrap"
                title="End current round and open winners summary"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>End Round</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 1-90 Master Caller Grid (9 rows x 10 cols) */}
      <div>
        <div className="flex items-center justify-between mb-2 text-xs text-[#9BB6A8]">
          <span className="font-medium text-[#C8D8CE]">1–90 Caller Board</span>
          <span className="tabular-nums">
            {calledNumbers.length} called · {remainingCount} remaining
          </span>
        </div>

        <div
          className={`grid grid-cols-10 ${compact ? 'gap-1' : 'gap-1 sm:gap-1.5'}`}
          role="grid"
          aria-label="Tambola 1 to 90 caller board"
        >
          {Array.from({ length: 90 }, (_, idx) => {
            const num = idx + 1;
            const isCalled = calledSet.has(num);
            const isLatest = currentNumber === num;

            return (
              <div
                key={num}
                role="gridcell"
                className={`aspect-square flex items-center justify-center rounded-md font-mono-tabular font-semibold select-none transition-transform duration-150 ${
                  compact ? 'text-xs' : 'text-xs sm:text-sm'
                } ${
                  isLatest
                    ? 'bg-[#D99B26] text-[#17120A] ring-2 ring-[#FCE6AC] scale-105 z-10 shadow-md'
                    : isCalled
                      ? 'bg-[#1D543D] text-[#FAF6EE] border border-[#E2B14B]/45'
                      : 'bg-[#061610] text-[#5B7A6C] border border-white/6'
                }`}
              >
                {num}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
