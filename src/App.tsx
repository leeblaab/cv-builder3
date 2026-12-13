import React, { useState, useEffect, useRef } from "react";
import { Sparkles, FileText, UploadCloud, Edit3, Settings2, Printer, Check, Copy, Download, RefreshCw, Layers, Loader2, LogOut, Cloud, CloudOff, Lock, Info, Library } from "lucide-react";
import { CVData, CVTemplateId, TailoredCVResult, TemplateStyle } from "./types";
import { initialCV, sampleJobDescription } from "./initialCV";
import CVForm from "./components/CVForm";
import CVImport from "./components/CVImport";
import CVDocumentPreview from "./components/CVDocumentPreview";
import CVLibrary from "./components/CVLibrary";
import JobTailor from "./components/JobTailor";
import TailoredResult from "./components/TailoredResult";
import { buildCVPdf, sanitizePdfFilename } from "./utils/cvPdf";
import { User } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "./supabase";
import AuthScreen from "./components/AuthScreen";
import LandingPage from "./components/LandingPage";
import BillingModal from "./components/BillingModal";
import { createSerialTaskQueue } from "./utils/serialTaskQueue";
import useCvWorkspace from "./hooks/useCvWorkspace";
import {
  createWorkspaceDocument,
  duplicateWorkspaceDocument,
  renameWorkspaceDocument,
  deleteWorkspaceDocument,
  archiveWorkspaceDocument,
  restoreWorkspaceDocument,
  setActiveWorkspaceDocument,
  updateWorkspaceMasterProfile,
} from "./utils/cvWorkspace";
import {
  commitActiveDocument,
  documentEditorContent,
  documentThemeStyle,
} from "./utils/cvWorkspaceSync";
import { PLAN_LIMITS, getLocalUsage, setLocalUsage, type PlanId } from "./utils/usageLimits";

export default function App() {
  const [cvData, setCVData] = useState<CVData>(initialCV);
  const [tailorResult, setTailorResult] = useState<TailoredCVResult | null>(null);
  const [activeTab, setActiveTab] = useState<"edit" | "import" | "tailor">("edit");
  const [previewStyle, setPreviewStyle] = useState<TemplateStyle>("modern");
  const [pdfTemplate, setPdfTemplate] = useState<CVTemplateId>("ats-professional");
  const [previewData, setPreviewData] = useState<"original" | "tailored">("original");

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cloudSaving, setCloudSaving] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [loadCompleted, setLoadCompleted] = useState(false);
  const [isPdfGenerating, setIsPdfGenerating] = useState(false);
  const saveQueue = useRef(createSerialTaskQueue());
  const saveRevision = useRef(0);

  // Subscription Plans & Usage states
  const [userPlan, setUserPlan] = useState<"free" | "pro" | "unlimited">("free");
  const [monthlyUsage, setMonthlyUsage] = useState<number>(() => getLocalUsage());
  const [showBillingModal, setShowBillingModal] = useState(false);
  const [showRegisterRequiredModal, setShowRegisterRequiredModal] = useState(false);

  // Guest Mode Sandbox & Auth triggers
  const [isGuestMode, setIsGuestMode] = useState(false);
  const [showAuthMode, setShowAuthMode] = useState<"signin" | "signup" | null>(null);

  // Workspace view: the editor or the CV Library panel
  const [workspaceView, setWorkspaceView] = useState<"editor" | "library">("editor");
  // When true, the editor form is bound to the Master Profile instead of a CV document
  const [editingMaster, setEditingMaster] = useState(false);

  // CV workspace (Phase 2): Master Profile + documents, browser-local storage.
  const { workspace, setWorkspace, activeDocument } = useCvWorkspace(user, isGuestMode, cvData);

  // Monitor Supabase auth state (single hydration path — Phase 1 consolidation).
  useEffect(() => {
    if (!supabaseConfigured) {
      // No Supabase env: cloud auth/sync are off; local editing and the guest
      // sandbox keep working without a live session. Quota comes from the
      // browser-local monthly counter.
      setAuthLoading(false);
      setMonthlyUsage(getLocalUsage());
      return;
    }

    const hydrateFromSession = async (currentUser: User | null) => {
      setUser(currentUser);
      if (!currentUser) {
        setAuthLoading(false);
        setLoadCompleted(false);
        setTailorResult(null);
        setUserPlan("free");
        // Signed out / guest: quota comes from the browser-local counter.
        setMonthlyUsage(getLocalUsage());
        return;
      }
      setAuthLoading(true);
      try {
        const { data, error } = await supabase
          .from("users")
          .select("*")
          .eq("id", currentUser.id)
          .single();

        if (error && error.code !== "PGRST116") {
          throw error;
        }

        if (data) {
          if (data.cv_data) {
            setCVData(data.cv_data);
          }
          if (data.tailor_result) {
            setTailorResult(data.tailor_result);
          }
          setUserPlan((data.plan as "free" | "pro" | "unlimited") ?? "free");
          // Supabase-configured builds use the cloud counter; unconfigured
          // builds fall back to the browser-local one.
          setMonthlyUsage(
            typeof data.monthly_usage === "number" ? data.monthly_usage : 0
          );
        } else {
          // First time user, save default sample cvData
          const { error: insertError } = await supabase
            .from("users")
            .insert({
              id: currentUser.id,
              cv_data: initialCV,
              plan: "free",
              monthly_usage: 0,
              updated_at: new Date().toISOString()
            });
          if (insertError) throw insertError;
          setUserPlan("free");
          setMonthlyUsage(0);
        }
      } catch (error) {
        console.error("Error loading user profile from Supabase:", error);
      } finally {
        setLoadCompleted(true);
        setAuthLoading(false);
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      void hydrateFromSession(session?.user ?? null);
    });

    // getSession() fires an INITIAL_SESSION event through the same listener,
    // so hydration runs exactly once per identity change. Unsubscribe cancels
    // any in-flight hydration when the component goes away.
    void supabase.auth.getSession();

    return () => subscription.unsubscribe();
  }, []);

  // Debounce edits, then serialize cloud writes so an older slow request
  // can never finish after and overwrite a newer CV snapshot.
  useEffect(() => {
    if (!user || !loadCompleted) return;

    const revision = ++saveRevision.current;
    const userId = user.id;
    const cvSnapshot = cvData;
    const tailorSnapshot = tailorResult;
    setCloudSaving(supabaseConfigured ? "saving" : "idle");

    const delayDebounceFn = setTimeout(() => {
      if (!supabaseConfigured) {
        setCloudSaving("idle");
        return;
      }
      void saveQueue.current.enqueue(async () => {
        const { error } = await supabase
          .from("users")
          .update({
            cv_data: cvSnapshot,
            tailor_result: tailorSnapshot,
            updated_at: new Date().toISOString()
          })
          .eq("id", userId);
        if (error) throw error;
      }).then(() => {
        if (saveRevision.current === revision) setCloudSaving("saved");
      }).catch((error) => {
        console.error("Error auto-saving to Supabase:", error);
        if (saveRevision.current === revision) setCloudSaving("error");
      });
    }, 1500);

    return () => clearTimeout(delayDebounceFn);
  }, [cvData, tailorResult, user, loadCompleted]);

  // Mirror live editor edits into the active workspace document (debounced).
  // The workspace store is browser-local; the legacy cloud autosave above is
  // unchanged. Master-profile edit mode is committed explicitly via its banner.
  useEffect(() => {
    if (!workspace || !activeDocument || editingMaster) return;
    if (cvData === activeDocument.cvData) return;
    const timer = setTimeout(() => {
      setWorkspace((current) => {
        if (!current || !current.activeDocumentId || current.activeDocumentId !== workspace.activeDocumentId) return current;
        const tailored = previewData === "tailored" ? tailorResult : null;
        const withTailor = commitActiveDocument(current, cvData, tailored, {
          previewStyle,
          templateId: pdfTemplate,
        });
        // Keep the version number stable for keystroke-level mirrors;
        // commitActiveDocument already stamped updatedAt and the tailor snapshot.
        const previous = workspace.documents.find((doc) => doc.id === current.activeDocumentId);
        if (!previous) return withTailor;
        return {
          ...withTailor,
          documents: withTailor.documents.map((doc) =>
            doc.id === current.activeDocumentId ? { ...doc, version: previous.version } : doc
          ),
        };
      });
    }, 800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cvData, tailorResult, previewData, previewStyle, pdfTemplate, editingMaster, workspace?.activeDocumentId, Boolean(workspace)]);

  // Success hook when Gemini parses raw text CV
  const handleImportSuccess = (parsedData: CVData) => {
    setCVData(parsedData);
    setTailorResult(null); // Reset previous tailoring since base CV has changed
    setPreviewData("original");
    setActiveTab("edit");
  };

  // Success hook when CV is tailored to job description
  const handleTailorSuccess = (result: TailoredCVResult) => {
    setTailorResult(result);
    setPreviewData("tailored");
    
    // Tailoring consumes quota for guests too (tracked in the browser-local
    // counter when Supabase is unconfigured); registered users use the cloud.
    incrementUsage();

    // Scroll automatically down to result
    setTimeout(() => {
      document.getElementById("tailored-result-analytics")?.scrollIntoView({ behavior: "smooth" });
    }, 150);
  };

  // Reset tailoring state
  const handleResetTailor = () => {
    setTailorResult(null);
    setPreviewData("original");
    setActiveTab("tailor");
  };

  // ---- CV Library (workspace) handlers -------------------------------------

  const handleOpenDocument = (documentId: string) => {
    if (!workspace || !activeDocument) return;
    const committed = commitActiveDocument(workspace, cvData, previewData === "tailored" ? tailorResult : null, {
      previewStyle,
      templateId: pdfTemplate,
    });
    const next = setActiveWorkspaceDocument(committed, documentId);
    const opened = next.documents.find((doc) => doc.id === documentId)!;
    setWorkspace(next);
    setCVData(documentEditorContent(opened).cvData);
    setTailorResult(null);
    setPreviewData("original");
    setPdfTemplate(opened.templateId);
    setPreviewStyle(documentThemeStyle(opened));
    setWorkspaceView("editor");
    setActiveTab("edit");
  };

  const handleCreateFromMaster = (title: string, targetRole: string) => {
    if (!workspace) return;
    try {
      const committed = commitActiveDocument(workspace, cvData, previewData === "tailored" ? tailorResult : null, {
        previewStyle,
        templateId: pdfTemplate,
      });
      const next = createWorkspaceDocument(committed, {
        title,
        targetRole,
        templateId: pdfTemplate,
        // Carry the current editor theme when it maps onto a workspace theme.
        themeId: previewStyle === "classic" || previewStyle === "modern" ? previewStyle : undefined,
      });
      setWorkspace(next);
      const created = next.documents.find((doc) => doc.id === next.activeDocumentId)!;
      setCVData(documentEditorContent(created).cvData);
      setTailorResult(null);
      setPreviewData("original");
      setPdfTemplate(created.templateId);
      setPreviewStyle(documentThemeStyle(created));
      setWorkspaceView("editor");
      setActiveTab("edit");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Could not create the document.");
    }
  };

  const handleDuplicateDocument = (documentId: string) => {
    if (!workspace) return;
    try {
      const committed = commitActiveDocument(workspace, cvData, previewData === "tailored" ? tailorResult : null, {
        previewStyle,
        templateId: pdfTemplate,
      });
      const next = duplicateWorkspaceDocument(committed, documentId);
      setWorkspace(next);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Could not duplicate the document.");
    }
  };

  const handleRenameDocument = (documentId: string, title: string) => {
    if (!workspace) return;
    setWorkspace(renameWorkspaceDocument(workspace, documentId, title));
  };

  const handleDeleteDocument = (documentId: string) => {
    if (!workspace) return;
    const next = deleteWorkspaceDocument(workspace, documentId);
    setWorkspace(next);
    if (!next.activeDocumentId) {
      setWorkspaceView("library");
    } else if (documentId === workspace.activeDocumentId) {
      const reopened = next.documents.find((doc) => doc.id === next.activeDocumentId)!;
      setCVData(documentEditorContent(reopened).cvData);
      setTailorResult(null);
      setPreviewData("original");
      setPdfTemplate(reopened.templateId);
      setPreviewStyle(documentThemeStyle(reopened));
    }
  };

  const handleArchiveDocument = (documentId: string) => {
    if (!workspace) return;
    const next = archiveWorkspaceDocument(workspace, documentId);
    setWorkspace(next);
    if (!next.activeDocumentId) {
      setWorkspaceView("library");
    }
  };

  const handleRestoreDocument = (documentId: string) => {
    if (!workspace) return;
    setWorkspace(restoreWorkspaceDocument(workspace, documentId));
  };

  const handleEditMaster = () => {
    if (!workspace || !activeDocument) return;
    // Editing the master profile is done through the same editor form, so we
    // load the master payload into the editor and mark the workspace pointer.
    setCVData(JSON.parse(JSON.stringify(workspace.masterProfile.profileData)) as CVData);
    setEditingMaster(true);
    setWorkspaceView("editor");
    setActiveTab("edit");
  };

  const handleCommitMasterFromEditor = () => {
    if (!workspace) return;
    setWorkspace(updateWorkspaceMasterProfile(workspace, cvData));
    setEditingMaster(false);
    setWorkspaceView("library");
  };

  // Standard web print utility targeting the CV element
  const handlePrint = () => {
    if (isGuestMode) {
      setShowRegisterRequiredModal(true);
      return;
    }

    // Check registered limits
    const limit = getLimitForPlan(userPlan);
    if (monthlyUsage >= limit) {
      setShowBillingModal(true);
      return;
    }

    const origTitle = document.title;
    document.title = `${cvData.personalInfo?.fullName || "Resume"}_CV`;
    window.print();
    document.title = origTitle;
    incrementUsage();
  };

  // Native PDF exporter utilizing html2canvas + jsPDF
  const handleDownloadPDF = async () => {
    if (isGuestMode) {
      setShowRegisterRequiredModal(true);
      return;
    }

    // Check registered limits
    const limit = getLimitForPlan(userPlan);
    if (monthlyUsage >= limit) {
      setShowBillingModal(true);
      return;
    }

    setIsPdfGenerating(true);

    try {
      const activeCV = previewData === "tailored" && tailorResult
        ? tailorResult.tailoredCV
        : cvData;
      const suffix = previewData === "tailored" ? "_Tailored_CV" : "_CV";
      const pdf = await buildCVPdf(activeCV, previewStyle, pdfTemplate);
      // Prefer the active document title so multi-CV libraries export
      // distinguishable files; fall back to the candidate's name.
      const documentTitle = !editingMaster && activeDocument ? activeDocument.title : null;
      pdf.save(sanitizePdfFilename(documentTitle || activeCV.personalInfo?.fullName || "Resume", suffix));

      // Usage is recorded only after the browser save action succeeds.
      incrementUsage();
    } catch (error) {
      console.error("Failed to generate PDF:", error);
      alert("We couldn't generate the PDF. Please try again or use the Print option.");
    } finally {
      setIsPdfGenerating(false);
    }
  };

  // Quick reset to initial template
  const handleResetToDefault = () => {
    if (window.confirm("Are you sure you want to load the sample template? This will replace your current edits.")) {
      setCVData(initialCV);
      setTailorResult(null);
      setPreviewData("original");
    }
  };

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      setIsGuestMode(false);
      setShowAuthMode(null);
    } catch (err) {
      console.error("Sign out error:", err);
    }
  };

  const getLimitForPlan = (plan: PlanId) => PLAN_LIMITS[plan];

  const incrementUsage = async () => {
    const newUsage = monthlyUsage + 1;
    setMonthlyUsage(newUsage);

    // Guests and Supabase-unconfigured builds track quota browser-locally.
    if (!user || !supabaseConfigured) {
      setLocalUsage(newUsage);
      return;
    }

    try {
      const { error } = await supabase
        .from("users")
        .update({
          monthly_usage: newUsage,
          updated_at: new Date().toISOString()
        })
        .eq("id", user.id);
      if (error) throw error;
    } catch (e) {
      console.error("Failed to increment usage in cloud:", e);
    }
  };

  const handleUpgradePlan = async (newPlan: "free" | "pro" | "unlimited") => {
    if (!user) return;
    try {
      const { error } = await supabase
        .from("users")
        .update({
          plan: newPlan,
          monthly_usage: 0, // reset quota upon successful subscription upgrade!
          updated_at: new Date().toISOString()
        })
        .eq("id", user.id);
      if (error) throw error;

      setUserPlan(newPlan);
      setMonthlyUsage(0);
      setLocalUsage(0);
    } catch (err) {
      console.error("Failed to complete mock upgrade:", err);
      throw err;
    }
  };

  const handleBeforeTailor = () => {
    // Guests get the free-tier quota, tracked in the browser-local counter.
    const limit = getLimitForPlan(userPlan);
    if (monthlyUsage >= limit) {
      if (isGuestMode) {
        setShowRegisterRequiredModal(true);
      } else {
        setShowBillingModal(true);
      }
      return false; // prevent tailoring API trigger
    }
    return true; // allowed
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
          <span className="text-xs font-bold text-slate-500 uppercase tracking-widest animate-pulse">
            Verifying secure session...
          </span>
        </div>
      </div>
    );
  }

  // Render Landing Page or Auth screen if not logged in and not in sandbox test mode
  if (!user && !isGuestMode) {
    if (showAuthMode !== null) {
      return (
        <AuthScreen 
          initialIsSignUp={showAuthMode === "signup"} 
          onClose={() => setShowAuthMode(null)} 
        />
      );
    }
    return (
      <LandingPage 
        onStartTesting={() => setIsGuestMode(true)} 
        onOpenAuth={(mode) => setShowAuthMode(mode)} 
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans pb-16">
      {/* HEADER BAR */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-100 shadow-xs px-4 md:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 text-white p-2.5 rounded-xl shadow-md shadow-emerald-600/10">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest block">AI-Driven Workflows</span>
              <h1 className="text-xl font-black text-gray-900 tracking-tight">AI CV Builder & Tailorer</h1>
            </div>
          </div>

          {/* Sync status, profile and logout */}
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-3 md:gap-4">
            {isGuestMode ? (
              <>
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-100 rounded-xl text-xs font-semibold text-amber-700">
                  <Info className="w-4 h-4 text-amber-500" />
                  <span>Sandbox Guest Mode</span>
                  <span className="text-[10px] bg-amber-600 text-white px-1.5 py-0.5 rounded-sm font-semibold">
                    {monthlyUsage} / {getLimitForPlan(userPlan)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAuthMode("signin")}
                  className="px-3.5 py-1.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition cursor-pointer"
                  id="header-signin-btn"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setShowAuthMode("signup")}
                  className="px-3.5 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-xs transition cursor-pointer"
                  id="header-register-btn"
                >
                  Register Free
                </button>
              </>
            ) : user ? (
              <>
                {/* Cloud saving status */}
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-xl text-xs font-semibold text-slate-600">
                  {cloudSaving === "saving" && (
                    <>
                      <Cloud className="w-4 h-4 text-emerald-500 animate-pulse" />
                      <span className="text-emerald-600 font-medium animate-pulse">Saving to Cloud...</span>
                    </>
                  )}
                  {cloudSaving === "saved" && (
                    <>
                      <Check className="w-4 h-4 text-emerald-500" />
                      <span className="text-slate-600 font-medium">All changes synced</span>
                    </>
                  )}
                  {cloudSaving === "error" && (
                    <>
                      <CloudOff className="w-4 h-4 text-rose-500" />
                      <span className="text-rose-600 font-medium">Sync offline</span>
                    </>
                  )}
                  {cloudSaving === "idle" && (
                    <>
                      <Cloud className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-500">Cloud Connected</span>
                    </>
                  )}
                </div>

                {/* Subscription Plan Badge - Click to open Billing Manager */}
                <button
                  type="button"
                  onClick={() => setShowBillingModal(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100/60 rounded-xl text-xs font-black text-emerald-700 transition cursor-pointer"
                  id="header-plan-badge-btn"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span className="capitalize">{userPlan} Plan</span>
                  <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.5 rounded-sm ml-1 font-semibold">
                    {monthlyUsage} / {getLimitForPlan(userPlan)}
                  </span>
                </button>

                {/* Profile badge */}
                <div className="flex items-center gap-2 px-3.5 py-1.5 bg-slate-100/55 border border-slate-200/50 rounded-xl text-xs font-bold text-slate-700">
                  <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] uppercase font-black">
                    {user.email ? user.email.charAt(0) : "U"}
                  </div>
                  <span className="max-w-[120px] truncate">{user.email}</span>
                </div>
              </>
            ) : null}

            <button
              type="button"
              onClick={handleResetToDefault}
              className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-xl flex items-center gap-1 transition cursor-pointer border border-transparent"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Load Sample</span>
            </button>

            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="px-3.5 py-1.5 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl flex items-center gap-1.5 transition cursor-pointer border border-transparent"
                id="header-logout-btn"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {isGuestMode && (
        <div className="bg-amber-50 text-amber-900 border-b border-amber-200/60 py-3 px-4 md:px-8 text-xs font-semibold flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="bg-amber-600 text-white font-extrabold uppercase text-[9px] tracking-wider px-2 py-0.5 rounded-sm shrink-0">Sandbox Mode</span>
            <p>You are testing the CV tailorer for free! Register a free account to unlock high-fidelity PDF downloads and keep changes synced.</p>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end shrink-0">
            <button
              type="button"
              onClick={() => setShowAuthMode("signup")}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-1.5 rounded-xl cursor-pointer transition shadow-xs"
            >
              Register Free
            </button>
            <button
              type="button"
              onClick={() => setIsGuestMode(false)}
              className="text-slate-500 hover:text-slate-800 font-bold transition cursor-pointer"
            >
              Exit Sandbox
            </button>
          </div>
        </div>
      )}

      {/* CORE WORKSPACE */}
      <main className="max-w-7xl mx-auto px-4 md:px-8 mt-8 grid lg:grid-cols-12 gap-8">
        {/* Left Column: Input Panel, Tab Controls, Importers */}
        <section className="lg:col-span-6 space-y-6" id="cv-inputs-section">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
            {/* Nav Tabs */}
            <div className="flex border-b border-gray-100 bg-gray-50/50 p-1">
              <button
                type="button"
                onClick={() => setActiveTab("edit")}
                className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  activeTab === "edit"
                    ? "bg-white text-gray-900 shadow-xs"
                    : "text-gray-500 hover:text-gray-800"
                }`}
                id="tab-edit-cv"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>1. Edit CV Profile</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("import")}
                className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  activeTab === "import"
                    ? "bg-white text-gray-900 shadow-xs"
                    : "text-gray-500 hover:text-gray-800"
                }`}
                id="tab-import-cv"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Import Text Resume</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("tailor")}
                className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  activeTab === "tailor"
                    ? "bg-white text-gray-900 shadow-xs"
                    : "text-gray-500 hover:text-gray-800"
                }`}
                id="tab-tailor-cv"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                <span>2. Tailor to Job</span>
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceView("library")}
                className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  workspaceView === "library"
                    ? "bg-white text-gray-900 shadow-xs"
                    : "text-gray-500 hover:text-gray-800"
                }`}
                id="tab-cv-library"
              >
                <Library className="w-3.5 h-3.5" />
                <span>CV Library</span>
              </button>
            </div>

            {/* Tab Body contents */}
            <div className="p-5">
              {workspaceView === "library" && (
                workspace ? (
                  <CVLibrary
                    workspace={workspace}
                    onOpenDocument={handleOpenDocument}
                    onCreateFromMaster={handleCreateFromMaster}
                    onDuplicate={handleDuplicateDocument}
                    onRename={handleRenameDocument}
                    onDelete={handleDeleteDocument}
                    onArchive={handleArchiveDocument}
                    onRestore={handleRestoreDocument}
                    onEditMaster={handleEditMaster}
                  />
                ) : (
                  <p className="text-xs text-gray-500">Loading your CV library…</p>
                )
              )}

              {workspaceView === "editor" && activeTab === "edit" && (
                <div className="space-y-4">
                  {editingMaster && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3" id="master-edit-banner">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                        <Layers className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Editing your Master Profile (v{workspace?.masterProfile.version ?? 1}). Saving here updates the source; existing CV documents stay untouched.</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleCommitMasterFromEditor}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer transition"
                          id="master-edit-save"
                        >
                          Save Master
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!workspace || !activeDocument) return;
                            setCVData(JSON.parse(JSON.stringify(activeDocument.cvData)) as CVData);
                            setEditingMaster(false);
                          }}
                          className="px-3 py-1.5 rounded-xl border border-gray-200 text-gray-600 hover:text-gray-900 font-bold cursor-pointer transition"
                          id="master-edit-cancel"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="flex justify-between items-center mb-1">
                    <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider">
                      {editingMaster ? "Master Profile Editor" : `Manual Profile Editor${activeDocument ? ` — ${activeDocument.title}` : ""}`}
                    </h3>
                    <p className="text-xs text-gray-400">Fill details or import to autopopulate.</p>
                  </div>
                  <CVForm cvData={cvData} onChange={(newCV) => setCVData(newCV)} />
                </div>
              )}

              {workspaceView === "editor" && activeTab === "import" && (
                <CVImport onImportSuccess={handleImportSuccess} />
              )}

              {workspaceView === "editor" && activeTab === "tailor" && (
                <JobTailor
                  cvData={cvData}
                  onTailoringComplete={handleTailorSuccess}
                  sampleJob={sampleJobDescription}
                  onBeforeTailor={handleBeforeTailor}
                />
              )}
            </div>
          </div>

          {/* AI Tailoring Analysis Report Box (rendered below actions if complete) */}
          {tailorResult && (
            <TailoredResult
              analysis={tailorResult.analysis}
              onReset={handleResetTailor}
              onPrint={handlePrint}
              onDownloadPDF={handleDownloadPDF}
              isPdfGenerating={isPdfGenerating}
              cvData={previewData === "tailored" ? tailorResult.tailoredCV : cvData}
            />
          )}
        </section>

        {/* Right Column: Live CV Interactive Preview */}
        <section className="lg:col-span-6 space-y-6" id="cv-preview-section">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-5 space-y-5 sticky top-24">
            {/* Toolbar for styling */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
              <div className="flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-gray-400" />
                <span className="text-xs font-extrabold text-gray-600 uppercase tracking-widest">Interactive Preview Settings</span>
              </div>

              {/* Toggle switch for Original vs Tailored (if tailored) */}
              {tailorResult && (
                <div className="flex bg-gray-100 p-1 rounded-xl" id="preview-version-toggle">
                  <button
                    type="button"
                    onClick={() => setPreviewData("original")}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      previewData === "original" ? "bg-white text-gray-900 shadow-xs" : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    Original CV
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewData("tailored")}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                      previewData === "tailored" ? "bg-emerald-600 text-white shadow-xs" : "text-emerald-600 hover:text-emerald-700 font-bold"
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Tailored CV</span>
                  </button>
                </div>
              )}
            </div>

            {/* Template Selector Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-gray-400">Theme:</span>
              {(["classic", "modern", "tech", "creative"] as TemplateStyle[]).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setPreviewStyle(style)}
                  className={`px-3 py-1 rounded-full text-xs font-bold capitalize cursor-pointer transition-all border ${
                    previewStyle === style
                      ? "bg-gray-900 text-white border-gray-900"
                      : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                  }`}
                  id={`template-btn-${style}`}
                >
                  {style}
                </button>
              ))}
            </div>

            {/* LIVE CANVAS CONTAINER */}
            <div className="relative border border-gray-100 rounded-xl bg-gray-50/50 p-2 md:p-4 max-h-[800px] overflow-y-auto shadow-inner">
              <CVDocumentPreview
                cvData={previewData === "tailored" && tailorResult ? tailorResult.tailoredCV : cvData}
                style={previewStyle}
                template={pdfTemplate}
              />
            </div>

            {/* Quick Export controls */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-gray-500 border-t border-gray-100 pt-4 mt-2">
              <span className="hidden sm:inline">Preview mirrors the selected PDF layout and theme.</span>
              <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-end">
                <label className="flex items-center gap-2 text-gray-600 font-semibold">
                  <span>Layout</span>
                  <select
                    value={pdfTemplate}
                    onChange={(event) => setPdfTemplate(event.target.value as CVTemplateId)}
                    className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    aria-label="Choose PDF layout"
                    id="pdf-template-select"
                  >
                    <option value="ats-professional">ATS Professional</option>
                    <option value="executive">Executive</option>
                  </select>
                </label>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 text-gray-600 hover:text-gray-900 hover:underline font-semibold cursor-pointer"
                  id="preview-print-trigger-btn"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Fallback</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPDF}
                  disabled={isPdfGenerating}
                  className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-400 text-white font-bold py-1.5 px-3.5 rounded-xl cursor-pointer disabled:cursor-not-allowed shadow-sm transition"
                  id="preview-download-pdf-btn"
                >
                  {isPdfGenerating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>{isPdfGenerating ? "Generating..." : "Download PDF"}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* PRINT STYLING TARGET OVERLAY */}
      {/* This hidden section is formatted perfectly for physical US Letter or A4 printer media */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-cv-stage, #printable-cv-stage * {
            visibility: visible;
          }
          #printable-cv-stage {
            position: absolute;
            left: 0;
            top: 0;
            width: 100% !important;
            max-width: 100% !important;
            border: none !important;
            padding: 0 !important;
            margin: 0 !important;
            box-shadow: none !important;
            background: white !important;
            color: black !important;
          }
          /* Keep text and links readable in black text printing */
          #printable-cv-stage a {
            color: black !important;
            text-decoration: underline !important;
          }
        }
      `}</style>

      {/* BILLING AND PLANS MANAGEMENT MODAL */}
      {showBillingModal && (
        <BillingModal
          currentPlan={userPlan}
          usage={monthlyUsage}
          onClose={() => setShowBillingModal(false)}
          onUpgrade={handleUpgradePlan}
        />
      )}

      {/* REGISTER REQUIRED MODAL FOR GUEST SANDBOX USERS */}
      {showRegisterRequiredModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-100 p-6 space-y-6">
            <div className="text-center space-y-4">
              <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
                <Lock className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-md font-black text-slate-900">Registration Required</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Generating and downloading high-fidelity PDF resumes is a premium feature. Please create a free account to download instantly and sync progress securely!
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setShowRegisterRequiredModal(false);
                  setShowAuthMode("signup");
                }}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition cursor-pointer"
              >
                Sign Up for Free Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowRegisterRequiredModal(false);
                  setShowAuthMode("signin");
                }}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer"
              >
                Sign In to Existing Profile
              </button>
              <button
                type="button"
                onClick={() => setShowRegisterRequiredModal(false)}
                className="w-full py-2 text-slate-400 hover:text-slate-600 font-semibold rounded-xl text-xs transition cursor-pointer"
              >
                Continue Free Testing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
