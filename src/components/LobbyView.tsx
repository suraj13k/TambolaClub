import React, { useState } from 'react';
import {
  Check,
  Copy,
  Play,
  Share2,
  Users,
  Trophy,
  Volume2,
  VolumeX,
  BookOpen,
  LogOut,
  Wifi,
  WifiOff,
  RefreshCw,
  DollarSign,
  Minus,
  Plus,
  Scale,
  Maximize2,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import feltTexture from '../assets/images/tambola_felt_texture_1798061530718.jpg';
import {
  buildBalancedPrizePercentages,
  calculateCurrentPot,
  calculatePrizePayouts,
  formatCurrency,
  formatCurrencyExact,
  getAllocatedPercentageSum,
  getPlayerTicketCountForLobby,
  PRIZE_CATALOG,
  PRIZE_MAP,
} from '../game/tambolaEngine';
import { buildInviteUrl, ConnectionStatus } from '../game/peerSync';
import { PrizeId, RoomSettings, RoomState } from '../game/types';
import { InviteQrModal } from './InviteQrModal';
import { TambolaLogo } from './TambolaLogo';

interface LobbyViewProps {
  roomState: RoomState;
  isHost: boolean;
  localPlayerId: string;
  connectionStatus: ConnectionStatus;
  connectionDetail: string;
  muted: boolean;
  onToggleMute: () => void;
  onOpenRules: () => void;
  onOpenSeries: () => void;
  onUpdateSettings: (partial: Partial<RoomSettings>) => void;
  onUpdatePlayerTickets: (playerId: string, count: number) => void;
  onStartRound: () => void;
  onLeaveRoom: () => void;
  onReconnect?: () => void;
}

const PRICE_PRESETS = [0, 1, 2, 5, 10, 20];

export const LobbyView: React.FC<LobbyViewProps> = ({
  roomState,
  isHost,
  localPlayerId,
  connectionStatus,
  connectionDetail,
  muted,
  onToggleMute,
  onOpenRules,
  onOpenSeries,
  onUpdateSettings,
  onUpdatePlayerTickets,
  onStartRound,
  onLeaveRoom,
  onReconnect,
}) => {
  const [copiedType, setCopiedType] = useState<'link' | 'code' | null>(null);
  const [feltFailed, setFeltFailed] = useState(false);
  const [qrExpanded, setQrExpanded] = useState(false);

  const inviteUrl = buildInviteUrl(roomState.roomCode);
  const connectedCount = roomState.players.filter((p) => p.connected).length;

  const { totalTickets, totalPot } = calculateCurrentPot(roomState);
  const orderedEnabledPrizes = [...roomState.settings.enabledPrizes].sort(
    (a, b) => (PRIZE_MAP[a]?.order ?? 99) - (PRIZE_MAP[b]?.order ?? 99),
  );
  const allocatedPct = getAllocatedPercentageSum(
    orderedEnabledPrizes,
    roomState.settings.prizePercentages,
  );
  const payouts = calculatePrizePayouts(
    totalPot,
    orderedEnabledPrizes,
    roomState.settings.prizePercentages,
  );

  const copyText = async (text: string, type: 'link' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({
          title: `Join my Tambola Club room (${roomState.roomCode})`,
          text: `Join our live Tambola game! Room Code: ${roomState.roomCode}`,
          url: inviteUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    copyText(inviteUrl, 'link');
  };

  const togglePrize = (prizeId: PrizeId) => {
    if (!isHost) return;
    const current = roomState.settings.enabledPrizes;
    const exists = current.includes(prizeId);
    if (exists && current.length <= 1) return;
    const nextEnabled = exists ? current.filter((id) => id !== prizeId) : [...current, prizeId];
    onUpdateSettings({
      enabledPrizes: nextEnabled,
      prizePercentages: buildBalancedPrizePercentages(nextEnabled),
    });
  };

  const handlePercentageChange = (prizeId: PrizeId, rawVal: string) => {
    if (!isHost) return;
    const parsed = rawVal === '' ? 0 : Math.max(0, Math.min(100, Number(rawVal)));
    if (Number.isNaN(parsed)) return;
    onUpdateSettings({
      prizePercentages: {
        ...roomState.settings.prizePercentages,
        [prizeId]: parsed,
      },
    });
  };

  const handleAutoBalance = () => {
    if (!isHost) return;
    onUpdateSettings({
      prizePercentages: buildBalancedPrizePercentages(roomState.settings.enabledPrizes),
    });
  };

  const handleTicketPriceInput = (raw: string) => {
    if (!isHost) return;
    if (raw === '') {
      onUpdateSettings({ ticketPrice: 0 });
      return;
    }
    const val = Math.max(0, Math.min(10000, Number(raw)));
    if (!Number.isNaN(val)) {
      onUpdateSettings({ ticketPrice: val });
    }
  };

  const corePrizes = PRIZE_CATALOG.filter((p) => p.category === 'core');
  const bonusPrizes = PRIZE_CATALOG.filter((p) => p.category === 'bonus');
  const pctIsExact = Math.abs(allocatedPct - 100) < 0.01;

  return (
    <div className="relative min-h-screen w-full bg-[#082419] text-[#F4EFE4] flex flex-col">
      {/* Subtle Felt Surface */}
      <div className="fixed inset-0 z-0 pointer-events-none select-none">
        {!feltFailed && (
          <img
            src={feltTexture}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setFeltFailed(true)}
            className="h-full w-full object-cover opacity-35"
          />
        )}
        <div className="absolute inset-0 bg-[#072016]/65" />
      </div>

      {/* Single-row Compact Game Shell Header */}
      <header className="relative z-10 flex items-center justify-between gap-4 px-5 sm:px-8 py-3.5 bg-[#061A12]/90 border-b border-[#E2B14B]/20">
        <TambolaLogo size="compact" />

        <div className="hidden md:flex items-center gap-2.5 text-xs text-[#C8D8CE]">
          <span className="font-mono-tabular font-semibold text-[#F6D588]">
            Room {roomState.roomCode}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">Round {roomState.roundNumber}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {connectedCount} {connectedCount === 1 ? 'Player' : 'Players'}
          </span>
          {roomState.settings.ticketPrice > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-[#7FE6B7]">
                Pot {formatCurrencyExact(totalPot)}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5 text-[#B4D8C5]">
            {connectionStatus === 'connected' ? (
              <Wifi className="w-3.5 h-3.5 text-[#34D399]" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-[#F59E0B]" />
            )}
            <span>{connectionDetail || (isHost ? 'Hosting' : 'Connected')}</span>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {roomState.seriesHistory.length > 0 && (
            <button
              type="button"
              onClick={onOpenSeries}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#F6D588] bg-[#133526] border border-[#E2B14B]/30 hover:bg-[#194431] transition-colors whitespace-nowrap"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Series ({roomState.seriesHistory.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#D7E3DC] hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#E2B14B]" />
            <span className="hidden sm:inline">Rules</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="p-2 rounded-lg text-[#D7E3DC] hover:text-white hover:bg-white/10 transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#E2B14B]" />}
          </button>
          <button
            type="button"
            onClick={onLeaveRoom}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#F3B7AE] hover:text-white hover:bg-[#4A1A17]/70 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Leave</span>
          </button>
        </div>
      </header>

      {/* Main Lobby Content */}
      <main className="relative z-10 flex-1 w-full max-w-[1260px] mx-auto px-5 sm:px-8 py-6 sm:py-8">
        {connectionStatus === 'error' && onReconnect && (
          <div className="mb-6 rounded-xl bg-[#4A1A17] border border-[#E06455]/45 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-[#FFE2DD]">{connectionDetail}</span>
            <button
              type="button"
              onClick={onReconnect}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#D99B26] text-[#17120A] text-xs font-semibold hover:bg-[#E7AD3E] transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reconnect
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Invite Link + Players Roster (with per-player ticket buy-in) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Share Room Panel */}
            <section className="rounded-xl bg-[#0B261B]/95 border border-[#E2B14B]/25 p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#FAF6EE]">
                    Invite Players
                  </h2>
                  <p className="text-xs text-[#A9C2B5] mt-1">
                    Anyone opening this link joins Room{' '}
                    <span className="font-mono-tabular text-[#F6D588]">{roomState.roomCode}</span>{' '}
                    directly.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(roomState.roomCode, 'code')}
                  className="font-mono-tabular text-base font-bold tracking-widest text-[#F6D588] bg-[#061710] border border-[#E2B14B]/35 rounded-lg px-3 py-1.5 hover:border-[#E2B14B] transition-colors whitespace-nowrap"
                  title="Copy room code"
                >
                  {copiedType === 'code' ? 'COPIED' : roomState.roomCode}
                </button>
              </div>

              {isHost && (
                <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl bg-[#071A12] border border-white/10 p-4">
                  <button
                    type="button"
                    onClick={() => setQrExpanded(true)}
                    className="group relative rounded-lg bg-white p-2.5 shadow-md shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B14B]"
                    title="Click to enlarge QR code"
                    aria-label="Enlarge room invite QR code"
                  >
                    <QRCodeSVG
                      value={inviteUrl}
                      size={132}
                      bgColor="#FFFFFF"
                      fgColor="#0A2218"
                      level="M"
                      includeMargin={false}
                    />
                  </button>
                  <div className="space-y-2 text-center sm:text-left min-w-0">
                    <div className="text-sm font-semibold text-[#FAF6EE]">
                      Scan to Join Room
                    </div>
                    <p className="text-xs text-[#A9C2B5] leading-relaxed">
                      Players can point their phone camera at this QR code to jump straight into
                      Room <span className="font-mono-tabular text-[#F6D588]">{roomState.roomCode}</span>.
                    </p>
                    <button
                      type="button"
                      onClick={() => setQrExpanded(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F6D588] hover:text-white transition-colors"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Enlarge QR Code</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="rounded-lg bg-[#061710] border border-white/10 px-3.5 py-2.5 text-xs font-mono text-[#C8D8CE] truncate select-all">
                {inviteUrl}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => copyText(inviteUrl, 'link')}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3E] text-[#17120A] font-semibold text-sm py-2.5 px-4 transition-colors whitespace-nowrap"
                >
                  {copiedType === 'link' ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Join Link</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#123627] hover:bg-[#194734] border border-white/15 text-[#FAF6EE] font-medium text-sm py-2.5 px-4 transition-colors whitespace-nowrap"
                >
                  <Share2 className="w-4 h-4 text-[#E2B14B]" />
                  <span>Share</span>
                </button>
              </div>
            </section>

            <InviteQrModal
              open={qrExpanded}
              roomCode={roomState.roomCode}
              inviteUrl={inviteUrl}
              onClose={() => setQrExpanded(false)}
            />

            {/* Players Roster with Per-Player Tickets & Buy-In */}
            <section className="rounded-xl bg-[#0B261B]/95 border border-white/12 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#FAF6EE] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#E2B14B]" />
                  <span>Players &amp; Buy-Ins</span>
                </h2>
                <span className="text-xs text-[#A9C2B5] tabular-nums">
                  {totalTickets} {totalTickets === 1 ? 'ticket' : 'tickets'} ·{' '}
                  <strong className="font-mono-tabular text-[#7FE6B7]">
                    {formatCurrencyExact(totalPot)}
                  </strong>
                </span>
              </div>

              <div className="divide-y divide-white/8">
                {roomState.players.map((player) => {
                  const isYou = player.id === localPlayerId;
                  const ticketCount = getPlayerTicketCountForLobby(player, roomState.settings);
                  const buyIn = ticketCount * (roomState.settings.ticketPrice || 0);
                  const callerOnly = player.isHost && !roomState.settings.hostPlays;

                  return (
                    <div
                      key={player.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-[#FAF6EE] truncate">{player.name}</span>
                          <span className="text-xs text-[#9BB6A8] whitespace-nowrap">
                            {player.isHost ? 'Host' : 'Player'}
                            {isYou ? ' · You' : ''}
                          </span>
                        </div>
                        <div className="text-xs text-[#8FA99C] mt-0.5 flex items-center gap-1.5">
                          <span
                            className={
                              player.connected ? 'text-[#5CE1A6]' : 'text-[#E5A952]'
                            }
                          >
                            {player.connected ? 'Online' : 'Reconnecting'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular text-[#D7E3DC]">
                            {callerOnly
                              ? 'Caller only ($0)'
                              : `${ticketCount} ${ticketCount === 1 ? 'ticket' : 'tickets'}${
                                  roomState.settings.ticketPrice > 0
                                    ? ` (${formatCurrencyExact(buyIn)})`
                                    : ''
                                }`}
                          </span>
                        </div>
                      </div>

                      {isHost && !callerOnly && (
                        <div className="inline-flex items-center gap-1 shrink-0 rounded-lg bg-[#061710] border border-white/10 p-0.5">
                          <button
                            type="button"
                            disabled={ticketCount <= 1}
                            onClick={() => onUpdatePlayerTickets(player.id, ticketCount - 1)}
                            aria-label={`Decrease tickets for ${player.name}`}
                            className="p-1.5 rounded text-[#C8D8CE] hover:text-white hover:bg-white/10 disabled:opacity-35 transition-colors"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-5 text-center font-mono-tabular text-xs font-semibold text-[#FAF6EE]">
                            {ticketCount}
                          </span>
                          <button
                            type="button"
                            disabled={ticketCount >= 6}
                            onClick={() => onUpdatePlayerTickets(player.id, ticketCount + 1)}
                            aria-label={`Increase tickets for ${player.name}`}
                            className="p-1.5 rounded text-[#C8D8CE] hover:text-white hover:bg-white/10 disabled:opacity-35 transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {isHost && (
                <p className="text-[11px] text-[#8FA99C]">
                  Tip: Use the − / + stepper next to any player if they want to buy extra tickets
                  for this round.
                </p>
              )}
            </section>
          </div>

          {/* Right Column: Game Configuration, Ticket Pricing & Prize Splits */}
          <div className="lg:col-span-7 space-y-6">
            <section className="rounded-xl bg-[#0B261B]/95 border border-white/12 p-5 sm:p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#FAF6EE]">
                    Round {roomState.roundNumber} Configuration
                  </h2>
                  <p className="text-xs text-[#A9C2B5] mt-0.5">
                    {isHost
                      ? 'Set ticket price, winning prize splits, and caller rules before dealing.'
                      : `Configured by ${roomState.hostName}. Tickets deal automatically when the round starts.`}
                  </p>
                </div>
                <span className="text-xs text-[#F6D588] tabular-nums">
                  {roomState.settings.enabledPrizes.length} Prizes Active
                </span>
              </div>

              {/* Ticket Price & Collected Pot Calculator */}
              <div className="rounded-xl bg-[#071A12] border border-[#E2B14B]/22 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-[#E2B14B]" />
                    <span className="text-sm font-semibold text-[#FAF6EE]">
                      Ticket Price &amp; Prize Pool
                    </span>
                  </div>
                  <div className="text-xs text-[#C8D8CE] font-mono-tabular">
                    Collected Pot:{' '}
                    <strong className="text-sm text-[#7FE6B7]">
                      {formatCurrencyExact(totalPot)}
                    </strong>{' '}
                    <span className="text-[#8FA99C]">
                      ({totalTickets} × {formatCurrency(roomState.settings.ticketPrice)})
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative w-28 shrink-0">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-[#9BB6A8]">
                      $
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      step="0.5"
                      disabled={!isHost}
                      aria-label="Ticket price in dollars"
                      value={roomState.settings.ticketPrice}
                      onChange={(e) => handleTicketPriceInput(e.target.value)}
                      className="w-full rounded-lg bg-[#05120D] border border-white/15 pl-7 pr-2.5 py-2 text-sm font-mono-tabular font-semibold text-[#FAF6EE] focus:outline-none focus:border-[#E2B14B] disabled:opacity-75"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {PRICE_PRESETS.map((amt) => {
                      const active = roomState.settings.ticketPrice === amt;
                      return (
                        <button
                          key={amt}
                          type="button"
                          disabled={!isHost}
                          onClick={() => onUpdateSettings({ ticketPrice: amt })}
                          className={`px-2.5 py-1.5 rounded-md text-xs font-mono-tabular font-semibold transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#D99B26] text-[#17120A]'
                              : 'bg-[#0C291E] text-[#B8CEC2] hover:text-white border border-white/10'
                          } ${!isHost ? 'cursor-default' : ''}`}
                        >
                          {amt === 0 ? 'Free' : `$${amt}`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Prize Breakdown & Editable % Split */}
                <div className="pt-3 border-t border-white/10 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#C8D8CE]">
                      Category Payouts (% of Collected Pot)
                    </span>
                    <div className="flex items-center gap-3">
                      <span
                        className={`font-mono-tabular font-semibold ${
                          pctIsExact
                            ? 'text-[#7FE6B7]'
                            : allocatedPct > 100
                              ? 'text-[#F89D91]'
                              : 'text-[#F6D588]'
                        }`}
                      >
                        {allocatedPct}% allocated
                        {!pctIsExact
                          ? allocatedPct > 100
                            ? ' (over 100%)'
                            : ` (${100 - allocatedPct}% unallocated)`
                          : ''}
                      </span>
                      {isHost && !pctIsExact && (
                        <button
                          type="button"
                          onClick={handleAutoBalance}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#F6D588] hover:text-white underline underline-offset-2"
                        >
                          <Scale className="w-3 h-3" />
                          <span>Auto-Balance 100%</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {orderedEnabledPrizes.map((prizeId) => {
                      const def = PRIZE_MAP[prizeId];
                      const pct = roomState.settings.prizePercentages[prizeId] ?? 0;
                      const dollarAmount = payouts[prizeId] ?? 0;

                      return (
                        <div
                          key={prizeId}
                          className="flex items-center justify-between gap-2 rounded-lg bg-[#05130D] border border-white/10 px-3 py-2"
                        >
                          <span className="text-xs font-medium text-[#FAF6EE] truncate">
                            {def.name}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            {isHost ? (
                              <div className="relative w-16">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  step={1}
                                  aria-label={`${def.name} percentage`}
                                  value={pct}
                                  onChange={(e) => handlePercentageChange(prizeId, e.target.value)}
                                  className="w-full rounded bg-[#0A2218] border border-white/15 pl-2 pr-5 py-1 text-xs font-mono-tabular text-right text-[#FAF6EE] focus:outline-none focus:border-[#E2B14B]"
                                />
                                <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-[#8FA99C]">
                                  %
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs font-mono-tabular text-[#A9C2B5]">
                                {pct}%
                              </span>
                            )}
                            <span className="w-16 text-right font-mono-tabular text-xs font-semibold text-[#7FE6B7]">
                              {formatCurrencyExact(dollarAmount)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Core Winning Categories */}
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-[#C8D8CE]">Core Winning Categories</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {corePrizes.map((prize) => {
                    const active = roomState.settings.enabledPrizes.includes(prize.id);
                    return (
                      <button
                        key={prize.id}
                        type="button"
                        disabled={!isHost}
                        onClick={() => togglePrize(prize.id)}
                        className={`text-left rounded-lg px-3.5 py-2.5 border transition-colors ${
                          active
                            ? 'bg-[#174330] border-[#E2B14B]/70 text-[#FAF6EE]'
                            : 'bg-[#071A12] border-white/10 text-[#8EA89A] hover:border-white/25'
                        } ${!isHost ? 'cursor-default' : 'cursor-pointer'}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold">{prize.name}</span>
                          {active && <Check className="w-3.5 h-3.5 text-[#E2B14B] shrink-0" />}
                        </div>
                        <div className="text-[11px] text-[#A9C2B5] mt-0.5 line-clamp-1">
                          {prize.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bonus Patterns */}
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-[#C8D8CE]">
                  Optional Bonus Patterns
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {bonusPrizes.map((prize) => {
                    const active = roomState.settings.enabledPrizes.includes(prize.id);
                    return (
                      <button
                        key={prize.id}
                        type="button"
                        disabled={!isHost}
                        onClick={() => togglePrize(prize.id)}
                        title={prize.description}
                        className={`text-left rounded-lg px-3 py-2 border text-xs font-medium transition-colors flex items-center justify-between gap-1.5 ${
                          active
                            ? 'bg-[#174330] border-[#E2B14B]/65 text-[#FAF6EE]'
                            : 'bg-[#071A12] border-white/10 text-[#8EA89A] hover:border-white/25'
                        } ${!isHost ? 'cursor-default' : 'cursor-pointer'}`}
                      >
                        <span className="truncate">{prize.name}</span>
                        {active && <Check className="w-3.5 h-3.5 text-[#E2B14B] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="h-px bg-white/10" />

              {/* Rule Controls Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Default Tickets per player */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#C8D8CE]">Default Tickets / Player</span>
                    <span className="text-[#9BB6A8]">
                      {roomState.settings.ticketsPerPlayer === 6
                        ? 'Full 1–90 Strip'
                        : 'Unique numbers'}
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-1 p-1 rounded-lg bg-[#061710] border border-white/10">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <button
                        key={n}
                        type="button"
                        disabled={!isHost}
                        onClick={() => onUpdateSettings({ ticketsPerPlayer: n })}
                        className={`py-1.5 rounded-md text-xs font-mono-tabular font-semibold transition-colors ${
                          roomState.settings.ticketsPerPlayer === n
                            ? 'bg-[#D99B26] text-[#17120A]'
                            : 'text-[#A9C2B5] hover:text-white'
                        } ${!isHost ? 'cursor-default' : ''}`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Call Mode */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#C8D8CE]">Number Drawing</span>
                    {roomState.settings.callMode === 'auto' && (
                      <span className="text-[#F6D588] tabular-nums">
                        Every {roomState.settings.autoCallSeconds}s
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#061710] border border-white/10">
                      <button
                        type="button"
                        disabled={!isHost}
                        onClick={() => onUpdateSettings({ callMode: 'manual' })}
                        className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${
                          roomState.settings.callMode === 'manual'
                            ? 'bg-[#D99B26] text-[#17120A]'
                            : 'text-[#A9C2B5] hover:text-white'
                        }`}
                      >
                        Manual
                      </button>
                      <button
                        type="button"
                        disabled={!isHost}
                        onClick={() => onUpdateSettings({ callMode: 'auto' })}
                        className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${
                          roomState.settings.callMode === 'auto'
                            ? 'bg-[#D99B26] text-[#17120A]'
                            : 'text-[#A9C2B5] hover:text-white'
                        }`}
                      >
                        Auto-Call
                      </button>
                    </div>
                    {roomState.settings.callMode === 'auto' && (
                      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#061710] border border-white/10">
                        {[4, 6, 8, 10].map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            disabled={!isHost}
                            onClick={() => onUpdateSettings({ autoCallSeconds: sec })}
                            className={`px-2 py-1.5 rounded text-xs font-mono-tabular font-semibold transition-colors ${
                              roomState.settings.autoCallSeconds === sec
                                ? 'bg-[#1B4C36] text-[#F6D588]'
                                : 'text-[#8FA99C] hover:text-white'
                            }`}
                          >
                            {sec}s
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bogey Rule */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#C8D8CE]">
                    Bogey (False Claim) Rule
                  </div>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#061710] border border-white/10">
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ bogeyRule: 'friendly' })}
                      className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        roomState.settings.bogeyRule === 'friendly'
                          ? 'bg-[#D99B26] text-[#17120A]'
                          : 'text-[#A9C2B5] hover:text-white'
                      }`}
                    >
                      Friendly Warn
                    </button>
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ bogeyRule: 'strict' })}
                      className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        roomState.settings.bogeyRule === 'strict'
                          ? 'bg-[#D99B26] text-[#17120A]'
                          : 'text-[#A9C2B5] hover:text-white'
                      }`}
                    >
                      Strict Disqualify
                    </button>
                  </div>
                </div>

                {/* Ticket Marking Rule */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#C8D8CE]">Ticket Dabbing Mode</div>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#061710] border border-white/10">
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ markMode: 'guided' })}
                      className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        roomState.settings.markMode === 'guided'
                          ? 'bg-[#D99B26] text-[#17120A]'
                          : 'text-[#A9C2B5] hover:text-white'
                      }`}
                    >
                      Called Only
                    </button>
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ markMode: 'free' })}
                      className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        roomState.settings.markMode === 'free'
                          ? 'bg-[#D99B26] text-[#17120A]'
                          : 'text-[#A9C2B5] hover:text-white'
                      }`}
                    >
                      Free Stamp
                    </button>
                  </div>
                </div>

                {/* Host Participation */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#C8D8CE]">Host Role</div>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#061710] border border-white/10">
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ hostPlays: true })}
                      className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        roomState.settings.hostPlays
                          ? 'bg-[#D99B26] text-[#17120A]'
                          : 'text-[#A9C2B5] hover:text-white'
                      }`}
                    >
                      Caller &amp; Player
                    </button>
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ hostPlays: false })}
                      className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        !roomState.settings.hostPlays
                          ? 'bg-[#D99B26] text-[#17120A]'
                          : 'text-[#A9C2B5] hover:text-white'
                      }`}
                    >
                      Caller Only
                    </button>
                  </div>
                </div>

                {/* Highlight Called on Ticket */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#C8D8CE]">
                    Highlight Called on Ticket
                  </div>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#061710] border border-white/10">
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ highlightCalledOnTicket: false })}
                      className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        !roomState.settings.highlightCalledOnTicket
                          ? 'bg-[#D99B26] text-[#17120A]'
                          : 'text-[#A9C2B5] hover:text-white'
                      }`}
                    >
                      Off
                    </button>
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ highlightCalledOnTicket: true })}
                      className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        roomState.settings.highlightCalledOnTicket
                          ? 'bg-[#D99B26] text-[#17120A]'
                          : 'text-[#A9C2B5] hover:text-white'
                      }`}
                    >
                      Highlight On
                    </button>
                  </div>
                </div>

                {/* Voice Announcements */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#C8D8CE]">
                    Voice Caller &amp; Rhymes
                  </div>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#061710] border border-white/10">
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ voiceAnnouncements: true })}
                      className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        roomState.settings.voiceAnnouncements
                          ? 'bg-[#D99B26] text-[#17120A]'
                          : 'text-[#A9C2B5] hover:text-white'
                      }`}
                    >
                      Voice On
                    </button>
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ voiceAnnouncements: false })}
                      className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        !roomState.settings.voiceAnnouncements
                          ? 'bg-[#D99B26] text-[#17120A]'
                          : 'text-[#A9C2B5] hover:text-white'
                      }`}
                    >
                      Silent Board
                    </button>
                  </div>
                </div>
              </div>

              {/* Start Action Footer */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-white/10">
                <div className="text-xs text-[#A9C2B5]">
                  {isHost
                    ? 'Payouts adjust automatically if late joiners buy tickets mid-round.'
                    : `Waiting for ${roomState.hostName} to deal tickets and start Round ${roomState.roundNumber}…`}
                </div>
                {isHost && (
                  <button
                    type="button"
                    onClick={onStartRound}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3E] text-[#17120A] font-semibold text-sm py-3 px-6 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D588]"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Deal Tickets &amp; Start Round {roomState.roundNumber}</span>
                  </button>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};
