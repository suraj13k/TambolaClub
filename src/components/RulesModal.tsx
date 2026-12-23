import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { PRIZE_CATALOG } from '../game/tambolaEngine';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const corePrizes = PRIZE_CATALOG.filter((p) => p.category === 'core');
  const bonusPrizes = PRIZE_CATALOG.filter((p) => p.category === 'bonus');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-slide w-full max-w-2xl max-h-[86vh] overflow-y-auto rounded-xl bg-[#0D281D] border border-[#E2B14B]/25 text-[#F4EFE4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#0D281D] border-b border-white/10">
          <div>
            <h2 id="rules-modal-title" className="font-display text-2xl font-bold text-[#FAF6EE]">
              Official Tambola Rules
            </h2>
            <p className="text-xs text-[#A9C2B5] mt-0.5">
              Numbers 1–90 · 3×9 Tickets · Authoritative Host Verification
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#C8D8CE] hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B14B]"
            aria-label="Close rules"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-6 text-sm leading-relaxed text-[#D7E3DC]">
          <section className="space-y-2">
            <h3 className="font-display text-base font-semibold text-[#F6D588]">
              1. The Board &amp; Ticket Structure
            </h3>
            <p>
              Numbers from <span className="font-mono-tabular text-[#FAF6EE]">1</span> to{' '}
              <span className="font-mono-tabular text-[#FAF6EE]">90</span> are drawn randomly one
              at a time without repetition. Every Tambola ticket has{' '}
              <strong className="text-[#FAF6EE]">3 rows × 9 columns</strong> with{' '}
              <strong className="text-[#FAF6EE]">15 numbers</strong> (exactly 5 numbers per row)
              and 12 blank spaces.
            </p>
            <p className="text-xs text-[#A9C2B5]">
              Column ranges: Col 1 (1–9) · Col 2 (10–19) · Col 3 (20–29) · Col 4 (30–39) · Col 5
              (40–49) · Col 6 (50–59) · Col 7 (60–69) · Col 8 (70–79) · Col 9 (80–90). Numbers in
              every column are sorted ascending from top to bottom.
            </p>
          </section>

          <div className="h-px bg-white/10" />

          <section className="space-y-3">
            <h3 className="font-display text-base font-semibold text-[#F6D588]">
              2. Core Winning Categories
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {corePrizes.map((prize) => (
                <div
                  key={prize.id}
                  className="rounded-lg bg-[#081C14] border border-white/10 px-4 py-3"
                >
                  <div className="font-semibold text-[#FAF6EE]">{prize.name}</div>
                  <div className="text-xs text-[#A9C2B5] mt-1">{prize.description}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-base font-semibold text-[#F6D588]">
              3. Optional Bonus Categories
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {bonusPrizes.map((prize) => (
                <div
                  key={prize.id}
                  className="rounded-lg bg-[#081C14]/70 border border-white/8 px-3.5 py-2.5"
                >
                  <div className="font-medium text-[#FAF6EE] text-xs">{prize.name}</div>
                  <div className="text-xs text-[#9BB6A8] mt-0.5">{prize.description}</div>
                </div>
              ))}
            </div>
          </section>

          <div className="h-px bg-white/10" />

          <section className="space-y-2">
            <h3 className="font-display text-base font-semibold text-[#F6D588]">
              4. Claims, Bogeys &amp; Multi-Game Series
            </h3>
            <ul className="space-y-1.5 list-disc pl-5 text-[#C8D8CE]">
              <li>
                Tap called numbers on your ticket to stamp them off. When a pattern is complete,
                click <strong className="text-[#FAF6EE]">Claim</strong> to verify with the Host.
              </li>
              <li>
                <strong className="text-[#FAF6EE]">Friendly Bogey:</strong> Invalid claims are
                rejected with a warning so you can keep playing.
              </li>
              <li>
                <strong className="text-[#FAF6EE]">Strict Bogey:</strong> An invalid claim marks
                that ticket as a Bogey and disqualifies it for the remainder of the round.
              </li>
              <li>
                At any time during or after a round, the Host can copy a formatted winner summary
                or a multi-game series leaderboard to share in group chat.
              </li>
            </ul>
          </section>
        </div>

        <div className="px-6 py-4 border-t border-white/10 flex justify-end bg-[#0B2219]">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#D99B26] text-[#17120A] font-semibold text-sm hover:bg-[#E5AC3D] transition-colors whitespace-nowrap"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
