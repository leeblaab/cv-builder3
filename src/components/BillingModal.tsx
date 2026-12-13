import React from "react";
import { CreditCard, X } from "lucide-react";

interface BillingModalProps {
  currentPlan: "free" | "pro" | "unlimited";
  usage: number;
  onClose: () => void;
  onUpgrade: (plan: "free" | "pro" | "unlimited") => Promise<void>;
}

export default function BillingModal({ currentPlan, usage, onClose }: BillingModalProps) {
  const planLabel = currentPlan === "free" ? "Free" : currentPlan === "pro" ? "Pro" : "Unlimited";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="billing-unavailable-title"
        className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
          <CreditCard className="h-5 w-5" />
        </div>

        <h2 id="billing-unavailable-title" className="text-lg font-bold text-slate-900">
          Subscription upgrades are not available yet
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          CV Builder is focusing on the professional CV creation experience. Paid plans and checkout will be introduced after the core product is ready.
        </p>

        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-500">Current access</span>
            <strong className="text-slate-900">{planLabel}</strong>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-slate-500">Recorded monthly usage</span>
            <strong className="text-slate-900">{usage}</strong>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          Return to CV Studio
        </button>
      </section>
    </div>
  );
}
