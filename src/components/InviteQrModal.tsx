import React, { useEffect, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface InviteQrModalProps {
  open: boolean;
  roomCode: string;
  inviteUrl: string;
  onClose: () => void;
}

export const InviteQrModal: React.FC<InviteQrModalProps> = ({
  open,
  roomCode,
  inviteUrl,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = inviteUrl;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-qr-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-slide w-full max-w-sm rounded-xl bg-[#0B261B] border border-[#E2B14B]/35 text-[#F4EFE4] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3 bg-[#081C14]">
          <div>
            <h2 id="invite-qr-title" className="font-display text-xl font-bold text-[#FAF6EE]">
              Scan to Join
            </h2>
            <p className="text-xs text-[#A9C2B5] mt-0.5">
              Room <span className="font-mono-tabular font-semibold text-[#F6D588]">{roomCode}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR code"
            className="p-2 rounded-lg text-[#C8D8CE] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 flex flex-col items-center text-center space-y-4">
          <div className="rounded-xl bg-white p-4 shadow-lg">
            <QRCodeSVG
              value={inviteUrl}
              size={240}
              bgColor="#FFFFFF"
              fgColor="#0A2218"
              level="M"
              includeMargin={false}
            />
          </div>

          <div className="space-y-1">
            <div className="font-mono-tabular text-2xl font-bold tracking-[0.2em] text-[#F6D588]">
              {roomCode}
            </div>
            <p className="text-xs text-[#A9C2B5]">
              Point any phone camera at this QR code to open the join page directly.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3E] text-[#17120A] font-semibold text-xs py-2.5 px-4 transition-colors whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                <span>Invite Link Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy Join Link</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
