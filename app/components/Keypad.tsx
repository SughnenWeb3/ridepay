import React from "react";
import { Delete, ArrowRight } from "lucide-react";

interface KeypadProps {
  onKeyPress: (key: string) => void;
  onDelete: () => void;
  onGenerate: () => void;
  amount: string;
  amountUSDT: string;
  exchangeRate: number;
}

const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0"];

export default function Keypad({ onKeyPress, onDelete, onGenerate, amount, amountUSDT, exchangeRate }: KeypadProps) {
  const hasAmount = !!amount && parseFloat(amount) > 0;

  return (
    <div className="w-full max-w-sm mx-auto flex flex-col gap-5 animate-fade-in">
      {/* Amount Display */}
      <div className="text-center py-2 relative">
        <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 mb-2">Enter Fare Amount</p>
        
        <div
          className="text-6xl font-black text-white flex justify-center items-baseline gap-1.5 leading-none transition-all duration-300"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          <span className="text-4xl font-extrabold text-emerald-500/80">₦</span>
          <span className="tracking-tight select-none">{amount || "0"}</span>
        </div>

        <div className="mt-3 flex justify-center">
          {hasAmount ? (
            <div className="inline-flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 rounded-full text-xs font-semibold text-emerald-300 shadow-sm shadow-emerald-500/5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>≈ {amountUSDT} USDT</span>
            </div>
          ) : (
            <span className="text-xs text-gray-500 font-medium bg-white/2 border border-white/5 px-3 py-1 rounded-full">
              Rate: 1 USDT = ₦{exchangeRate.toLocaleString()}
            </span>
          )}
        </div>
      </div>

      {/* Keyboard Grid */}
      <div className="grid grid-cols-3 gap-3 px-1">
        {keys.map((key) => (
          <button
            key={key}
            id={`key-${key === "." ? "dot" : key}`}
            onClick={() => onKeyPress(key)}
            className="h-[64px] rounded-2xl glass-key text-white text-2xl font-bold flex items-center justify-center cursor-pointer select-none"
          >
            {key}
          </button>
        ))}
        
        {/* Backspace Key */}
        <button
          id="key-delete"
          onClick={onDelete}
          className="h-[64px] rounded-2xl glass-key text-gray-400 flex items-center justify-center cursor-pointer select-none active:text-red-400"
        >
          <Delete size={24} />
        </button>
      </div>

      {/* Action Button */}
      <div className="px-1 mt-1">
        <button
          id="btn-generate-qr"
          onClick={onGenerate}
          disabled={!hasAmount}
          className={`w-full h-14 rounded-2xl font-extrabold text-base transition-all select-none flex items-center justify-center gap-2 cursor-pointer ${
            hasAmount
              ? "glow-btn-green text-black animate-pulse-glow"
              : "bg-white/5 border border-white/5 text-gray-600 cursor-not-allowed"
          }`}
        >
          {hasAmount ? (
            <>
              <span>Generate Payment QR</span>
              <ArrowRight size={18} />
            </>
          ) : (
            <span>Enter amount to start</span>
          )}
        </button>
      </div>
    </div>
  );
}
