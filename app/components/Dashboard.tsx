import React from "react";
import { ArrowLeft, ArrowUpRight, AlertCircle, Sparkles, CheckCircle2, CircleDollarSign } from "lucide-react";
import { RideTransaction } from "../../lib/db";

interface DashboardProps {
  transactions: RideTransaction[];
  exchangeRate: number;
  walletAddress: string;
  balances: { [symbol: string]: string };
  driverAlias: string;
  onBack: () => void;
}

export default function Dashboard({
  transactions,
  exchangeRate,
  walletAddress,
  balances,
  driverAlias,
  onBack,
}: DashboardProps) {
  const today = new Date().toDateString();
  const todayTxs = transactions.filter(
    (tx) => new Date(tx.timestamp).toDateString() === today && tx.status === "confirmed"
  );

  const todayNgn = todayTxs.reduce((acc, tx) => acc + tx.fiatAmount, 0);
  const todayUsdt = todayTxs.reduce((acc, tx) => acc + tx.stableAmount, 0);

  const formatNgn = (val: number) =>
    new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(val);

  const handleWithdraw = () => {
    window.location.href = "https://link.minipay.xyz/add_cash";
  };

  const tokenList = [
    { symbol: "USDT", name: "Tether", cardStyle: "premium-card-green", glowStyle: "bg-emerald-400" },
    { symbol: "USDm", name: "Mento USD", cardStyle: "premium-card-yellow", glowStyle: "bg-yellow-400" },
    { symbol: "USDC", name: "USD Coin", cardStyle: "premium-card-blue", glowStyle: "bg-blue-400" },
  ];

  return (
    <div className="w-full h-full flex flex-col animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-shrink-0">
        <button
          id="btn-back-dashboard"
          onClick={onBack}
          className="w-10 h-10 rounded-2xl bg-white/5 border border-white/8 hover:bg-white/10 active:scale-95 flex items-center justify-center text-gray-300 hover:text-white transition-all"
        >
          <ArrowLeft size={18} />
        </button>
        <h2 className="text-base font-extrabold text-white tracking-tight">Driver Portal</h2>
        <div className="w-10" />
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto no-scrollbar flex flex-col gap-5 pr-0.5">
        {/* Earnings Card */}
        <div className="relative premium-card-green rounded-3xl p-5 overflow-hidden flex-shrink-0 border border-emerald-500/20">
          <div className="absolute right-4 top-4 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-300">Live Earnings</span>
          </div>

          <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400/80 mb-2">Today's Total</p>
          <p className="text-4xl font-black text-white leading-none tracking-tight">{formatNgn(todayNgn)}</p>
          
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/5 text-xs text-gray-400">
            <div>
              <span className="font-semibold text-white">{todayUsdt.toFixed(2)}</span> USDT
            </div>
            <div className="w-1 h-1 rounded-full bg-white/20" />
            <div>
              <span className="font-semibold text-white">{todayTxs.length}</span> rides
            </div>
            <div className="w-1 h-1 rounded-full bg-white/20" />
            <div className="text-[10px] text-gray-500">
              Rate: ₦{exchangeRate.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Token Balances */}
        <div className="flex-shrink-0">
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2 px-1">Token Balances</p>
          <div className="grid grid-cols-3 gap-2.5">
            {tokenList.map(({ symbol, name, cardStyle, glowStyle }) => (
              <div
                key={symbol}
                className={`${cardStyle} rounded-2xl p-3.5 flex flex-col justify-between min-h-[90px] transition-all`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-white/60 tracking-wider uppercase">{symbol}</span>
                  <div className={`w-1.5 h-1.5 rounded-full ${glowStyle}`} />
                </div>
                <div className="mt-2">
                  <p className="text-lg font-black text-white leading-tight">
                    {parseFloat(balances[symbol] || "0").toFixed(2)}
                  </p>
                  <p className="text-[8px] text-gray-500 font-medium truncate">{name}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Withdraw Button */}
        <button
          id="btn-withdraw"
          onClick={handleWithdraw}
          className="w-full h-14 glow-btn-green text-black font-extrabold rounded-2xl flex items-center justify-center gap-2 transition-all cursor-pointer flex-shrink-0"
        >
          <span>Withdraw to Bank</span>
          <ArrowUpRight size={18} />
        </button>

        {/* Recent Rides */}
        <div className="flex-shrink-0 pb-4">
          <div className="flex items-center justify-between mb-2 px-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Recent Rides</p>
            <span className="text-[9px] font-bold text-gray-600 bg-white/3 border border-white/5 px-2 py-0.5 rounded-full">
              Today
            </span>
          </div>

          {transactions.length === 0 ? (
            <div className="flex flex-col items-center gap-3 text-center py-10 bg-white/2 border border-dashed border-white/5 rounded-3xl">
              <div className="w-10 h-10 rounded-full bg-white/3 flex items-center justify-center text-gray-500">
                <AlertCircle size={20} />
              </div>
              <div>
                <p className="text-sm text-gray-400 font-semibold">No rides collected yet</p>
                <p className="text-[10px] text-gray-600 mt-0.5">Fares will appear here instantly as you ride.</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {transactions.slice(0, 12).map((tx) => (
                <div
                  key={tx.txHash}
                  className="flex items-center justify-between px-4 py-3.5 rounded-2xl bg-white/2 border border-white/5 hover:border-emerald-500/20 hover:bg-white/4 transition-all duration-200"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 flex-shrink-0">
                      <CheckCircle2 size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] text-gray-500 font-semibold">
                        {new Date(tx.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                      <p className="text-xs font-bold text-white mt-0.5 truncate max-w-[120px]">
                        {tx.riderAddress.slice(0, 6)}...{tx.riderAddress.slice(-4)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-black text-emerald-400 leading-tight">+{formatNgn(tx.fiatAmount)}</p>
                    <p className="text-[9px] text-gray-500 font-medium mt-0.5">
                      {tx.stableAmount.toFixed(2)} {tx.tokenSymbol}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
