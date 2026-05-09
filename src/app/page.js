"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { TextFlippingBoard } from "@/components/ui/text-flipping-board";

const MESSAGES = [
  "STAY HUNGRY \nSTAY IN BED \n- STEVE JOBS",
  "What did you get done this week?",
  "I burned ₹200 \nfor this shit.",
  "DONT WORRY \nBE HAPPY FFS.",
  "LADIES AND GENTLEMEN \nWELCOME TO EXPENSE TRACKER",
];

export default function LandingPage() {
  const [msgIdx, setMsgIdx] = useState(0);
  const { user } = useAuth();

  const next = useCallback(() => setMsgIdx((i) => (i + 1) % MESSAGES.length), []);

  useEffect(() => {
    const id = setInterval(next, 6000);
    return () => clearInterval(id);
  }, [next]);

  return (
    <div className="relative flex h-screen overflow-hidden flex-col items-center justify-center bg-black px-4 font-sans text-slate-200">
      
      {/* Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-emerald-600/20 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-teal-600/20 blur-[120px] pointer-events-none" />
      <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] rounded-full bg-green-600/10 blur-[100px] pointer-events-none" />

      {/* Grid Pattern Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center gap-4 w-full max-w-5xl">
        
        {/* Header Section */}
        <div className="text-center space-y-2 animate-in fade-in slide-in-from-bottom-4 duration-1000 ease-out">
          <div className="inline-flex items-center justify-center px-4 py-1 mb-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 backdrop-blur-sm shadow-[0_0_15px_-3px_rgba(16,185,129,0.2)]">
            <span className="text-[10px] md:text-xs font-semibold uppercase tracking-wider text-emerald-300">New & Improved</span>
          </div>
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Track Your Expenses <br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 via-teal-400 to-green-400 drop-shadow-sm">
              Like a Pro
            </span>
          </h1>
          <p className="text-xs md:text-base text-slate-400 max-w-xl mx-auto font-medium">
            The only finance tool you will ever need to manage your budgets, 
            track where your money goes, and chat with an AI advisor.
          </p>
        </div>

        {/* Flipping Board Wrapper - Reduced size to fit screen */}
        <div className="w-full max-w-2xl lg:max-w-3xl p-2 rounded-2xl bg-slate-900/80 border border-white/10 shadow-2xl shadow-emerald-500/10 animate-in fade-in zoom-in-95 duration-1000 delay-150 ease-out fill-mode-both">
          <TextFlippingBoard text={MESSAGES[msgIdx]} className="!shadow-none !bg-transparent dark:!shadow-none dark:!bg-transparent" />
        </div>

        {/* Action Buttons - Opaque & Solid */}
        <div className="flex flex-row items-center gap-4 mt-2 animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-300 ease-out fill-mode-both">
          {user ? (
            <Link
              href="/dashboard"
              className="px-8 py-3 bg-white hover:bg-slate-100 text-slate-900 rounded-lg font-bold text-sm tracking-wide shadow-lg transition-transform hover:-translate-y-1"
            >
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-sm tracking-wide shadow-lg shadow-emerald-500/20 transition-transform hover:-translate-y-1 flex items-center gap-2"
              >
                Login
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                  <path fillRule="evenodd" d="M3 10a.75.75 0 0 1 .75-.75h10.638L10.23 5.29a.75.75 0 1 1 1.04-1.08l5.5 5.25a.75.75 0 0 1 0 1.08l-5.5 5.25a.75.75 0 1 1-1.04-1.08l4.158-3.96H3.75A.75.75 0 0 1 3 10Z" clipRule="evenodd" />
                </svg>
              </Link>
              <Link
                href="/signup"
                className="px-8 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-bold text-sm tracking-wide shadow-lg transition-transform hover:-translate-y-1"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>

      </div>
    </div>
  );
}
