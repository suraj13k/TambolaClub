import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface LeaveConfirmModalProps {
  open: boolean;
  isHost: boolean;
  roomCode: string;
  otherConnectedCount: number;
  onStay: () => void;
  onConfirmLeave: () => void;
}

export const LeaveConfirmModal: React.FC<LeaveConfirmModalProps> = ({
  open,
  isHost,
  roomCode,
  otherConnectedCount,
  onStay,
  onConfirmLeave,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onStay();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onStay]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leave-modal-title"
      onClick={onStay}
    >
      <div
        className="animate-fade-slide w-full max-w-md rounded-xl bg-[#0D281D] border border-[#E2B14B]/30 text-[#F4EFE4] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-3 bg-[#091E15]">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[#E2B14B] shrink-0" />
            <h2 id="leave-modal-title" className="font-display text-xl font-bold text-[#FAF6EE]">
              {isHost ? 'Close Room?' : 'Leave Room?'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onStay}
            aria-label="Cancel and stay in room"
            className="p-1.5 rounded-lg text-[#C8D8CE] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 text-sm leading-relaxed text-[#D7E3DC] space-y-2">
          {isHost ? (
            <>
              <p>
                You are hosting Room{' '}
                <strong className="font-mono-tabular text-[#F6D588]">{roomCode}</strong>. Closing
                the room will end the live game
                {otherConnectedCount > 0
                  ? ` and disconnect ${otherConnectedCount} connected ${otherConnectedCount === 1 ? 'player' : 'players'}.`
                  : '.'}
              </p>
              <p className="text-xs text-[#9BB6A8]">
                If you want to play another round or share winners first, stay in the room and use
                Winners &amp; Share.
              </p>
            </>
          ) : (
            <p>
              Leave Room <strong className="font-mono-tabular text-[#F6D588]">{roomCode}</strong>?
              Your tickets and stamped numbers stay saved in this browser if you rejoin using the
              same invite link.
            </p>
          )}
        </div>

        <div className="px-6 py-4 border-t border-white/10 bg-[#091E15] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onStay}
            className="px-4 py-2 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3E] text-[#17120A] font-semibold text-xs transition-colors whitespace-nowrap"
          >
            Stay in Game
          </button>
          <button
            type="button"
            onClick={onConfirmLeave}
            className="px-4 py-2 rounded-lg bg-[#5B201A] hover:bg-[#742820] border border-[#E06455]/45 text-[#FFE2DD] font-semibold text-xs transition-colors whitespace-nowrap"
          >
            {isHost ? 'Close Room' : 'Leave Room'}
          </button>
        </div>
      </div>
    </div>
  );
};
