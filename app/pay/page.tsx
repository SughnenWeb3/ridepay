"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  createWalletClient,
  createPublicClient,
  custom,
  http,
  encodeFunctionData,
  parseUnits,
  formatUnits,
} from "viem";
import { celo, celoSepolia } from "viem/chains";
import {
  TOKENS,
  GATEWAY_ADDRESSES,
  GATEWAY_ABI,
  ERC20_ABI,
  CELO_ALFAJORES_CHAIN_ID,
  CELO_MAINNET_CHAIN_ID,
} from "../../lib/constants";
import { addTransaction, updateTransactionStatus } from "../../lib/db";
import { CheckCircle2, AlertTriangle, Loader2, ArrowRight, Zap, Wifi, Battery } from "lucide-react";

/* ─── Pay Form ─── */
function PayForm() {
  const searchParams = useSearchParams();
  const driver = searchParams.get("driver") || "";
  const amountNgnStr = searchParams.get("amount") || "";
  const initCurrency = searchParams.get("currency") || "USDT";

  const [address, setAddress] = useState<`0x${string}` | null>(null);
  const [chainId, setChainId] = useState<number>(CELO_ALFAJORES_CHAIN_ID);
  const [exchangeRate, setExchangeRate] = useState<number>(1375);
  const [balances, setBalances] = useState<{ [symbol: string]: string }>({});
  const [selectedToken, setSelectedToken] = useState<string>(initCurrency);
  const [status, setStatus] = useState<"idle" | "preparing" | "approving" | "paying" | "success" | "error">("idle");
  const [errMsg, setErrMsg] = useState("");
  const [txHash, setTxHash] = useState("");
  const [isDemo, setIsDemo] = useState(false);

  const amountNgn = parseFloat(amountNgnStr) || 0;
  const amountStable = amountNgn / exchangeRate;

  const getPub = (cid: number) =>
    createPublicClient({ chain: cid === CELO_MAINNET_CHAIN_ID ? celo : celoSepolia, transport: http() });

  useEffect(() => {
    (async () => {
      if (typeof window === "undefined" || !window.ethereum) {
        setIsDemo(true);
        setAddress("0xDemoRiderWalletAddress777777777777777");
        setBalances({
          USDT: "150.00",
          USDm: "75.00",
          USDC: "50.00",
        });
        return;
      }
      try {
        const wc = createWalletClient({ chain: celoSepolia, transport: custom(window.ethereum) });
        const [addr] = await wc.requestAddresses();
        setAddress(addr);

        const cidHex = await window.ethereum.request({ method: "eth_chainId" });
        const cid = parseInt(cidHex as string, 16);
        setChainId(cid);

        // @ts-ignore
        if (window.ethereum.isMiniPay) {
          try {
            // @ts-ignore
            const r = await window.ethereum.request({ method: "minipay_getExchangeRate" });
            if (r) setExchangeRate(Number(r));
          } catch (_) {}
        }

        await fetchBalances(addr, cid);
      } catch (e) {
        console.error(e);
        setErrMsg("Wallet connection failed.");
      }
    })();
  }, []);

  const fetchBalances = async (addr: `0x${string}`, cid: number) => {
    const pub = getPub(cid);
    const tokens = TOKENS[cid] || TOKENS[CELO_ALFAJORES_CHAIN_ID];
    const result: { [s: string]: string } = {};
    let maxSym = tokens[0]?.symbol || "USDT";
    let maxVal = 0;

    await Promise.all(
      tokens.map(async (t) => {
        try {
          const raw = await pub.readContract({
            address: t.address, abi: ERC20_ABI, functionName: "balanceOf", args: [addr],
          });
          const human = Number(formatUnits(raw, t.decimals));
          result[t.symbol] = human.toString();
          if (human > maxVal) { maxVal = human; maxSym = t.symbol; }
        } catch {
          result[t.symbol] = "0";
        }
      })
    );
    setBalances(result);
    setSelectedToken(maxSym); // auto-pick highest balance (MiniPay requirement)
  };

  const handlePay = async () => {
    if (!address || !driver || amountStable <= 0) return;
    setStatus("preparing");
    setErrMsg("");

    try {
      const tokens = TOKENS[chainId] || TOKENS[CELO_ALFAJORES_CHAIN_ID];
      const token = tokens.find((t) => t.symbol === selectedToken);
      if (!token) throw new Error("Token config missing");

      const rawAmt = parseUnits(amountStable.toFixed(token.decimals), token.decimals);
      const userBal = parseUnits(balances[selectedToken] || "0", token.decimals);

      if (userBal < rawAmt) {
        if (confirm("Insufficient balance. Deposit more stablecoins?")) {
          window.location.href = "https://link.minipay.xyz/add_cash";
        }
        setStatus("idle");
        return;
      }

      if (isDemo) {
        setStatus("preparing");
        await new Promise((r) => setTimeout(r, 600));

        setStatus("approving");
        await new Promise((r) => setTimeout(r, 800));

        setStatus("paying");
        await new Promise((r) => setTimeout(r, 1000));

        const mockTxHash = "0x" + Array.from({ length: 64 }, () =>
          Math.floor(Math.random() * 16).toString(16)
        ).join("");

        await addTransaction({
          txHash: mockTxHash,
          driverAddress: driver,
          riderAddress: address,
          fiatAmount: amountNgn,
          stableAmount: amountStable,
          tokenSymbol: selectedToken,
        });

        await new Promise((r) => setTimeout(r, 1200));
        await updateTransactionStatus(mockTxHash, "confirmed");

        setBalances((prev) => {
          const current = parseFloat(prev[selectedToken] || "0");
          const next = Math.max(0, current - amountStable);
          return {
            ...prev,
            [selectedToken]: next.toString(),
          };
        });

        setTxHash(mockTxHash);
        setStatus("success");
        return;
      }

      const wc = createWalletClient({
        chain: chainId === CELO_MAINNET_CHAIN_ID ? celo : celoSepolia,
        transport: custom(window.ethereum!),
      });
      const pub = getPub(chainId);
      const gateway = GATEWAY_ADDRESSES[chainId] || "";
      let hash = "";

      if (gateway) {
        // Approve → payFare via gateway
        setStatus("approving");
        const allowance = await pub.readContract({
          address: token.address, abi: ERC20_ABI, functionName: "allowance",
          args: [address, gateway as `0x${string}`],
        });
        if (allowance < rawAmt) {
          const approveHash = await wc.sendTransaction({
            account: address,
            to: token.address,
            data: encodeFunctionData({ abi: ERC20_ABI, functionName: "approve", args: [gateway as `0x${string}`, rawAmt] }),
            feeCurrency: token.feeCurrencyAddress,
          });
          await pub.waitForTransactionReceipt({ hash: approveHash });
        }

        setStatus("paying");
        hash = await wc.sendTransaction({
          account: address,
          to: gateway as `0x${string}`,
          data: encodeFunctionData({ abi: GATEWAY_ABI, functionName: "payFare", args: [driver as `0x${string}`, rawAmt] }),
          feeCurrency: token.feeCurrencyAddress,
        });
      } else {
        // Direct ERC-20 transfer fallback
        setStatus("paying");
        hash = await wc.sendTransaction({
          account: address,
          to: token.address,
          data: encodeFunctionData({ abi: ERC20_ABI, functionName: "transfer", args: [driver as `0x${string}`, rawAmt] }),
          feeCurrency: token.feeCurrencyAddress,
        });
      }

      setTxHash(hash);
      await addTransaction({
        txHash: hash,
        driverAddress: driver,
        riderAddress: address,
        fiatAmount: amountNgn,
        stableAmount: amountStable,
        tokenSymbol: selectedToken,
      });

      const receipt = await pub.waitForTransactionReceipt({ hash: hash as `0x${string}` });
      if (receipt.status === "success") {
        await updateTransactionStatus(hash, "confirmed");
        setStatus("success");
      } else {
        await updateTransactionStatus(hash, "failed");
        throw new Error("Transaction reverted");
      }
    } catch (e: any) {
      setStatus("error");
      setErrMsg(e?.message?.slice(0, 120) || "Payment failed.");
    }
  };

  /* ─── Invalid QR ─── */
  if (!driver || amountNgn <= 0) {
    return (
      <div className="flex flex-col items-center gap-6 text-center py-8 animate-fade-in">
        <div className="w-14 h-14 rounded-full bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-400">
          <AlertTriangle size={24} />
        </div>
        <div>
          <h2 className="text-xl font-black text-white">Invalid Payment Link</h2>
          <p className="text-xs text-gray-400 mt-2 leading-relaxed">
            Scan a valid RidePay QR code from the driver's phone, or enter payment details manually.
          </p>
        </div>
        <button
          onClick={() => window.location.href = "/"}
          className="w-full h-12 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-bold text-xs flex items-center justify-center gap-2 border border-white/5 transition-all cursor-pointer mt-2"
        >
          Go Back to Home
        </button>
      </div>
    );
  }

  /* ─── Success ─── */
  if (status === "success") {
    return (
      <div className="flex flex-col items-center gap-6 text-center animate-fade-in py-2">
        <div className="relative">
          <div className="w-20 h-20 bg-emerald-500/10 border-2 border-emerald-500/30 rounded-full flex items-center justify-center animate-bounce-in">
            <CheckCircle2 size={44} className="text-emerald-400" />
          </div>
          <div className="absolute inset-0 rounded-full animate-ping bg-emerald-500/10 pointer-events-none" />
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 mb-1">Payment Sent</p>
          <h2 className="text-2xl font-black text-white tracking-tight">You're all set!</h2>
          <p className="text-xs text-gray-400 mt-1">Fare paid to your driver instantly.</p>
        </div>
        
        <div className="w-full premium-card-green border-emerald-500/20 rounded-3xl p-5 text-left relative overflow-hidden">
          <div className="absolute -right-4 -bottom-4 opacity-[0.05] pointer-events-none">
            <Zap size={80} />
          </div>
          <p className="text-[10px] uppercase tracking-widest text-emerald-400 font-bold mb-1.5">Amount Paid</p>
          <p className="text-4xl font-black text-white leading-none tracking-tight">₦{amountNgn.toLocaleString()}</p>
          <p className="text-xs text-gray-400 mt-2 font-semibold">{amountStable.toFixed(2)} {selectedToken}</p>
        </div>
        
        <button
          onClick={() => window.location.href = "/"}
          className="w-full h-14 glow-btn-green text-black font-extrabold text-base rounded-2xl transition-all cursor-pointer shadow-lg shadow-emerald-500/20"
        >
          Done
        </button>
      </div>
    );
  }

  /* ─── Token selector ─── */
  const tokens = TOKENS[chainId] || TOKENS[CELO_ALFAJORES_CHAIN_ID];

  return (
    <div className="flex flex-col justify-between h-full animate-fade-in">
      {isDemo && (
        <div className="mx-auto mb-4 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3.5 py-1 text-[9px] font-extrabold uppercase tracking-widest text-emerald-300 shadow-sm flex items-center gap-1.5 animate-pulse">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          Demo Mode (Desktop Sim)
        </div>
      )}
      {/* Amount */}
      <div className="text-center mb-5">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1.5">Confirm Fare</p>
        <div className="text-5xl font-black text-white flex justify-center items-baseline gap-1.5 leading-none tracking-tight">
          <span className="text-3xl font-extrabold text-gray-500">₦</span>
          {amountNgn.toLocaleString()}
        </div>
        <p className="text-xs text-gray-400 mt-2 font-semibold bg-white/3 border border-white/5 px-2.5 py-0.5 rounded-full inline-block">
          ≈ {amountStable.toFixed(2)} {selectedToken}
        </p>
      </div>

      {/* Driver card */}
      <div className="bg-white/2 border border-white/5 rounded-2xl px-4 py-3.5 flex items-center justify-between mb-5">
        <div>
          <p className="text-[9px] uppercase tracking-widest text-gray-500 font-bold">Driver Address</p>
          <p className="text-sm font-bold text-white mt-0.5 tracking-tight">
            {driver.slice(0, 10)}…{driver.slice(-8)}
          </p>
        </div>
        <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
          <Zap size={14} className="text-emerald-400" />
        </div>
      </div>

      {/* Token selector */}
      <div className="mb-5">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2 px-1">Select Asset</p>
        <div className="flex flex-col gap-2">
          {tokens.map((t) => {
            const bal = parseFloat(balances[t.symbol] || "0");
            const isSelected = selectedToken === t.symbol;
            return (
              <button
                key={t.symbol}
                id={`token-${t.symbol}`}
                onClick={() => setSelectedToken(t.symbol)}
                className={`flex items-center justify-between px-4 py-3.5 rounded-2xl border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-emerald-500/5 border-emerald-500 text-white shadow-sm shadow-emerald-500/5"
                    : "bg-white/2 border-white/5 text-gray-400 hover:border-white/10 hover:text-white"
                }`}
              >
                <span className="font-bold text-sm tracking-tight">{t.symbol}</span>
                <span className="text-xs font-semibold">Bal: {bal.toFixed(2)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fee note */}
      <p className="text-[10px] text-gray-600 text-center mb-5 font-semibold uppercase tracking-wider">
        Network fees paid in stablecoin
      </p>

      {/* Status message */}
      {status !== "idle" && (
        <div className="flex items-center justify-center gap-2 mb-3 text-xs font-bold animate-pulse">
          {status === "error" ? (
            <span className="text-red-400">{errMsg}</span>
          ) : (
            <>
              <Loader2 className="animate-spin text-emerald-400" size={14} />
              <span className="text-emerald-400 uppercase tracking-widest text-[10px]">
                {status === "preparing" ? "Preparing…" : status === "approving" ? "Approving Spend…" : "Signing Payment…"}
              </span>
            </>
          )}
        </div>
      )}

      {/* Pay button */}
      <button
        id="btn-pay"
        onClick={handlePay}
        disabled={status !== "idle" && status !== "error"}
        className="w-full h-14 glow-btn-green text-black font-extrabold text-base rounded-2xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-emerald-500/20 disabled:bg-white/5 disabled:border-white/5 disabled:text-gray-600 disabled:cursor-not-allowed"
      >
        <span>Confirm Payment</span>
        <ArrowRight size={18} />
      </button>
    </div>
  );
}

/* ─── Page Shell ─── */
export default function PayPage() {
  return (
    <main className="min-h-screen bg-[#060608] flex items-center justify-center p-4 relative overflow-hidden select-none">
      {/* Background neon glows */}
      <div className="absolute top-[-10%] left-[-20%] w-[80%] h-[60%] rounded-full bg-emerald-500/[0.04] blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-10%] w-[70%] h-[50%] rounded-full bg-indigo-500/[0.03] blur-[120px] pointer-events-none" />

      {/* Phone container */}
      <div className="relative w-full max-w-[390px] min-h-[780px] h-[88vh] premium-shell rounded-[3rem] p-6 shadow-2xl flex flex-col justify-between overflow-hidden">
        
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

        {/* Content */}
        <div className="flex-1 flex flex-col pt-1">
          {/* Header */}
          <div className="flex items-center gap-2 mb-6 flex-shrink-0 z-40">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shadow-md shadow-emerald-500/5">
              <Zap size={16} fill="currentColor" />
            </div>
            <div className="flex flex-col">
              <span className="font-black text-base tracking-tight text-white leading-none">RidePay</span>
              <span className="text-[8px] text-emerald-400 font-bold uppercase tracking-wider mt-0.5">Gateway</span>
            </div>
          </div>

          {/* Form */}
          <div className="flex-1 flex flex-col justify-center">
            <Suspense
              fallback={
                <div className="flex flex-col items-center justify-center flex-1 gap-3">
                  <Loader2 className="animate-spin text-emerald-400" size={24} />
                  <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Loading Gateway...</p>
                </div>
              }
            >
              <PayForm />
            </Suspense>
          </div>
        </div>

        <p className="text-center text-[9px] text-gray-600 font-semibold tracking-wide uppercase mt-4 flex-shrink-0">
          Powered by Celo + MiniPay
        </p>
      </div>
    </main>
  );
}
