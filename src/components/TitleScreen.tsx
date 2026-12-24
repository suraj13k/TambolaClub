import React, { useEffect, useState } from 'react';
import { BookOpen, Users, Volume2, VolumeX, ArrowRight, Sparkles, RotateCcw } from 'lucide-react';
import tableBackdrop from '../assets/images/tambola_table_backdrop_1798061529753.jpg';
import { RoomState } from '../game/types';
import { TambolaLogo } from './TambolaLogo';

interface TitleScreenProps {
  initialName: string;
  initialJoinCode: string | null;
  recoverableHostRoom: RoomState | null;
  connecting: boolean;
  errorMessage: string | null;
  muted: boolean;
  onToggleMute: () => void;
  onOpenRules: () => void;
  onHostRoom: (hostName: string) => void;
  onJoinRoom: (roomCode: string, playerName: string) => void;
  onResumeHostRoom: () => void;
  onDismissRecoverable: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  initialName,
  initialJoinCode,
  recoverableHostRoom,
  connecting,
  errorMessage,
  muted,
  onToggleMute,
  onOpenRules,
  onHostRoom,
  onJoinRoom,
  onResumeHostRoom,
  onDismissRecoverable,
}) => {
  const [mode, setMode] = useState<'host' | 'join'>(initialJoinCode ? 'join' : 'host');
  const [playerName, setPlayerName] = useState(initialName);
  const [roomCode, setRoomCode] = useState(initialJoinCode || '');
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    if (initialJoinCode) {
      setMode('join');
      setRoomCode(initialJoinCode);
    }
  }, [initialJoinCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = playerName.trim() || (mode === 'host' ? 'Host' : 'Player');
    if (mode === 'host') {
      onHostRoom(trimmedName);
    } else {
      const cleanCode = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (cleanCode.length < 4) return;
      onJoinRoom(cleanCode, trimmedName);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#071D14] text-[#F4EFE4] flex flex-col justify-between">
      {/* Parlor Table Key-Art Backdrop */}
      <div className="absolute inset-0 z-0 pointer-events-none select-none bg-gradient-to-br from-[#0A2E1F] via-[#071D14] to-[#1A100B]">
        {!imgFailed && (
          <img
            src={tableBackdrop}
            alt="Emerald felt Tambola parlor table with antique brass tumbler cage and wooden number tokens"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-right opacity-85"
          />
        )}
        {/* Measured contrast scrim preserving the brass cage on the right while keeping left typography crisp */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#061811]/95 via-[#071D14]/82 to-[#071D14]/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#05140E]/90 via-transparent to-[#05140E]/55" />
      </div>

      {/* Minimal Floating Utility Controls (No website navbar) */}
      <div className="relative z-10 flex items-center justify-end gap-3 px-6 sm:px-10 pt-6">
        <button
          type="button"
          onClick={onOpenRules}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-[#E5DFD2] bg-[#0B261B]/85 border border-[#E2B14B]/25 hover:border-[#E2B14B]/55 hover:text-white transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B14B]"
        >
          <BookOpen className="w-4 h-4 text-[#E2B14B]" />
          Game Rules
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#E5DFD2] bg-[#0B261B]/85 border border-white/15 hover:border-white/35 hover:text-white transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B14B]"
        >
          {muted ? <VolumeX className="w-4 h-4 text-[#C8D8CE]" /> : <Volume2 className="w-4 h-4 text-[#E2B14B]" />}
          <span>{muted ? 'Muted' : 'Audio On'}</span>
        </button>
      </div>

      {/* Hero Centerpiece & Entry Panel */}
      <main className="relative z-10 flex-1 flex items-center px-6 sm:px-10 lg:px-16 py-8">
        <div className="w-full max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 xl:col-span-5 space-y-7">
            <div className="space-y-4">
              <TambolaLogo size="hero" />
              <p className="text-base text-[#D3E0D8] max-w-md leading-relaxed">
                Host a live 90-ball Tambola table directly from your browser. Share one invite
                link, deal authentic 3×9 tickets, verify claims in real time, and share round and
                series winners.
              </p>
            </div>

            {/* Accidental Host Refresh Recovery Banner */}
            {recoverableHostRoom && (
              <div className="rounded-xl bg-[#123828]/95 border border-[#E2B14B]/45 p-4 max-w-md space-y-3 shadow-lg">
                <div className="text-xs text-[#F6E4B8] leading-relaxed">
                  Unfinished hosted room{' '}
                  <strong className="font-mono-tabular text-white">
                    {recoverableHostRoom.roomCode}
                  </strong>{' '}
                  found (Round {recoverableHostRoom.roundNumber} ·{' '}
                  {recoverableHostRoom.calledNumbers.length}/90 called). Resume to let players
                  reconnect without losing progress.
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onResumeHostRoom}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3E] text-[#17120A] font-semibold text-xs py-2 px-3.5 transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Resume Hosting {recoverableHostRoom.roomCode}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDismissRecoverable}
                    className="px-3 py-2 rounded-lg text-xs font-medium text-[#C8D8CE] hover:text-white hover:bg-white/10 transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {/* Single-Elevation Room Entry Panel */}
            <div className="rounded-xl bg-[#0A2218]/92 border border-[#E2B14B]/25 p-5 sm:p-6 shadow-2xl max-w-md">
              {/* Interactive Segmented Mode Selector */}
              <div
                className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#061710] border border-white/10 mb-5"
                role="tablist"
                aria-label="Room mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'host'}
                  onClick={() => setMode('host')}
                  className={`py-2 px-3 rounded-md text-sm font-semibold transition-colors whitespace-nowrap ${
                    mode === 'host'
                      ? 'bg-[#D99B26] text-[#17120A]'
                      : 'text-[#B5C9BE] hover:text-white'
                  }`}
                >
                  Host a Room
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'join'}
                  onClick={() => setMode('join')}
                  className={`py-2 px-3 rounded-md text-sm font-semibold transition-colors whitespace-nowrap ${
                    mode === 'join'
                      ? 'bg-[#D99B26] text-[#17120A]'
                      : 'text-[#B5C9BE] hover:text-white'
                  }`}
                >
                  Join a Room
                </button>
              </div>

              {initialJoinCode && mode === 'join' && (
                <div className="mb-4 rounded-lg bg-[#143B2A] border border-[#E2B14B]/30 px-3.5 py-2.5 text-xs text-[#F6E4B8] flex items-center gap-2">
                  <Users className="w-4 h-4 shrink-0 text-[#E2B14B]" />
                  <span>
                    Invited to room <strong className="font-mono-tabular text-white">{initialJoinCode}</strong>. Enter your name below to join the table.
                  </span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="player-name-input"
                    className="block text-xs font-medium text-[#C2D4CA] mb-1.5"
                  >
                    Your Name
                  </label>
                  <input
                    id="player-name-input"
                    type="text"
                    maxLength={24}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder={mode === 'host' ? 'e.g. Suraj (Host)' : 'e.g. Priya'}
                    autoComplete="nickname"
                    className="w-full rounded-lg bg-[#061710] border border-white/15 px-3.5 py-2.5 text-sm text-[#FAF6EE] placeholder:text-[#6B877A] focus:outline-none focus:border-[#E2B14B] focus:ring-1 focus:ring-[#E2B14B]"
                  />
                </div>

                {mode === 'join' && (
                  <div>
                    <label
                      htmlFor="room-code-input"
                      className="block text-xs font-medium text-[#C2D4CA] mb-1.5"
                    >
                      Room Code
                    </label>
                    <input
                      id="room-code-input"
                      type="text"
                      maxLength={8}
                      value={roomCode}
                      onChange={(e) =>
                        setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                      }
                      placeholder="6-character code (e.g. K7M4P9)"
                      className="w-full rounded-lg bg-[#061710] border border-white/15 px-3.5 py-2.5 text-sm font-mono-tabular tracking-widest uppercase text-[#FAF6EE] placeholder:text-[#6B877A] placeholder:tracking-normal placeholder:normal-case focus:outline-none focus:border-[#E2B14B] focus:ring-1 focus:ring-[#E2B14B]"
                    />
                  </div>
                )}

                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-lg bg-[#4A1A17] border border-[#E06455]/45 px-3.5 py-2.5 text-xs text-[#FFD6D0]"
                  >
                    {errorMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={connecting || (mode === 'join' && roomCode.trim().length < 4)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3E] disabled:opacity-50 disabled:cursor-not-allowed text-[#17120A] font-semibold text-sm py-3 px-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D588] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A2218]"
                >
                  {connecting ? (
                    <span>{mode === 'host' ? 'Opening Room…' : 'Joining Room…'}</span>
                  ) : (
                    <>
                      <span>{mode === 'host' ? 'Create Tambola Room' : 'Join Room'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <p className="mt-4 text-xs text-[#8FA99C] leading-relaxed">
                {mode === 'host'
                  ? 'Peer-to-peer via WebRTC. After creating a room, copy the invite link to share with players.'
                  : 'Ask your host for the room link or 6-character code. Your tickets sync automatically.'}
              </p>
            </div>
          </div>

          {/* Right column intentionally kept clear to showcase the brass tumbler & wooden tokens key art */}
          <div className="hidden lg:block lg:col-span-6 xl:col-span-7" aria-hidden="true" />
        </div>
      </main>

      {/* Single flat control-hint line */}
      <div className="relative z-10 px-6 sm:px-10 lg:px-16 pb-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#A3BCB0]">
        <span>Enter Create or Join · Space Draw Number · Click Ticket Cell to Stamp · M Mute</span>
        <span className="inline-flex items-center gap-1.5 text-[#C8D8CE]">
          <Sparkles className="w-3.5 h-3.5 text-[#E2B14B]" />
          Static PeerJS · Ready for GitHub Pages
        </span>
      </div>
    </div>
  );
};
