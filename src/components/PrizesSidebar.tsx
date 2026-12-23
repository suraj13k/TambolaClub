import React, { useState } from 'react';
import { Award, Check, Copy, Share2, Trophy, Users } from 'lucide-react';
import {
  calculateCurrentPot,
  calculatePrizePayouts,
  computeRoundFinancialLedger,
  formatCurrencyExact,
  formatSignedCurrency,
  formatRoundShareMessage,
  PRIZE_MAP,
} from '../game/tambolaEngine';
import { RoomState } from '../game/types';

interface PrizesSidebarProps {
  roomState: RoomState;
  isHost: boolean;
  localPlayerId: string;
  onOpenWinnersModal: () => void;
}

export const PrizesSidebar: React.FC<PrizesSidebarProps> = ({
  roomState,
  isHost,
  localPlayerId,
  onOpenWinnersModal,
}) => {
  const [copiedQuick, setCopiedQuick] = useState(false);

  const orderedPrizes = [...roomState.settings.enabledPrizes].sort(
    (a, b) => (PRIZE_MAP[a]?.order ?? 99) - (PRIZE_MAP[b]?.order ?? 99),
  );

  const { totalPot, buyIns } = calculateCurrentPot(roomState);
  const payouts = calculatePrizePayouts(
    totalPot,
    orderedPrizes,
    roomState.settings.prizePercentages,
  );
  const hasMoney = totalPot > 0;

  const roundLedger = computeRoundFinancialLedger({
    buyIns,
    claims: roomState.claims,
    payouts,
  });

  const claimedCount = roomState.claims.length;
  const totalPrizes = orderedPrizes.length;

  const handleQuickCopyWinners = async () => {
    const text = formatRoundShareMessage({ roomState });
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedQuick(true);
    setTimeout(() => setCopiedQuick(false), 2000);
  };

  return (
    <aside className="space-y-4">
      {/* Live Prizes & Pot Panel */}
      <section className="rounded-xl bg-[#0A2218]/95 border border-[#E2B14B]/22 p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[#FAF6EE] flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#E2B14B]" />
            <span>Round {roomState.roundNumber} Prizes</span>
          </h2>
          <span className="text-xs text-[#A9C2B5] tabular-nums">
            {hasMoney ? (
              <>
                <span className="font-mono-tabular font-semibold text-[#7FE6B7]">
                  {formatCurrencyExact(totalPot)}
                </span>
                {' · '}
              </>
            ) : null}
            {claimedCount}/{totalPrizes}
          </span>
        </div>

        <div className="divide-y divide-white/8">
          {orderedPrizes.map((prizeId) => {
            const def = PRIZE_MAP[prizeId];
            const claim = roomState.claims.find((c) => c.prizeId === prizeId);
            const payout = payouts[prizeId] ?? claim?.payoutAmount ?? 0;

            return (
              <div key={prizeId} className="py-2.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#FAF6EE] flex items-center gap-1.5">
                    {claim && <Award className="w-3.5 h-3.5 text-[#E2B14B] shrink-0" />}
                    <span className="truncate">{def.name}</span>
                  </div>
                  {claim ? (
                    <div className="text-xs text-[#7FE6B7] mt-0.5 truncate">
                      {claim.playerName} · won at{' '}
                      <span className="font-mono-tabular">#{claim.winningNumber}</span>
                    </div>
                  ) : (
                    <div className="text-xs text-[#8AA597] mt-0.5">Open</div>
                  )}
                </div>

                <div className="text-right shrink-0">
                  {hasMoney && (
                    <div
                      className={`text-xs font-mono-tabular font-semibold ${
                        claim ? 'text-[#7FE6B7]' : 'text-[#F6D588]'
                      }`}
                    >
                      {formatCurrencyExact(payout)}
                    </div>
                  )}
                  {claim && (
                    <div className="text-[11px] font-mono-tabular text-[#9BB6A8]">
                      Call {claim.calledCount}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Shareable Winner & Ledger Controls */}
        <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleQuickCopyWinners}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#143B2A] hover:bg-[#1B4C36] border border-[#E2B14B]/30 text-[#F6E4B8] text-xs font-semibold py-2 px-3 transition-colors whitespace-nowrap"
          >
            {copiedQuick ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#5CE1A6]" />
                <span>Summary Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#E2B14B]" />
                <span>Copy Summary</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenWinnersModal}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#071911] hover:bg-[#102E21] border border-white/15 text-[#D7E3DC] text-xs font-medium py-2 px-3 transition-colors whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5 text-[#E2B14B]" />
            <span>Ledger</span>
          </button>
        </div>
      </section>

      {/* Compact Connected Players & Live Round Balance */}
      <section className="rounded-xl bg-[#0A2218]/95 border border-white/12 p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <h3 className="font-semibold text-[#C8D8CE] flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#E2B14B]" />
            <span>Players {hasMoney ? '· Round Net' : ''}</span>
          </h3>
          <span className="text-[#9BB6A8] tabular-nums">
            {roomState.players.filter((p) => p.connected).length} online
          </span>
        </div>

        <div className="space-y-1.5">
          {roomState.players.map((p) => {
            const winsThisRound = roomState.claims.filter((c) => c.playerId === p.id).length;
            const ledgerEntry = roundLedger.find(
              (e) => e.playerName.trim().toLowerCase() === p.name.trim().toLowerCase(),
            );

            return (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 text-xs py-1 text-[#D7E3DC]"
              >
                <span className="truncate">
                  {p.name}
                  {p.id === localPlayerId ? ' (You)' : ''}
                  {p.isHost && !isHost ? ' · Host' : ''}
                </span>
                {hasMoney && ledgerEntry ? (
                  <span
                    className={`shrink-0 font-mono-tabular font-semibold ${
                      ledgerEntry.net > 0.005
                        ? 'text-[#7FE6B7]'
                        : ledgerEntry.net < -0.005
                          ? 'text-[#F3B7AE]'
                          : 'text-[#9BB6A8]'
                    }`}
                  >
                    {formatSignedCurrency(ledgerEntry.net)}
                  </span>
                ) : (
                  <span className="shrink-0 tabular-nums text-[#9BB6A8]">
                    {winsThisRound > 0
                      ? `${winsThisRound} win${winsThisRound === 1 ? '' : 's'}`
                      : p.connected
                        ? 'Online'
                        : 'Offline'}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </aside>
  );
};
