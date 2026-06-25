import React, { useState } from "react";
import { useFlow } from "../context/FlowContext";
import { 
  KeyRound, ShieldAlert, Sparkles, LogOut, CheckCircle2, 
  ArrowRight, Landmark, Lock, Mail, Server 
} from "lucide-react";
import { FinAnsLogo } from "./FinAnsLogo";

export function LicenseLockOverlay() {
  const {
    licenseStatus,
    licenseType,
    expiresAt,
    activateLicenseKey,
    startTrialLicense,
    logout
  } = useFlow();

  const [inputKey, setInputKey] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleActivate = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!inputKey.trim()) return;

    const res = activateLicenseKey(inputKey.trim());
    if (res.success) {
      setSuccessMsg(res.message + " Software unlocked! Enjoy using FLOW.");
      setTimeout(() => {
        // Full page reload or re-state trigger occurs naturally because licenseStatus transitions
      }, 1500);
    } else {
      setErrorMsg(res.message);
    }
  };

  const getOverlayMessage = () => {
    if (licenseStatus === "expired") {
      return {
        title: "Client Subscription Expired",
        desc: "Your yearly or monthly subscription license for FinAns Flow has reached its completion date. To continue using all workflow boards, daily logs, scheduler engines, and reporting, please enter an updated product subscription key below.",
        badge: "SUBSCRIPTION EXPIRED"
      };
    }
    if (licenseStatus === "trial_expired") {
      return {
        title: "14-Day Trial Completed",
        desc: "Thank you for trialing FinAns Flow! Your trial license period is now completed. To unlock full professional access to clients, staff management, and team modules, please enter a valid monthly, yearly, or lifetime permanent product activation key below.",
        badge: "TRIAL COMPLETED"
      };
    }
    return {
      title: "Product Activation Required",
      desc: "This software installation requires product activation before use. If you are an authorized seller or the end-client, please enter your valid 16-character license key below. Alternatively, start an instant 14-day free trial now.",
      badge: "UNLICENSED PRODUCT"
    };
  };

  const msg = getOverlayMessage();

  return (
    <div className="fixed inset-0 z-55 flex items-center justify-center p-4 bg-[#090a0f]/95 backdrop-blur-md select-none">
      
      {/* Background ambient accents */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-rose-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-lg bg-[#11141a] border border-slate-800 rounded-[32px] p-8 shadow-2xl shadow-black/80 space-y-6 text-slate-300">
        
        {/* LOGO AND WARNING BADGE */}
        <div className="text-center space-y-3.5">
          <div className="flex justify-center items-center gap-2 mb-1.5 select-none">
            <FinAnsLogo size={42} strokeWidth={9} className="text-white hover:scale-105 transition-transform" />
            <div className="flex flex-col text-left">
              <div className="flex items-center font-display leading-none">
                <span className="font-extrabold text-white text-lg tracking-wide">FIN.ANS</span>
                <span className="font-black text-sky-400 text-lg ml-1.5 tracking-wider italic bg-gradient-to-r from-sky-400 to-sky-500 bg-clip-text text-transparent">FLOW</span>
              </div>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Enterprise Suite</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] font-mono font-black uppercase rounded-full tracking-wider animate-pulse">
            <Lock size={10} />
            {msg.badge}
          </span>
        </div>

        {/* DETAILS SECTION */}
        <div className="space-y-2 text-center">
          <h3 className="text-lg font-bold text-white tracking-tight">{msg.title}</h3>
          <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
            {msg.desc}
          </p>
        </div>

        {/* ALERTS */}
        {successMsg && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold rounded-2xl flex items-center gap-2 animate-bounce">
            <CheckCircle2 size={14} className="shrink-0 animate-pulse" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold rounded-2xl flex items-center gap-2">
            <ShieldAlert size={14} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* ACTIVATION INPUT FORM */}
        <form onSubmit={handleActivate} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider text-center">
              🔑 ENTER YOUR PRODUCT SUBSCRIPTION KEY
            </label>
            <input
              type="text"
              placeholder="FLOW-XXXX-XXXX-XXXX"
              value={inputKey}
              onChange={(e) => {
                setInputKey(e.target.value);
                setErrorMsg("");
              }}
              className="w-full bg-slate-950 text-slate-100 placeholder-slate-700 text-sm py-3 px-4 rounded-2xl border border-slate-800 text-center font-mono focus:outline-none focus:border-sky-500 transition-colors uppercase tracking-widest"
            />
          </div>

          <button
            type="submit"
            disabled={!inputKey.trim()}
            className="w-full py-3 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs uppercase tracking-wider rounded-2xl transition-all shadow-lg hover:shadow-sky-500/10 active:scale-[0.99] disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            Submit Activation Key
            <ArrowRight size={13} />
          </button>
        </form>

        {/* ALTERNATIVE ACTION: START TRIAL FOR UNLICENSED ONLY */}
        {licenseStatus === "unlicensed" && (
          <div className="pt-1.5 text-center">
            <span className="text-[10px] text-slate-500 font-mono block mb-2 uppercase">Don't have a code?</span>
            <button
              onClick={startTrialLicense}
              className="px-4 py-2 bg-gradient-to-r from-sky-600/10 to-blue-600/10 hover:from-sky-500/20 hover:to-blue-500/20 border border-sky-500/20 hover:border-sky-500/30 text-sky-400 font-bold text-xs rounded-xl transition-all uppercase flex items-center gap-1.5 mx-auto cursor-pointer"
            >
              <Sparkles size={12} />
              Activate 14-Day Free Trial
            </button>
          </div>
        )}

        {/* FOOTER CONTACT & LOGOUT BUTTON */}
        <div className="pt-5 border-t border-slate-800/80 flex justify-between items-center text-[10px] text-slate-500 font-medium">
          <div className="flex items-center gap-1.5">
            <Mail size={11} className="text-slate-600" />
            <span>Support: <strong className="text-slate-400">sales@finansflow.com</strong></span>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-1 text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
          >
            <LogOut size={11} />
            Logout System
          </button>
        </div>

      </div>
    </div>
  );
}
