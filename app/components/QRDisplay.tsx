import React, { useEffect, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, X, Zap, Loader2 } from "lucide-react";

interface QRDisplayProps {
  paymentLink: string;
  amountNGN: string;
  amountUSDT: string;
  isSuccess: boolean;
  driverAlias: string;
  onCancel: () => void;
  onSuccessConfirm: () => void;
}

export default function QRDisplay({
  paymentLink,
  amountNGN,
  amountUSDT,
  isSuccess,
  driverAlias,
  onCancel,
  onSuccessConfirm,
}: QRDisplayProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (isSuccess) {
      // Vibrate on success (works on Android inside MiniPay)
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([100, 50, 200]);
      }
      // Play chime
      try {
        const audio = new Audio(
          "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh"
        );
        audio.volume = 0.5;
        audio.play().catch(() => {}); // ignore autoplay policy silently
      } catch (_) {}
    }
  }, [isSuccess]);

  // ──────────────── SUCCESS STATE ────────────────
  if (isSuccess) {
    return (
      <div className="w-full flex flex-col items-center gap-6 text-center animate-fade-in py-2">
        {/* Success Icon Group */}
        <div className="relative">
          <div className="w-24 h-24 bg-emerald-500/10 border-2 border-emerald-500/30 rounded-full flex items-center justify-center animate-bounce-in shadow-lg shadow-emerald-500/10">
            <CheckCircle2 size={48} className="text-emerald-400" />
          </div>
          {/* pulsating ripples */}
          <div className="absolute inset-0 rounded-full animate-ping bg-emerald-500/10 pointer-events-none" />
        </div>

        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 mb-1">Fare Received</p>
          <h2 className="text-3xl font-black text-white leading-tight tracking-tight">Payment Confirmed!</h2>
          <p className="text-gray-400 text-xs mt-1">Stablecoin settled instantly on Celo</p>
        </div>

        {/* Receipt Card */}
        <div className="w-full premium-card-green border-emerald-500/20 rounded-3xl p-5 text-left relative overflow-hidden">
          <div className="absolute -right-4 -bottom-4 opacity-[0.05] pointer-events-none">
            <Zap size={90} />
          </div>
          <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider mb-1.5">Amount Credited</p>
          <p className="text-4xl font-black text-white leading-none tracking-tight">₦{parseFloat(amountNGN).toLocaleString()}</p>
          <p className="text-xs text-gray-400 mt-2 font-semibold flex items-center gap-1">
            <span>= {amountUSDT} USDT</span>
            <span className="text-gray-600">•</span>
            <span>Fee: 0.5%</span>
          </p>
        </div>

        <button
          id="btn-collect-next"
          onClick={onSuccessConfirm}
          className="w-full h-14 glow-btn-green text-black font-extrabold text-base rounded-2xl transition-all cursor-pointer shadow-lg shadow-emerald-500/20"
        >
          Collect Next Fare
        </button>
      </div>
    );
  }

  // ──────────────── WAITING STATE ────────────────
  return (
    <div className="w-full flex flex-col items-center gap-5 animate-fade-in py-2">
      {/* Header */}
      <div className="text-center">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1.5">Rider Scan to Pay</p>
        <div className="text-5xl font-black text-white flex justify-center items-baseline gap-1 leading-none tracking-tight">
          <span className="text-3xl font-extrabold text-gray-500">₦</span>
          <span>{parseFloat(amountNGN).toLocaleString()}</span>
        </div>
        <p className="text-xs text-gray-400 mt-2 font-semibold bg-white/3 border border-white/5 px-2.5 py-0.5 rounded-full inline-block">
          ≈ {amountUSDT} USDT via MiniPay
        </p>
      </div>

      {/* QR Code Container */}
      <div className="relative p-5 bg-white rounded-[2rem] shadow-2xl shadow-black/80 border border-white/10 flex items-center justify-center">
        <QRCodeSVG
          value={paymentLink}
          size={200}
          level="H"
          includeMargin={false}
          imageSettings={{
            src: "",
            excavate: false,
            width: 0,
            height: 0,
          }}
        />
        {/* Subtle inner overlay corner highlights for high-end styling */}
        <div className="absolute inset-0 rounded-[2rem] border-2 border-emerald-500/10 pointer-events-none" />
      </div>

      {/* Waiting Indicator */}
      <div className="flex items-center gap-2 text-emerald-400 bg-emerald-500/8 border border-emerald-500/15 px-4 py-2 rounded-full shadow-sm">
        <Loader2 size={13} className="animate-spin text-emerald-400" />
        <span className="text-[10px] font-bold uppercase tracking-widest">Waiting for rider...</span>
      </div>

      {/* Footer Info */}
      <div className="w-full flex flex-col items-center gap-4 mt-2">
        <p className="text-[10px] text-gray-500 font-semibold bg-white/2 border border-white/5 px-3 py-1 rounded-full">
          Driver Alias: <span className="text-white">{driverAlias || "RidePay Partner"}</span>
        </p>

        <button
          id="btn-cancel-qr"
          onClick={onCancel}
          className="w-full h-12 bg-white/3 hover:bg-white/6 active:scale-[0.98] text-gray-300 font-bold rounded-2xl flex items-center justify-center gap-2 transition-all border border-white/5 cursor-pointer text-sm"
        >
          <X size={15} />
          <span>Cancel Fare</span>
        </button>
      </div>
    </div>
  );
}
