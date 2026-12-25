import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  LogOut,
  QrCode,
  RefreshCw,
  Settings2,
  Trophy,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import feltTexture from '../assets/images/tambola_felt_texture_1798061530718.jpg';
import { buildInviteUrl, ConnectionStatus } from '../game/peerSync';
import { TAMBOLA_CALLS } from '../game/tambolaEngine';
import { PrizeId, RoomState } from '../game/types';
import { CallerBoard } from './CallerBoard';
import { InviteQrModal } from './InviteQrModal';
import { PrizesSidebar } from './PrizesSidebar';
import { TambolaLogo } from './TambolaLogo';
import { TambolaTicket } from './TambolaTicket';

interface GameTableViewProps {
  roomState: RoomState;
  isHost: boolean;
  localPlayerId: string;
  markedByTicket: Record<string, Set<number>>;
  connectionStatus: ConnectionStatus;
  connectionDetail: string;
  autoCountdown: number | null;
  muted: boolean;
  feedbackBanner: { kind: 'win' | 'bogey' | 'info'; text: string } | null;
  onToggleMute: () => void;
  onOpenRules: () => void;
  onOpenWinnersModal: () => void;
  onDrawNumber: () => void;
  onTogglePause: () => void;
  onToggleCallMode: () => void;
  onEndRound: () => void;
  onReturnToLobby: () => void;
  onToggleCell: (ticketId: string, num: number) => void;
  onClaimPrize: (ticketId: string, prizeId: PrizeId) => void;
  onLeaveRoom: () => void;
  onReconnect?: () => void;
}

export const GameTableView: React.FC<GameTableViewProps> = ({
  roomState,
  isHost,
  localPlayerId,
  markedByTicket,
  connectionStatus,
  connectionDetail,
  autoCountdown,
  muted,
  feedbackBanner,
  onToggleMute,
  onOpenRules,
  onOpenWinnersModal,
  onDrawNumber,
  onTogglePause,
  onToggleCallMode,
  onEndRound,
  onReturnToLobby,
  onToggleCell,
  onClaimPrize,
  onLeaveRoom,
  onReconnect,
}) => {
  const [mobileTab, setMobileTab] = useState<'tickets' | 'board' | 'prizes'>('tickets');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [feltFailed, setFeltFailed] = useState(false);

  const inviteUrl = buildInviteUrl(roomState.roomCode);

  const localPlayer = roomState.players.find((p) => p.id === localPlayerId);
  const myTickets = localPlayer?.tickets ?? [];
  const hasTickets = myTickets.length > 0;
  const currentNumber =
    roomState.calledNumbers.length > 0
      ? roomState.calledNumbers[roomState.calledNumbers.length - 1]
      : null;
  const lastFourCalled = roomState.calledNumbers.slice(-4).reverse();

  const copyInviteLink = async () => {
    const url = buildInviteUrl(roomState.roomCode);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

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

      {/* Compact Single-Row Game HUD Header */}
      <header className="relative z-20 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-[#061A12]/92 border-b border-[#E2B14B]/20">
        <div className="flex items-center gap-4 min-w-0">
          <TambolaLogo size="compact" />
          <div className="hidden lg:flex items-center gap-2 text-xs text-[#C8D8CE]">
            <button
              type="button"
              onClick={copyInviteLink}
              className="inline-flex items-center gap-1.5 font-mono-tabular font-semibold text-[#F6D588] hover:text-white transition-colors whitespace-nowrap"
              title="Copy join link for this room"
            >
              <span>Room {roomState.roomCode}</span>
              {copiedInvite ? (
                <Check className="w-3.5 h-3.5 text-[#5CE1A6]" />
              ) : (
                <Copy className="w-3.5 h-3.5 opacity-80" />
              )}
            </button>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Round {roomState.roundNumber}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{roomState.calledNumbers.length}/90 Called</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#A9C2B5]">
              {connectionStatus === 'connected' ? (
                <Wifi className="w-3.5 h-3.5 text-[#34D399]" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-[#F59E0B]" />
              )}
              <span>{connectionStatus === 'connected' ? (isHost ? 'Hosting' : 'Synced') : connectionDetail}</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenWinnersModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#17120A] bg-[#D99B26] hover:bg-[#E7AD3E] transition-colors whitespace-nowrap"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Winners &amp; Share</span>
          </button>

          {isHost && (
            <>
              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#D7E3DC] hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap"
                title="Show room QR code for players to scan"
              >
                <QrCode className="w-3.5 h-3.5 text-[#E2B14B]" />
                <span className="hidden sm:inline">QR</span>
              </button>
              <button
                type="button"
                onClick={onReturnToLobby}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#D7E3DC] hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap"
                title="Return to Lobby to change rules or prizes"
              >
                <Settings2 className="w-3.5 h-3.5 text-[#E2B14B]" />
                <span>Lobby</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#D7E3DC] hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#E2B14B]" />
            <span className="hidden md:inline">Rules</span>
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
            aria-label="Leave room"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#F3B7AE] hover:text-white hover:bg-[#4A1A17]/70 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Leave</span>
          </button>
        </div>
      </header>

      {/* Reconnect Banner if Guest drops */}
      {connectionStatus === 'error' && onReconnect && (
        <div className="relative z-10 bg-[#4A1A17] border-b border-[#E06455]/45 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#FFE2DD]">{connectionDetail}</span>
          <button
            type="button"
            onClick={onReconnect}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#D99B26] text-[#17120A] text-xs font-semibold hover:bg-[#E7AD3E]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reconnect</span>
          </button>
        </div>
      )}

      {/* Non-blocking Live Win / Bogey Event Strip */}
      {feedbackBanner && (
        <div
          role="status"
          aria-live="polite"
          className={`relative z-10 px-5 py-2 text-center text-xs sm:text-sm font-medium border-b ${
            feedbackBanner.kind === 'win'
              ? 'bg-[#124B32] border-[#5CE1A6]/35 text-[#E8FFF4]'
              : feedbackBanner.kind === 'bogey'
                ? 'bg-[#541D18] border-[#E06455]/40 text-[#FFE1DC]'
                : 'bg-[#0F3123] border-[#E2B14B]/25 text-[#F6E4B8]'
          }`}
        >
          {feedbackBanner.text}
        </div>
      )}

      {/* Mobile Compact Last-Called Strip + Tab Switcher (< lg) */}
      <div className="relative z-10 lg:hidden px-4 pt-3 space-y-2.5">
        {hasTickets && mobileTab !== 'board' && (
          <div className="rounded-lg bg-[#0A2218]/95 border border-[#E2B14B]/25 px-3.5 py-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#F7DC94] to-[#B77C18] text-[#1A1207] font-mono-tabular font-bold text-lg flex items-center justify-center shrink-0">
                {currentNumber ?? '—'}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#FAF6EE] truncate">
                  {currentNumber !== null
                    ? roomState.settings.showNicknames
                      ? TAMBOLA_CALLS[currentNumber]
                      : `Number ${currentNumber}`
                    : 'Waiting for first draw'}
                </div>
                <div className="text-[11px] text-[#9BB6A8] tabular-nums">
                  Room {roomState.roomCode} · {roomState.calledNumbers.length}/90 called
                </div>
              </div>
            </div>
            {isHost && roomState.phase !== 'ROUND_OVER' && (
              <button
                type="button"
                onClick={onDrawNumber}
                className="px-3 py-1.5 rounded-md bg-[#D99B26] text-[#17120A] text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Draw
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#061710] border border-white/10">
          {hasTickets && (
            <button
              type="button"
              onClick={() => setMobileTab('tickets')}
              className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${
                mobileTab === 'tickets' ? 'bg-[#D99B26] text-[#17120A]' : 'text-[#A9C2B5]'
              }`}
            >
              Tickets ({myTickets.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileTab('board')}
            className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${
              mobileTab === 'board' || !hasTickets ? 'bg-[#D99B26] text-[#17120A]' : 'text-[#A9C2B5]'
            }`}
          >
            1–90 Board
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('prizes')}
            className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${
              mobileTab === 'prizes' ? 'bg-[#D99B26] text-[#17120A]' : 'text-[#A9C2B5]'
            }`}
          >
            Prizes ({roomState.claims.length})
          </button>
        </div>
      </div>

      {/* Main Play Workspace */}
      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-4 sm:py-5">
        {hasTickets ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Caller Board */}
            <div
              className={`lg:col-span-5 xl:col-span-4 ${
                mobileTab === 'board' ? 'block' : 'hidden lg:block'
              }`}
            >
              <CallerBoard
                calledNumbers={roomState.calledNumbers}
                phase={roomState.phase}
                settings={roomState.settings}
                isHost={isHost}
                autoCountdown={autoCountdown}
                compact
                onDrawNumber={onDrawNumber}
                onTogglePause={onTogglePause}
                onToggleCallMode={onToggleCallMode}
                onEndRound={onEndRound}
              />
            </div>

            {/* Center: Player Tickets */}
            <div
              className={`lg:col-span-7 xl:col-span-5 space-y-4 ${
                mobileTab === 'tickets' ? 'block' : 'hidden lg:block'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <h2 className="font-display text-lg font-bold text-[#FAF6EE]">
                  Your {myTickets.length === 1 ? 'Ticket' : `Tickets (${myTickets.length})`}
                </h2>
                <span className="text-xs text-[#A9C2B5]">
                  {roomState.settings.markMode === 'guided'
                    ? 'Tap called numbers to stamp'
                    : 'Tap any number to stamp · Verified on claim'}
                </span>
              </div>

              {/* Last 4 Called Numbers Strip */}
              <div
                className="rounded-xl bg-[#0A2218]/95 border border-[#E2B14B]/22 px-4 py-2.5 flex items-center justify-between gap-3"
                aria-label="Last 4 called numbers"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#C8D8CE]">Last 4 Called</div>
                  <div className="text-[11px] text-[#8FA99C] truncate">
                    {currentNumber !== null
                      ? roomState.settings.showNicknames
                        ? `Latest: ${TAMBOLA_CALLS[currentNumber]}`
                        : `Latest: #${currentNumber}`
                      : 'Waiting for host to draw'}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {[0, 1, 2, 3].map((slotIdx) => {
                    const num = lastFourCalled[slotIdx];
                    const isNewest = slotIdx === 0 && num !== undefined;
                    return (
                      <div
                        key={slotIdx}
                        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-mono-tabular text-sm sm:text-base font-bold select-none ${
                          isNewest
                            ? 'bg-gradient-to-br from-[#F7DC94] via-[#DFA230] to-[#A66F14] text-[#1A1207] ring-2 ring-[#FCE6AC]/80 shadow-sm'
                            : num !== undefined
                              ? 'bg-[#174330] text-[#FAF6EE] border border-[#E2B14B]/40'
                              : 'bg-[#061610] text-[#4E6C5E] border border-white/10'
                        }`}
                        title={
                          num !== undefined
                            ? slotIdx === 0
                              ? `Latest called: ${num}`
                              : `Called ${slotIdx + 1} ago: ${num}`
                            : 'Not drawn yet'
                        }
                      >
                        {num !== undefined ? num : '—'}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4">
                {myTickets.map((ticket, index) => (
                  <TambolaTicket
                    key={ticket.id}
                    ticket={ticket}
                    ticketIndex={index}
                    markedNumbers={markedByTicket[ticket.id] ?? new Set<number>()}
                    calledNumbers={roomState.calledNumbers}
                    enabledPrizes={roomState.settings.enabledPrizes}
                    claims={roomState.claims}
                    markMode={roomState.settings.markMode}
                    highlightCalledOnTicket={roomState.settings.highlightCalledOnTicket}
                    roundOver={roomState.phase === 'ROUND_OVER'}
                    onToggleCell={onToggleCell}
                    onClaimPrize={onClaimPrize}
                  />
                ))}
              </div>
            </div>

            {/* Right: Prizes & Winners Sidebar */}
            <div
              className={`lg:col-span-12 xl:col-span-3 ${
                mobileTab === 'prizes' ? 'block' : 'hidden lg:block'
              }`}
            >
              <PrizesSidebar
                roomState={roomState}
                isHost={isHost}
                localPlayerId={localPlayerId}
                onOpenWinnersModal={onOpenWinnersModal}
              />
            </div>
          </div>
        ) : (
          /* Caller-Only Host Layout (Expanded Board + Prizes) */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start max-w-[1260px] mx-auto">
            <div
              className={`lg:col-span-8 ${
                mobileTab === 'prizes' ? 'hidden lg:block' : 'block'
              }`}
            >
              <CallerBoard
                calledNumbers={roomState.calledNumbers}
                phase={roomState.phase}
                settings={roomState.settings}
                isHost={isHost}
                autoCountdown={autoCountdown}
                onDrawNumber={onDrawNumber}
                onTogglePause={onTogglePause}
                onToggleCallMode={onToggleCallMode}
                onEndRound={onEndRound}
              />
            </div>
            <div
              className={`lg:col-span-4 ${
                mobileTab === 'prizes' ? 'block' : 'hidden lg:block'
              }`}
            >
              <PrizesSidebar
                roomState={roomState}
                isHost={isHost}
                localPlayerId={localPlayerId}
                onOpenWinnersModal={onOpenWinnersModal}
              />
            </div>
          </div>
        )}
      </main>

      <InviteQrModal
        open={qrModalOpen}
        roomCode={roomState.roomCode}
        inviteUrl={inviteUrl}
        onClose={() => setQrModalOpen(false)}
      />
    </div>
  );
};
