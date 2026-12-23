import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Copy,
  DollarSign,
  Play,
  RotateCcw,
  Share2,
  Trophy,
  X,
} from 'lucide-react';
import {
  calculateCurrentPot,
  calculatePrizePayouts,
  computeRoundFinancialLedger,
  computeSeriesFinancialLedger,
  computeSuggestedSettlements,
  formatCurrency,
  formatCurrencyExact,
  formatFullSeriesShareMessage,
  formatRoundShareMessage,
  formatSignedCurrency,
  PRIZE_MAP,
} from '../game/tambolaEngine';
import { RoomState } from '../game/types';

interface WinnersAndSeriesModalProps {
  open: boolean;
  roomState: RoomState;
  isHost: boolean;
  isRoundOverBanner: boolean;
  onClose: () => void;
  onNextRound: () => void;
  onResetSeries: () => void;
}

export const WinnersAndSeriesModal: React.FC<WinnersAndSeriesModalProps> = ({
  open,
  roomState,
  isHost,
  isRoundOverBanner,
  onClose,
  onNextRound,
  onResetSeries,
}) => {
  const [activeTab, setActiveTab] = useState<'round' | 'series'>('round');
  const [copiedWhich, setCopiedWhich] = useState<'round' | 'series' | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const { totalTickets, totalPot, buyIns } = calculateCurrentPot(roomState);
  const orderedPrizes = [...roomState.settings.enabledPrizes].sort(
    (a, b) => (PRIZE_MAP[a]?.order ?? 99) - (PRIZE_MAP[b]?.order ?? 99),
  );
  const payouts = calculatePrizePayouts(
    totalPot,
    orderedPrizes,
    roomState.settings.prizePercentages,
  );
  const hasRoundMoney = totalPot > 0;

  const roundLedger = computeRoundFinancialLedger({
    buyIns,
    claims: roomState.claims,
    payouts,
  });

  const includeCurrentInSeries =
    roomState.phase !== 'LOBBY' &&
    (roomState.claims.length > 0 || roomState.calledNumbers.length > 0);

  const seriesLedger = computeSeriesFinancialLedger(roomState.seriesHistory, {
    roundNumber: roomState.roundNumber,
    buyIns,
    claims: roomState.claims,
    payouts,
    includeIfActive: includeCurrentInSeries,
  });

  const hasSeriesMoney = seriesLedger.totalSeriesPot > 0;
  const seriesSettlements = hasSeriesMoney
    ? computeSuggestedSettlements(seriesLedger.entries)
    : [];

  const roundMessage = formatRoundShareMessage({ roomState });
  const seriesMessage = formatFullSeriesShareMessage({ roomState });

  const copySummary = async (text: string, which: 'round' | 'series') => {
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
    setCopiedWhich(which);
    setTimeout(() => setCopiedWhich(null), 2200);
  };

  const nativeShare = async (text: string, title: string, which: 'round' | 'series') => {
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({ title, text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    copySummary(text, which);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="winners-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-slide w-full max-w-2xl max-h-[88vh] flex flex-col rounded-xl bg-[#0B241A] border border-[#E2B14B]/30 text-[#F4EFE4] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4 bg-[#081C14]">
          <div>
            <h2 id="winners-modal-title" className="font-display text-2xl font-bold text-[#FAF6EE]">
              {isRoundOverBanner
                ? `Round ${roomState.roundNumber} Complete`
                : 'Winners, Payouts & Series Ledger'}
            </h2>
            <p className="text-xs text-[#A9C2B5] mt-0.5 tabular-nums">
              Room {roomState.roomCode} · Round {roomState.roundNumber}
              {hasRoundMoney
                ? ` · Pot ${formatCurrencyExact(totalPot)} (${totalTickets} × ${formatCurrency(roomState.settings.ticketPrice)})`
                : ` · ${roomState.calledNumbers.length}/90 Numbers Called`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close winners dialog"
            className="p-2 rounded-lg text-[#C8D8CE] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tab Switcher */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#061610] border border-white/10">
            <button
              type="button"
              onClick={() => setActiveTab('round')}
              className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'round'
                  ? 'bg-[#D99B26] text-[#17120A]'
                  : 'text-[#A9C2B5] hover:text-white'
              }`}
            >
              Round {roomState.roundNumber} Winners &amp; Balance
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('series')}
              className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'series'
                  ? 'bg-[#D99B26] text-[#17120A]'
                  : 'text-[#A9C2B5] hover:text-white'
              }`}
            >
              Cumulative Series ({seriesLedger.gamesCount})
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {activeTab === 'round' ? (
            <>
              {/* Category Winners & Payouts Table */}
              <div className="rounded-lg bg-[#071A12] border border-white/10 divide-y divide-white/8">
                {orderedPrizes.map((prizeId) => {
                  const def = PRIZE_MAP[prizeId];
                  const claim = roomState.claims.find((c) => c.prizeId === prizeId);
                  const amount = payouts[prizeId] ?? claim?.payoutAmount ?? 0;

                  return (
                    <div
                      key={prizeId}
                      className="px-4 py-3 flex items-center justify-between gap-4 text-sm"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Award
                          className={`w-4 h-4 shrink-0 ${
                            claim ? 'text-[#E2B14B]' : 'text-[#4B6B5C]'
                          }`}
                        />
                        <div className="min-w-0">
                          <span className="font-semibold text-[#FAF6EE]">{def.name}</span>
                          {hasRoundMoney && (
                            <span className="ml-2 text-xs font-mono-tabular text-[#F6D588]">
                              {formatCurrencyExact(amount)}
                            </span>
                          )}
                        </div>
                      </div>
                      {claim ? (
                        <div className="text-right">
                          <div className="font-semibold text-[#7FE6B7]">{claim.playerName}</div>
                          <div className="text-xs text-[#9BB6A8] font-mono-tabular">
                            Won at #{claim.winningNumber} · Call {claim.calledCount}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-[#7D9B8D]">Unclaimed</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Per-Round Financial Settlement Table */}
              {hasRoundMoney && roundLedger.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <h3 className="font-display text-base font-bold text-[#F6D588] flex items-center gap-1.5">
                      <DollarSign className="w-4 h-4" />
                      <span>Round {roomState.roundNumber} Settlement</span>
                    </h3>
                    <span className="text-[#9BB6A8] font-mono-tabular">
                      Total Pot: {formatCurrencyExact(totalPot)}
                    </span>
                  </div>

                  <div className="rounded-lg bg-[#071A12] border border-white/10 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/10 text-[#9BB6A8]">
                          <th className="px-3.5 py-2.5 font-medium">Player</th>
                          <th className="px-3 py-2.5 font-medium text-right">Bought</th>
                          <th className="px-3 py-2.5 font-medium text-right">Won</th>
                          <th className="px-3.5 py-2.5 font-medium text-right">Net Balance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/8">
                        {roundLedger.map((entry) => {
                          const isPositive = entry.net > 0.005;
                          const isNegative = entry.net < -0.005;
                          return (
                            <tr key={entry.playerName}>
                              <td className="px-3.5 py-2.5">
                                <div className="font-semibold text-[#FAF6EE]">
                                  {entry.playerName}
                                </div>
                                <div className="text-[11px] text-[#8FA99C] tabular-nums">
                                  {entry.ticketsBought}{' '}
                                  {entry.ticketsBought === 1 ? 'ticket' : 'tickets'}
                                </div>
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono-tabular text-[#D7E3DC]">
                                {formatCurrencyExact(entry.totalBuyIn)}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono-tabular text-[#FAF6EE]">
                                {formatCurrencyExact(entry.totalWon)}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono-tabular font-semibold">
                                <span
                                  className={
                                    isPositive
                                      ? 'text-[#7FE6B7]'
                                      : isNegative
                                        ? 'text-[#F3B7AE]'
                                        : 'text-[#A9C2B5]'
                                  }
                                >
                                  {formatSignedCurrency(entry.net)}
                                </span>
                                <span className="ml-1.5 text-[11px] font-normal text-[#9BB6A8]">
                                  {isPositive ? 'Receive' : isNegative ? 'Owes' : 'Even'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Shareable Round Message Box */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#C8D8CE]">
                    Shareable Winners &amp; Settlement Message
                  </span>
                  <span className="text-xs text-[#8FA99C]">
                    Ready for WhatsApp, Slack, or chat
                  </span>
                </div>
                <pre className="rounded-lg bg-[#05130D] border border-white/10 p-4 text-xs font-mono text-[#DCE8E0] whitespace-pre-wrap leading-relaxed select-all">
                  {roundMessage}
                </pre>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => copySummary(roundMessage, 'round')}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3E] text-[#17120A] font-semibold text-xs py-2.5 px-4 transition-colors whitespace-nowrap"
                  >
                    {copiedWhich === 'round' ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Copied to Clipboard</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy Round Summary</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      nativeShare(
                        roundMessage,
                        `Tambola Round ${roomState.roundNumber} Winners`,
                        'round',
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-lg bg-[#143B2A] hover:bg-[#1C4E38] border border-white/15 text-[#FAF6EE] font-medium text-xs py-2.5 px-4 transition-colors whitespace-nowrap"
                  >
                    <Share2 className="w-4 h-4 text-[#E2B14B]" />
                    <span>Share Message</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Cumulative Series Money & Standings Ledger */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-[#F6D588] flex items-center gap-2">
                    <Trophy className="w-4 h-4" />
                    <span>
                      Cumulative Series Ledger ({seriesLedger.gamesCount}{' '}
                      {seriesLedger.gamesCount === 1 ? 'Game' : 'Games'})
                    </span>
                  </h3>
                  <div className="flex items-center gap-3 text-xs">
                    {hasSeriesMoney && (
                      <span className="font-mono-tabular text-[#7FE6B7]">
                        Total Pot: {formatCurrencyExact(seriesLedger.totalSeriesPot)}
                      </span>
                    )}
                    {isHost && roomState.seriesHistory.length > 0 && (
                      <button
                        type="button"
                        onClick={onResetSeries}
                        className="inline-flex items-center gap-1 text-xs text-[#E8A59C] hover:text-white transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset Series</span>
                      </button>
                    )}
                  </div>
                </div>

                {seriesLedger.entries.length === 0 ? (
                  <div className="rounded-lg bg-[#071A12] border border-white/10 px-4 py-6 text-center text-sm text-[#9BB6A8]">
                    No games recorded yet. Ticket buy-ins, prize winnings, and net balances will
                    accumulate here across every round you play in this room.
                  </div>
                ) : hasSeriesMoney ? (
                  <div className="rounded-lg bg-[#071A12] border border-white/10 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/10 text-[#9BB6A8]">
                          <th className="px-3.5 py-2.5 font-medium">Player</th>
                          <th className="px-3 py-2.5 font-medium text-right">Bought</th>
                          <th className="px-3 py-2.5 font-medium text-right">Won</th>
                          <th className="px-3.5 py-2.5 font-medium text-right">Cumulative Net</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/8">
                        {seriesLedger.entries.map((entry, idx) => {
                          const isPositive = entry.net > 0.005;
                          const isNegative = entry.net < -0.005;
                          return (
                            <tr key={entry.playerName}>
                              <td className="px-3.5 py-2.5">
                                <div className="font-semibold text-[#FAF6EE]">
                                  <span className="font-mono-tabular text-[#E2B14B] mr-1.5">
                                    {idx + 1}.
                                  </span>
                                  {entry.playerName}
                                </div>
                                <div className="text-[11px] text-[#8FA99C] tabular-nums">
                                  {entry.gamesPlayed} {entry.gamesPlayed === 1 ? 'game' : 'games'} ·{' '}
                                  {entry.ticketsBought} tickets · {entry.winCount}{' '}
                                  {entry.winCount === 1 ? 'win' : 'wins'}
                                </div>
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono-tabular text-[#D7E3DC]">
                                {formatCurrencyExact(entry.totalBuyIn)}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono-tabular text-[#FAF6EE]">
                                {formatCurrencyExact(entry.totalWon)}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono-tabular font-semibold">
                                <span
                                  className={
                                    isPositive
                                      ? 'text-[#7FE6B7]'
                                      : isNegative
                                        ? 'text-[#F3B7AE]'
                                        : 'text-[#A9C2B5]'
                                  }
                                >
                                  {formatSignedCurrency(entry.net)}
                                </span>
                                <span className="ml-1.5 text-[11px] font-normal text-[#9BB6A8]">
                                  {isPositive ? 'Receive' : isNegative ? 'Owes' : 'Even'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="rounded-lg bg-[#071A12] border border-white/10 divide-y divide-white/8">
                    {seriesLedger.entries.map((entry, idx) => (
                      <div
                        key={entry.playerName}
                        className="px-4 py-3 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono-tabular text-sm font-bold text-[#E2B14B] w-5">
                            {idx + 1}.
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#FAF6EE] truncate">
                              {entry.playerName}
                            </div>
                            <div className="text-xs text-[#9BB6A8] truncate">
                              {entry.prizes.join(' · ') || 'No prizes yet'}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-mono-tabular font-bold text-[#7FE6B7]">
                            {entry.winCount} {entry.winCount === 1 ? 'win' : 'wins'}
                          </div>
                          {entry.fullHouses > 0 && (
                            <div className="text-[11px] text-[#F6D588] tabular-nums">
                              {entry.fullHouses} Full House
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Suggested Minimal Peer-to-Peer Settlements */}
              {seriesSettlements.length > 0 && (
                <div className="rounded-lg bg-[#092117] border border-[#E2B14B]/25 p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-[#F6D588]">
                    Suggested Final Settlements
                  </div>
                  <div className="divide-y divide-white/8">
                    {seriesSettlements.map((t, idx) => (
                      <div
                        key={`${t.from}-${t.to}-${idx}`}
                        className="py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2 text-[#FAF6EE] min-w-0">
                          <span className="font-semibold text-[#F3B7AE] truncate">{t.from}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#8FA99C] shrink-0" />
                          <span className="font-semibold text-[#7FE6B7] truncate">{t.to}</span>
                        </div>
                        <span className="font-mono-tabular font-bold text-[#FAF6EE] shrink-0">
                          {formatCurrencyExact(t.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Share Full Series Message */}
              {seriesLedger.gamesCount > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-[#C8D8CE]">
                    Full Series Shareable Summary
                  </div>
                  <pre className="rounded-lg bg-[#05130D] border border-white/10 p-4 text-xs font-mono text-[#DCE8E0] whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto select-all">
                    {seriesMessage}
                  </pre>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => copySummary(seriesMessage, 'series')}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3E] text-[#17120A] font-semibold text-xs py-2.5 px-4 transition-colors whitespace-nowrap"
                    >
                      {copiedWhich === 'series' ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Series Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>Copy Full Series</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        nativeShare(
                          seriesMessage,
                          `Tambola Series Summary (Room ${roomState.roomCode})`,
                          'series',
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-lg bg-[#143B2A] hover:bg-[#1C4E38] border border-white/15 text-[#FAF6EE] font-medium text-xs py-2.5 px-4 transition-colors whitespace-nowrap"
                    >
                      <Share2 className="w-4 h-4 text-[#E2B14B]" />
                      <span>Share Series</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer CTA */}
        <div className="px-6 py-4 border-t border-white/10 bg-[#081C14] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[#C8D8CE] hover:text-white hover:bg-white/10 transition-colors"
          >
            Back to Table
          </button>

          {isHost && (
            <button
              type="button"
              onClick={onNextRound}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3E] text-[#17120A] font-semibold text-sm py-2.5 px-5 transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {roomState.phase === 'ROUND_OVER'
                  ? `Start Round ${roomState.roundNumber + 1}`
                  : `Deal New Round (${roomState.roundNumber + 1})`}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
