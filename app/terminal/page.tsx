"use client";

import React, { useState, useEffect, useRef } from "react";
import Keypad from "../components/Keypad";
import QRDisplay from "../components/QRDisplay";
import Dashboard from "../components/Dashboard";
import { createWalletClient, createPublicClient, custom, http, formatUnits } from "viem";
import { celo, celoSepolia } from "viem/chains";
import {
  getDriverProfile,
  saveDriverProfile,
  subscribeToDriverTransactions,
  getDriverTransactions,
  DriverProfile,
  RideTransaction,
} from "../../lib/db";
import {
  TOKENS,
  CELO_ALFAJORES_CHAIN_ID,
  CELO_MAINNET_CHAIN_ID,
  ERC20_ABI,
} from "../../lib/constants";
import { BarChart3, Loader2, UserPlus, Zap, Wifi, Battery } from "lucide-react";

type ViewState = "loading" | "onboarding" | "keypad" | "qr" | "dashboard";

export default function TerminalPage() {
  const [view, setView] = useState<ViewState>("loading");
  const [amount, setAmount] = useState("");

  const [driverAddress, setDriverAddress] = useState<`0x${string}` | null>(null);
  const [chainId, setChainId] = useState<number>(CELO_ALFAJORES_CHAIN_ID);
  const [exchangeRate, setExchangeRate] = useState<number>(1600);
  const [balances, setBalances] = useState<{ [symbol: string]: string }>({});
  const [isDemo, setIsDemo] = useState(false);

  // Profile & transactions
  const [profile, setProfile] = useState<DriverProfile | null>(null);
  const [transactions, setTransactions] = useState<RideTransaction[]>([]);
  const [isSuccess, setIsSuccess] = useState(false);

  // Onboarding
  const [phoneNumber, setPhoneNumber] = useState("");
  const [alias, setAlias] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Refs
  const qrTimestampRef = useRef<number>(0);
  const unsubRef = useRef<(() => void) | null>(null);

  const getPublicClient = (cid: number) =>
    createPublicClient({
      chain: cid === CELO_MAINNET_CHAIN_ID ? celo : celoSepolia,
      transport: http(),
    });

  /* ─── Init ─── */
  useEffect(() => {
    (async () => {
      if (typeof window === "undefined" || !window.ethereum) {
        setIsDemo(true);
        const demoAddr = "0xDemoDriverAddress888888888888888" as `0x${string}`;
        setDriverAddress(demoAddr);

        // Custom demo balances calculated from mock base + any locally stored confirmed transactions
        const txs = await getDriverTransactions(demoAddr);
        const confirmedTxs = txs.filter((t) => t.status === "confirmed");
        const baseUSDT = 250.00 + confirmedTxs.filter(t => t.tokenSymbol === "USDT").reduce((acc, t) => acc + t.stableAmount, 0);
        const baseUSDm = 100.00 + confirmedTxs.filter(t => t.tokenSymbol === "USDm").reduce((acc, t) => acc + t.stableAmount, 0);
        const baseUSDC = 50.00 + confirmedTxs.filter(t => t.tokenSymbol === "USDC").reduce((acc, t) => acc + t.stableAmount, 0);

        setBalances({
          USDT: baseUSDT.toFixed(2),
          USDm: baseUSDm.toFixed(2),
          USDC: baseUSDC.toFixed(2),
        });

        const p = await getDriverProfile(demoAddr);
        if (p) {
          setProfile(p);
          subscribeTxns(demoAddr);
          setView("keypad");
        } else {
          setView("onboarding");
        }
        return;
      }

      try {
        const wc = createWalletClient({
          chain: celoSepolia,
          transport: custom(window.ethereum),
        });
        const [addr] = await wc.requestAddresses();
        setDriverAddress(addr);

        const cidHex = await window.ethereum.request({ method: "eth_chainId" });
        const cid = parseInt(cidHex as string, 16);
        setChainId(cid);

        // MiniPay exchange rate
        // @ts-ignore
        if (window.ethereum.isMiniPay) {
          try {
            // @ts-ignore
            const r = await window.ethereum.request({ method: "minipay_getExchangeRate" });
            if (r) setExchangeRate(Number(r));
          } catch (_) {}
        }

        await fetchBalances(addr, cid);

        const p = await getDriverProfile(addr);
        if (p) {
          setProfile(p);
          subscribeTxns(addr);
          setView("keypad");
        } else {
          setView("onboarding");
        }
      } catch (err) {
        console.error("Init error", err);
        setView("keypad");
      }
    })();

    return () => { unsubRef.current?.(); };
  }, []);

  /* ─── Helpers ─── */
  const fetchBalances = async (addr: `0x${string}`, cid: number) => {
    if (isDemo) {
      const txs = await getDriverTransactions(addr);
      const confirmedTxs = txs.filter((t) => t.status === "confirmed");
      const baseUSDT = 250.00 + confirmedTxs.filter(t => t.tokenSymbol === "USDT").reduce((acc, t) => acc + t.stableAmount, 0);
      const baseUSDm = 100.00 + confirmedTxs.filter(t => t.tokenSymbol === "USDm").reduce((acc, t) => acc + t.stableAmount, 0);
      const baseUSDC = 50.00 + confirmedTxs.filter(t => t.tokenSymbol === "USDC").reduce((acc, t) => acc + t.stableAmount, 0);

      setBalances({
        USDT: baseUSDT.toFixed(2),
        USDm: baseUSDm.toFixed(2),
        USDC: baseUSDC.toFixed(2),
      });
      return;
    }

    const pub = getPublicClient(cid);
    const tokenList = TOKENS[cid] || TOKENS[CELO_ALFAJORES_CHAIN_ID];
    const result: { [s: string]: string } = {};
    await Promise.all(
      tokenList.map(async (t) => {
        try {
          const raw = await pub.readContract({
            address: t.address,
            abi: ERC20_ABI,
            functionName: "balanceOf",
            args: [addr],
          });
          result[t.symbol] = formatUnits(raw, t.decimals);
        } catch {
          result[t.symbol] = "0";
        }
      })
    );
    setBalances(result);
  };

  const subscribeTxns = (addr: string) => {
    unsubRef.current?.();
    unsubRef.current = subscribeToDriverTransactions(addr, (txs) => {
      setTransactions(txs);
      // Detect payment success while QR is displayed
      if (qrTimestampRef.current > 0) {
        const ngn = parseFloat(amount);
        const match = txs.find(
          (tx) =>
            tx.status === "confirmed" &&
            tx.fiatAmount === ngn &&
            new Date(tx.timestamp).getTime() > qrTimestampRef.current
        );
        if (match) {
          setIsSuccess(true);
          qrTimestampRef.current = 0;
        }
      }
    });
  };

  /* ─── Keypad handlers ─── */
  const handleKey = (key: string) => {
    if (key === "." && amount.includes(".")) return;
    if (amount === "0" && key !== ".") { setAmount(key); return; }
    if (amount.includes(".") && amount.split(".")[1]?.length >= 2) return;
    if (amount.length >= 8) return;
    setAmount((p) => p + key);
  };

  const handleDelete = () => setAmount((p) => p.slice(0, -1));

  const handleGenerate = () => {
    if (!amount || parseFloat(amount) <= 0) return;
    setIsSuccess(false);
    qrTimestampRef.current = Date.now();
    setView("qr");
  };

  const handleSuccessConfirm = () => {
    setAmount("");
    setIsSuccess(false);
    setView("keypad");
    if (driverAddress) fetchBalances(driverAddress, chainId);
  };

  /* ─── Onboarding ─── */
  const handleOnboard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!driverAddress) return;
    setIsSaving(true);
    const newProfile: DriverProfile = {
      walletAddress: driverAddress,
      phoneNumber,
      alias,
      createdAt: new Date().toISOString(),
      totalRides: 0,
    };
    await saveDriverProfile(newProfile);
    setProfile(newProfile);
    subscribeTxns(driverAddress);
    setIsSaving(false);
    setView("keypad");
  };

  /* ─── Derived ─── */
  const amountUSDT = amount ? (parseFloat(amount) / exchangeRate).toFixed(2) : "0.00";
  const paymentLink =
    typeof window !== "undefined" && driverAddress
      ? `${window.location.origin}/pay?driver=${driverAddress}&amount=${amount}&currency=USDT`
      : "https://ridepay.xyz/pay";

  /* ─── Loading ─── */
  if (view === "loading") {
    return (
      <PhoneShell>
        <div className="flex flex-col items-center justify-center h-full gap-4">
          <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center animate-pulse-glow">
            <Loader2 className="animate-spin text-emerald-400" size={26} />
          </div>
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400">Booting RidePay...</p>
        </div>
      </PhoneShell>
    );
  }

  /* ─── Onboarding ─── */
  if (view === "onboarding") {
    return (
      <PhoneShell>
        <div className="flex flex-col h-full justify-between">
          <Header address={driverAddress} alias={null} />
          
          <div className="flex-1 flex flex-col justify-center px-1 py-4 animate-fade-in">
            {/* Badge */}
            <div className="inline-flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-1 mb-5 self-start shadow-sm">
              <UserPlus size={12} className="text-emerald-400" />
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-emerald-300">Driver Registration</span>
            </div>

            <h2 className="text-[28px] font-black text-white leading-tight tracking-tight mb-2">
              Setup Your<br />Driver Terminal
            </h2>
            
            <p className="text-sm text-gray-400 mb-6 leading-relaxed">
              Instantly collect fares from riders on Celo. Cash out directly to your Nigerian bank.
            </p>

            <form onSubmit={handleOnboard} className="flex flex-col gap-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 block mb-1.5 px-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+234 80 1234 5678"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full h-12 px-4 rounded-2xl premium-input focus:outline-none text-white text-sm placeholder:text-gray-700"
                />
              </div>
              
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500 block mb-1.5 px-1">
                  Vehicle Alias / Tag
                </label>
                <input
                  type="text"
                  required
                  placeholder="Keke Jos • ABJ-992"
                  value={alias}
                  onChange={(e) => setAlias(e.target.value)}
                  className="w-full h-12 px-4 rounded-2xl premium-input focus:outline-none text-white text-sm placeholder:text-gray-700"
                />
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="w-full h-13 mt-2 glow-btn-green text-black font-extrabold text-base rounded-2xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSaving ? <Loader2 className="animate-spin" size={19} /> : "Launch Terminal"}
              </button>
            </form>
          </div>
          
          <Footer />
        </div>
      </PhoneShell>
    );
  }

  /* ─── Dashboard ─── */
  if (view === "dashboard") {
    return (
      <PhoneShell>
        <Dashboard
          transactions={transactions}
          exchangeRate={exchangeRate}
          walletAddress={driverAddress || ""}
          balances={balances}
          driverAlias={profile?.alias || ""}
          onBack={() => {
            setView("keypad");
            if (driverAddress) fetchBalances(driverAddress, chainId);
          }}
        />
      </PhoneShell>
    );
  }

  /* ─── Main App (Keypad / QR) ─── */
  return (
    <PhoneShell>
      <div className="flex flex-col h-full justify-between">
        {/* Header */}
        <Header
          address={driverAddress}
          alias={profile?.alias || null}
          right={
            view === "keypad" ? (
              <button
                id="btn-dashboard"
                onClick={() => setView("dashboard")}
                className="w-10 h-10 rounded-2xl bg-white/5 hover:bg-white/10 active:scale-95 flex items-center justify-center text-gray-300 hover:text-white transition-all border border-white/5 cursor-pointer"
              >
                <BarChart3 size={17} />
              </button>
            ) : null
          }
        />

        {/* Content */}
        <div className="flex-1 flex flex-col justify-center py-4">
          {view === "qr" ? (
            <QRDisplay
              paymentLink={paymentLink}
              amountNGN={amount}
              amountUSDT={amountUSDT}
              isSuccess={isSuccess}
              driverAlias={profile?.alias || ""}
              onCancel={() => setView("keypad")}
              onSuccessConfirm={handleSuccessConfirm}
            />
          ) : (
            <Keypad
              amount={amount}
              amountUSDT={amountUSDT}
              exchangeRate={exchangeRate}
              onKeyPress={handleKey}
              onDelete={handleDelete}
              onGenerate={handleGenerate}
            />
          )}
        </div>

        {/* Footer */}
        <Footer balances={balances} />
      </div>
    </PhoneShell>
  );
}

/* ─── Sub-components ─── */

function PhoneShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[#060608] flex items-center justify-center p-4 relative overflow-hidden select-none">
      {/* Background neon glows */}
      <div className="absolute top-[-10%] left-[-20%] w-[80%] h-[60%] rounded-full bg-emerald-500/[0.04] blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-10%] w-[70%] h-[50%] rounded-full bg-indigo-500/[0.03] blur-[120px] pointer-events-none" />
      
      {/* Phone container */}
      <div className="relative w-full max-w-[390px] max-h-[780px] h-[calc(100vh-1.5rem)] premium-shell rounded-[3rem] p-6 shadow-2xl flex flex-col justify-between overflow-hidden">
        
        {/* Subtle phone screen reflection overlay */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-transparent via-white/[0.01] to-white/[0.03] rounded-[3rem]" />
        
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

function Header({
  address,
  alias,
  right,
}: {
  address: string | null;
  alias: string | null;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between mb-4 flex-shrink-0 z-40">
      {/* Logo Group */}
      <div className="flex items-center gap-2">
        <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shadow-md shadow-emerald-500/5">
          <Zap size={16} fill="currentColor" className="animate-pulse" />
        </div>
        <div className="flex flex-col">
          <span className="font-black text-base tracking-tight text-white leading-none">RidePay</span>
          <span className="text-[8px] text-emerald-400 font-bold uppercase tracking-wider mt-0.5">Terminal</span>
        </div>
      </div>

      {/* Right side Actions */}
      <div className="flex items-center gap-2">
        {right}
        {address === "0xDemoDriverAddress888888888888888" && (
          <span className="text-[8px] font-extrabold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse">
            Demo
          </span>
        )}
        <div className="flex items-center gap-1.5 bg-white/3 border border-white/5 px-3 py-2 rounded-2xl text-xs font-semibold text-gray-300">
          <div className={`w-1.5 h-1.5 rounded-full ${address ? "bg-emerald-400 shadow-sm shadow-emerald-500/40" : "bg-red-500"}`} />
          <span className="text-[10.5px]">
            {alias || (address ? `${address.slice(0, 5)}…${address.slice(-3)}` : "No wallet")}
          </span>
        </div>
      </div>
    </div>
  );
}

function Footer({ balances }: { balances?: { [s: string]: string } }) {
  const usdt = parseFloat(balances?.USDT || "0").toFixed(2);
  return (
    <div className="text-center mt-4 flex-shrink-0">
      {balances ? (
        <p className="text-[9px] text-gray-600 font-semibold tracking-wide uppercase">
          USDT Balance: <span className="text-emerald-400/80">{usdt}</span>
          <span className="mx-2 text-gray-800">|</span>
          <span className="text-gray-500">Celo Layer-2</span>
        </p>
      ) : (
        <p className="text-[9px] text-gray-600 font-semibold tracking-wide uppercase">Powered by Celo + MiniPay</p>
      )}
    </div>
  );
}
