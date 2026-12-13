import React from "react";
import { motion } from "motion/react";
import { 
  Sparkles, 
  FileText, 
  CheckCircle, 
  ArrowRight, 
  Shield, 
  Zap, 
  Layers, 
  Cloud, 
  ChevronRight, 
  HelpCircle,
  TrendingUp,
  Download,
  Lock,
  Star
} from "lucide-react";

interface LandingPageProps {
  onStartTesting: () => void;
  onOpenAuth: (mode: "signin" | "signup") => void;
}

export default function LandingPage({ onStartTesting, onOpenAuth }: LandingPageProps) {
  const features = [
    {
      icon: <Sparkles className="w-5 h-5 text-emerald-600" />,
      title: "Contextual AI Tailoring",
      desc: "AI suggests clearer wording and surfaces relevant skills from the career information you provide."
    },
    {
      icon: <TrendingUp className="w-5 h-5 text-emerald-600" />,
      title: "Job-description Alignment",
      desc: "Review relevant and missing terms from a target job description. This is guidance, not a prediction of ATS acceptance."
    },
    {
      icon: <Layers className="w-5 h-5 text-emerald-600" />,
      title: "Multiple Layout Styles",
      desc: "Choose from the available CV layouts and review the result before exporting."
    },
    {
      icon: <Cloud className="w-5 h-5 text-emerald-600" />,
      title: "Autosave Cloud Sync",
      desc: "Profile changes are synchronized to your connected account after a short save delay; check the save status in the editor."
    }
  ];

  return (
    <div className="bg-[#f8fafc] text-slate-900 font-sans min-h-screen">
      {/* Navigation Rail */}
      <nav className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-100 px-4 md:px-8 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 text-white p-2 rounded-xl shadow-md shadow-emerald-600/10">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest block">AI-Driven Workflows</span>
              <h1 className="text-md font-bold text-gray-900 tracking-tight">AI CV Builder</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={onStartTesting}
              className="text-xs font-bold text-gray-600 hover:text-gray-900 px-3 py-1.5 transition cursor-pointer"
            >
              Test for Free
            </button>
            <button 
              onClick={() => onOpenAuth("signin")}
              className="text-xs font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 px-4 py-2 rounded-xl transition cursor-pointer"
              id="landing-signin-btn"
            >
              Sign In
            </button>
            <button 
              onClick={() => onOpenAuth("signup")}
              className="text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded-xl shadow-xs transition cursor-pointer"
              id="landing-register-btn"
            >
              Register
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-16 md:py-24 border-b border-slate-100 bg-white">
        <div className="max-w-7xl mx-auto px-4 md:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-xs font-bold"
            >
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              <span>Next-Gen ATS Parser V3.5</span>
            </motion.div>

            <motion.h1 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight leading-tight"
            >
              Tailor your CV to <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500">
                Any Job Description
              </span>{" "}
              instantly.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-slate-500 text-sm md:text-base leading-relaxed max-w-xl"
            >
              Stop sending generic resumes. Build a professional CV from your actual experience. Use AI-assisted job-description alignment to identify relevant strengths and areas to improve while keeping control of every claim.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="flex flex-wrap items-center gap-3 pt-2"
            >
              <button
                onClick={() => onOpenAuth("signup")}
                className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md transition cursor-pointer"
                id="hero-get-started"
              >
                <span>Create Free Account & Sync</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              
              <button
                onClick={onStartTesting}
                className="px-6 py-3 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                id="hero-test-free"
              >
                <span>Test for Free (No Sign Up)</span>
              </button>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="flex flex-wrap items-center gap-6 text-xs text-slate-400 font-semibold pt-4"
            >
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-emerald-500" />
                <span>Structured for clarity and readability</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-emerald-500" />
                <span>Preview your CV before exporting</span>
              </div>
            </motion.div>
          </div>

          {/* Interactive Visual Element */}
          <div className="lg:col-span-5 relative">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6 }}
              className="bg-slate-900 text-slate-100 rounded-3xl p-6 shadow-2xl relative border border-slate-800 overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl" />
              
              <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                </div>
                <span className="text-[10px] font-mono text-slate-500">ILLUSTRATIVE WORKFLOW</span>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-slate-800/40 border border-slate-800 rounded-2xl flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-xs text-white">Original CV Strength</h3>
                    <p className="text-[10px] text-slate-400 mt-0.5">Missing high-yield keywords</p>
                  </div>
                  <span className="text-sm font-black text-rose-400">42%</span>
                </div>

                <div className="flex justify-center my-2">
                  <div className="w-6 h-6 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <Zap className="w-3.5 h-3.5 animate-bounce" />
                  </div>
                </div>

                <div className="p-4 bg-emerald-950/20 border border-emerald-500/20 rounded-2xl flex items-center justify-between relative overflow-hidden">
                  <div className="absolute inset-0 bg-emerald-500/5 animate-pulse" />
                  <div>
                    <h3 className="font-bold text-xs text-emerald-400">Example: role alignment</h3>
                    <p className="text-[10px] text-emerald-500/80 mt-0.5">Optimized alignment complete</p>
                  </div>
                  <span className="text-base font-black text-emerald-400">Example</span>
                </div>
              </div>

              {/* Progress visual bar */}
              <div className="mt-6 space-y-1.5">
                <div className="flex justify-between text-[10px] font-semibold text-slate-400">
                  <span>Job-description alignment (illustrative)</span>
                  <span>No ATS outcome guaranteed</span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: "42%" }}
                    animate={{ width: "94%" }}
                    transition={{ duration: 1.5, delay: 0.2 }}
                    className="h-full bg-emerald-500"
                  />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Feature list */}
      <section className="py-20 max-w-7xl mx-auto px-4 md:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest block">Core Competencies</span>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Everything you need to build a clearer professional CV</h2>
          <p className="text-sm text-slate-500 leading-relaxed">We focus on clear structure, relevant content and readable layouts. No CV tool can guarantee an ATS outcome.</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feat, idx) => (
            <div key={idx} className="bg-white border border-slate-100 p-6 rounded-2xl shadow-xs space-y-4">
              <div className="p-3 bg-emerald-50 rounded-xl inline-block">
                {feat.icon}
              </div>
              <h3 className="text-sm font-bold text-slate-900">{feat.title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing is deferred until the core public product is validated. */}
      <section className="py-16 bg-slate-50 border-t border-b border-slate-100">
        <div className="max-w-3xl mx-auto px-4 md:px-8 text-center space-y-3">
          <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest">Product development</span>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Professional CV tools, built around your real experience</h2>
          <p className="text-sm text-slate-500 leading-relaxed">
            Paid plans and pricing will be introduced after the core CV creation, document export and account experience are ready for public use.
          </p>
        </div>
      </section>

      {/* Test for free promo CTA */}
      <section className="py-20 max-w-5xl mx-auto px-4 md:px-8 text-center">
        <div className="bg-slate-900 text-white rounded-3xl p-8 md:p-12 shadow-xl relative overflow-hidden border border-slate-800">
          <div className="absolute top-0 left-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl" />
          <div className="relative space-y-6 max-w-2xl mx-auto">
            <h2 className="text-2xl md:text-3xl font-black tracking-tight">Want to test the AI system first?</h2>
            <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
              Launch our interactive editor immediately. You can enter details, upload plain text, experience the automatic tailoring engine, and adjust templates completely for free. No registration required.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row justify-center items-center gap-3">
              <button
                onClick={onStartTesting}
                className="w-full sm:w-auto px-6 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition shadow-md cursor-pointer flex items-center justify-center gap-2"
                id="sandbox-cta-btn"
              >
                <Zap className="w-4 h-4" />
                <span>Launch Interactive Sandbox</span>
              </button>
              <button
                onClick={() => onOpenAuth("signup")}
                className="w-full sm:w-auto px-6 py-3.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4 text-emerald-400" />
                <span>Create Account</span>
              </button>
            </div>
            <p className="text-[10px] text-slate-400 font-medium">
              Note: Direct high-fidelity PDF downloading and permanent cloud syncing require a free registered account.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 py-10 bg-white">
        <div className="max-w-7xl mx-auto px-4 md:px-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-400 font-semibold">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">CV</div>
            <span>© 2026 AI CV Builder & Tailorer. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-6">
            <span className="hover:text-slate-600 cursor-pointer">Terms of Service</span>
            <span className="hover:text-slate-600 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-slate-600 cursor-pointer text-emerald-600 font-extrabold">Active</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
