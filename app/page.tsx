"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Zap, Wifi, Battery, ArrowRight, ShieldCheck, Landmark, Smartphone } from "lucide-react";

export default function Home() {
  const router = useRouter();
  const [driverAddress, setDriverAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [validationError, setValidationError] = useState("");

  const handleProceedToPay = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");

    if (!driverAddress.trim()) {
      setValidationError("Driver address is required.");
      return;
    }
    if (!driverAddress.startsWith("0x") || driverAddress.length !== 42) {
      setValidationError("Please enter a valid Celo wallet address (0x followed by 40 hex characters).");
      return;
    }
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setValidationError("Please enter a valid fare amount.");
      return;
    }

    // Redirect to the payment gateway page
    router.push(`/pay?driver=${driverAddress.trim()}&amount=${amount.trim()}&currency=USDT`);
  };

  return (
    <PhoneShell>
      <div className="flex flex-col h-full justify-between">
        {/* Header */}
        <Header />

        {/* Content Area */}
        <div className="flex-1 flex flex-col justify-center py-2 overflow-y-auto no-scrollbar min-h-0">
          
          {/* Hero Section */}
          <div className="text-center mb-4 animate-fade-in">
            <div className="inline-flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-1 mb-2 shadow-sm">
              <Zap size={12} className="text-emerald-400 animate-pulse" />
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-emerald-300">Transit Payments</span>
            </div>
            
            <h1 className="text-[24px] sm:text-[28px] font-black text-white leading-tight tracking-tight mb-1.5">
              Fast Payment<br />
              <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
                with RidePay
              </span>
            </h1>
            
            <p className="text-xs text-gray-400 px-4 leading-relaxed">
              Pay okada & keke drivers instantly in Nigeria with stablecoins on Celo. No card, no cash, no transfer delays.
            </p>
          </div>

          {/* Action Choice Forms / Sections */}
          <div className="flex flex-col gap-3 px-1">
            
            {/* Rider Manual Payment Form */}
            <div className="premium-card rounded-2xl p-4 border border-white/5 bg-white/[0.02] relative overflow-hidden">
              <div className="absolute top-0 right-0 p-3 opacity-10 pointer-events-none">
                <Smartphone size={40} className="text-emerald-400" />
              </div>
              
              <h3 className="text-xs font-extrabold uppercase tracking-widest text-emerald-400 mb-2">
                Pay a Driver
              </h3>
              
              <form onSubmit={handleProceedToPay} className="flex flex-col gap-2.5">
                <div>
                  <label className="text-[9px] font-bold uppercase tracking-widest text-gray-500 block mb-1 px-1">
                    Driver Wallet Address
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="0x..."
                    value={driverAddress}
                    onChange={(e) => {
                      setDriverAddress(e.target.value);
                      if (validationError) setValidationError("");
                    }}
                    className="w-full h-11 px-3.5 rounded-xl premium-input focus:outline-none text-white text-xs placeholder:text-gray-700 font-mono"
                  />
                </div>

                <div>
                  <label className="text-[9px] font-bold uppercase tracking-widest text-gray-500 block mb-1 px-1">
                    Fare Amount (NGN)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="any"
                    placeholder="₦1,500"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      if (validationError) setValidationError("");
                    }}
                    className="w-full h-11 px-3.5 rounded-xl premium-input focus:outline-none text-white text-xs placeholder:text-gray-700"
                  />
                </div>

                {validationError && (
                  <p className="text-[10px] text-red-400 font-semibold px-1 mt-1 leading-snug">
                    {validationError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full h-11 mt-1 glow-btn-green text-black font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Proceed to Pay</span>
                  <ArrowRight size={14} />
                </button>
              </form>
            </div>

            {/* How It Works Bullet Highlights */}
            <div className="grid grid-cols-2 gap-2 text-[10px] text-gray-400 font-medium">
              <div className="bg-white/2 border border-white/5 rounded-2xl p-3 flex items-start gap-2">
                <ShieldCheck size={14} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-white font-extrabold text-[10px]">Secure Escrow</p>
                  <p className="text-[9px] text-gray-500 mt-0.5">Direct peer-to-peer blockchain settlements.</p>
                </div>
              </div>
              
              <div className="bg-white/2 border border-white/5 rounded-2xl p-3 flex items-start gap-2">
                <Landmark size={14} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-white font-extrabold text-[10px]">Local Payouts</p>
                  <p className="text-[9px] text-gray-500 mt-0.5">Drivers cash out to Nigerian banks in real-time.</p>
                </div>
              </div>
            </div>

            {/* Driver Terminal Link CTA */}
            <button
              onClick={() => router.push("/terminal")}
              className="w-full h-10 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-bold text-xs flex items-center justify-center gap-2 border border-white/5 transition-all cursor-pointer hover:border-white/10 active:scale-98"
            >
              <span>Launch Driver Terminal</span>
              <ArrowRight size={14} className="text-gray-400" />
            </button>

          </div>
        </div>

        {/* Footer */}
        <Footer />
      </div>
    </PhoneShell>
  );
}

/* ─── Sub-components ─── */

function PhoneShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[#060608] flex items-center justify-center p-3 sm:p-4 relative overflow-hidden select-none">
      {/* Background neon glows */}
      <div className="absolute top-[-10%] left-[-20%] w-[80%] h-[60%] rounded-full bg-emerald-500/[0.04] blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-10%] w-[70%] h-[50%] rounded-full bg-indigo-500/[0.03] blur-[120px] pointer-events-none" />
      
      {/* Phone container */}
      <div className="relative w-full max-w-[390px] h-[calc(100vh-1.5rem)] sm:h-[calc(100vh-2rem)] max-h-[780px] premium-shell rounded-[2.5rem] sm:rounded-[3rem] p-4 sm:p-6 shadow-2xl flex flex-col justify-between overflow-hidden">
        
        {/* Subtle phone screen reflection overlay */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-transparent via-white/[0.01] to-white/[0.03] rounded-[2.5rem] sm:rounded-[3rem]" />
        
        {/* Phone Notch / Island */}
        <div className="absolute top-3.5 left-1/2 -translate-x-1/2 w-28 h-6 bg-black rounded-full z-50 flex items-center justify-center border border-white/[0.04] shadow-inner" />
        
        {/* Status Bar Mockup */}
        <div className="w-full flex items-center justify-between text-[10px] text-gray-500 font-bold px-4 mb-2 mt-1 select-none z-40">
          <span>09:41</span>
          <div className="flex items-center gap-1.5">
            <Wifi size={10} className="text-gray-500" />
            <span className="text-[9px] tracking-tight">5G</span>
            <Battery size={13} className="text-gray-500" />
          </div>
        </div>

        {/* Core Screen Content */}
        <div className="flex-1 flex flex-col justify-between h-full pt-1">
          {children}
        </div>
      </div>
    </main>
  );
}

function Header() {
  return (
    <div className="flex items-center justify-between mb-4 flex-shrink-0 z-40">
      {/* Logo Group */}
      <div className="flex items-center gap-2">
        <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shadow-md shadow-emerald-500/5">
          <Zap size={16} fill="currentColor" className="animate-pulse" />
        </div>
        <div className="flex flex-col">
          <span className="font-black text-base tracking-tight text-white leading-none">RidePay</span>
          <span className="text-[8px] text-emerald-400 font-bold uppercase tracking-wider mt-0.5">Gateway</span>
        </div>
      </div>
      <div className="bg-white/3 border border-white/5 px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest text-emerald-400">
        Beta
      </div>
    </div>
  );
}

function Footer() {
  return (
    <div className="text-center mt-4 flex-shrink-0">
      <p className="text-[9px] text-gray-600 font-semibold tracking-wide uppercase">Powered by Celo + MiniPay</p>
    </div>
  );
}
