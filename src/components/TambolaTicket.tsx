import React from 'react';
import { Award, Ban } from 'lucide-react';
import { evaluatePrizeOnTicket, PRIZE_MAP } from '../game/tambolaEngine';
import { ClaimRecord, MarkMode, PrizeId, Ticket } from '../game/types';

interface TambolaTicketProps {
  ticket: Ticket;
  ticketIndex: number;
  markedNumbers: Set<number>;
  calledNumbers: number[];
  enabledPrizes: PrizeId[];
  claims: ClaimRecord[];
  markMode: MarkMode;
  highlightCalledOnTicket: boolean;
  roundOver: boolean;
  onToggleCell: (ticketId: string, num: number) => void;
  onClaimPrize: (ticketId: string, prizeId: PrizeId) => void;
}

export const TambolaTicket: React.FC<TambolaTicketProps> = ({
  ticket,
  ticketIndex,
  markedNumbers,
  calledNumbers,
  enabledPrizes,
  claims,
  markMode,
  highlightCalledOnTicket,
  roundOver,
  onToggleCell,
  onClaimPrize,
}) => {
  const calledSet = new Set(calledNumbers);
  const latestCalled = calledNumbers.length > 0 ? calledNumbers[calledNumbers.length - 1] : null;

  // Determine which unclaimed prizes can be claimed from this ticket
  const unclaimedPrizes = enabledPrizes
    .filter((prizeId) => !claims.some((c) => c.prizeId === prizeId))
    .sort((a, b) => (PRIZE_MAP[a]?.order ?? 99) - (PRIZE_MAP[b]?.order ?? 99));

  // Count how many numbers on this ticket have been stamped
  let stampedCount = 0;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 9; c++) {
      const val = ticket.grid[r][c];
      if (val !== null && markedNumbers.has(val)) {
        stampedCount += 1;
      }
    }
  }

  return (
    <article
      className={`rounded-xl bg-[#FAF6EE] text-[#17202A] border shadow-md overflow-hidden ${
        ticket.bogey ? 'border-[#C83E2B]/70 opacity-80' : 'border-[#D9CEBC]'
      }`}
    >
      {/* Ticket Header Strip */}
      <div className="px-4 py-2.5 bg-[#F1E9DA] border-b border-[#DDD2BE] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-display font-bold text-sm text-[#17202A]">
            Ticket {ticketIndex + 1}
          </span>
          <span aria-hidden="true" className="text-[#8B7E6A]">
            ·
          </span>
          <span className="font-mono-tabular text-[#5C5346]">{ticket.serial}</span>
          <span aria-hidden="true" className="text-[#8B7E6A]">
            ·
          </span>
          <span className="tabular-nums text-[#4E463B]">{stampedCount}/15 stamped</span>
        </div>

        {ticket.bogey && (
          <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#B42D1C]">
            <Ban className="w-3.5 h-3.5" />
            <span>Bogey — Disqualified</span>
          </div>
        )}
      </div>

      {/* 3x9 Classic Paper Tambola Grid */}
      <div className="p-2.5 sm:p-3.5">
        <div
          className="grid grid-cols-9 border border-[#C6B8A0] rounded-lg overflow-hidden bg-[#EFE8DA]"
          role="grid"
          aria-label={`Tambola Ticket ${ticketIndex + 1}`}
        >
          {ticket.grid.map((row, rIdx) =>
            row.map((num, cIdx) => {
              const borderClasses = `${rIdx < 2 ? 'border-b border-[#D5C9B4]' : ''} ${
                cIdx < 8 ? 'border-r border-[#D5C9B4]' : ''
              }`;

              if (num === null) {
                return (
                  <div
                    key={`${rIdx}-${cIdx}`}
                    role="gridcell"
                    aria-hidden="true"
                    className={`min-h-[44px] sm:min-h-[52px] bg-[#EFE8DA]/80 ${borderClasses}`}
                  />
                );
              }

              const isMarked = markedNumbers.has(num);
              const isCalled = calledSet.has(num);
              const showHighlight = highlightCalledOnTicket && latestCalled === num && !isMarked;
              const canClick =
                !ticket.bogey && !roundOver && (markMode === 'free' || isCalled || isMarked);

              return (
                <button
                  key={`${rIdx}-${cIdx}`}
                  type="button"
                  disabled={!canClick}
                  onClick={() => onToggleCell(ticket.id, num)}
                  aria-pressed={isMarked}
                  aria-label={`Number ${num}${isMarked ? ', stamped' : ''}`}
                  className={`relative min-h-[44px] sm:min-h-[52px] flex items-center justify-center font-mono-tabular text-base sm:text-lg font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D99B26] ${borderClasses} ${
                    isMarked
                      ? 'bg-[#FFFDF9] text-[#9E2A1C]'
                      : showHighlight
                        ? 'bg-[#FDF1CF] text-[#17202A]'
                        : 'bg-[#FFFDF9] text-[#17202A]'
                  } ${
                    canClick
                      ? 'cursor-pointer hover:bg-[#F7EFE0]'
                      : 'cursor-default'
                  }`}
                >
                  <span className="relative z-10">{num}</span>

                  {/* Optional highlight ring when host enables Highlight Called on Ticket */}
                  {showHighlight && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-1 rounded-md border-2 border-[#D99B26] pointer-events-none"
                    />
                  )}

                  {/* Vermilion Ink Stamp Circle when dabbed */}
                  {isMarked && (
                    <span
                      aria-hidden="true"
                      className="animate-stamp-ink absolute inset-1 sm:inset-1.5 rounded-full border-[2.5px] border-[#C83E2B] bg-[#C83E2B]/14 pointer-events-none"
                    />
                  )}
                </button>
              );
            }),
          )}
        </div>
      </div>

      {/* Per-Ticket Claim Action Bar */}
      {!ticket.bogey && !roundOver && unclaimedPrizes.length > 0 && (
        <div className="px-3.5 pb-3 pt-1 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-[#6B6153] mr-1">Claim:</span>
          {unclaimedPrizes.map((prizeId) => {
            const def = PRIZE_MAP[prizeId];
            const evalResult = evaluatePrizeOnTicket(prizeId, ticket, calledSet, claims);
            const isReady = evalResult.valid;

            return (
              <button
                key={prizeId}
                type="button"
                onClick={() => onClaimPrize(ticket.id, prizeId)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B26] ${
                  isReady
                    ? 'bg-[#126B45] text-white hover:bg-[#0E5637] shadow-sm'
                    : 'bg-[#EBE3D3] text-[#4E4539] hover:bg-[#DFD4BF]'
                }`}
                title={`${def.name}: ${def.description}`}
              >
                {isReady && <Award className="w-3.5 h-3.5 text-[#F7DC94]" />}
                <span>{def.shortLabel}</span>
              </button>
            );
          })}
        </div>
      )}
    </article>
  );
};
