# Handoff — cv-builder3 (2026-12-13, end of session)

Full technical notes: skill `cvbuilder-vercel-deploy`
(C:\Users\learn\AppData\Local\hermes\skills\cvbuilder-vercel-deploy\SKILL.md).

## Where we are
- App live at https://cv-builder3.leeblaabz.vercel.app (deploy dpl_Esk5f…, READY,
  built from a8a1720). Frontend + Supabase auth side: WORKS — bundle now bakes
  Supabase URL/anon (fixed by recreating VITE_* env vars as type=plain; Vercel's
  encrypted type never decrypts at build).
- ONE issue left: /api/* (tailor-cv, parse-cv) return Vercel 404 — the Vite
  framework preset ignores vercel.json, so api/server.ts never becomes a function.
  Fix attempt a8a1720 (framework:null in vercel.json) did NOT take; project
  settings still say framework="vite".
- Next move when resuming: PATCH project settings via Vercel API:
  {"framework": null, "buildCommand": "npm run build", "outputDirectory": "dist"}
  then push/trigger a redeploy and confirm build log contains
  "Compiling api/server.ts" + POST /api/tailor-cv answers. Fallback: recreate the
  project without the Vite preset.

## State saved
- Git: all pushed; HEAD = a8a1720 on codex/cv-builder3-professional-foundation-01.
  npm test 45/45. Working tree clean.
- Secrets in C:\Users\learn\AppData\Local\hermes\secrets\:
  gemini_key_cvbuilder.txt (live), supabase_secret_cvbuilder.txt (200),
  supabase_anon_cvbuilder.txt (200), vercel_hermescvbuilder.txt (works; older
  vercel tokens are invalid).
- Gemini: key valid; old model names retired — server uses gemini-3.5-flash-lite.
- Supabase ref clxiptxzxjdakifwygty healthy (was paused; REST users table → []).
