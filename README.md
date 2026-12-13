# CV Builder 3

A full-stack CV builder that helps candidates create, edit, import and tailor professional CVs using Google Gemini AI.

**Product direction:** public-facing professional CV creation, built by evolving the existing application.

## Current capabilities

- Manual CV editor for personal information, experience, education, projects, skills, languages and certifications.
- Import PDF, DOCX and TXT files and extract structured CV information with Gemini.
- Import and validate structured CV JSON.
- AI-assisted tailoring against a supplied job description.
- Four existing preview styles: classic, modern, tech and creative.
- Browser print and current PDF export.
- Supabase authentication and cloud persistence for the existing single-CV account model.
- Guest sandbox with a stricter server-side AI request limit.

## Technology

### Frontend
- React 19 and TypeScript
- Vite
- Tailwind CSS 4
- Lucide React
- html2canvas and jsPDF (current image-based PDF export)

### Backend
- Express and TypeScript
- Google Gemini via @google/genai
- pdf-parse for PDF text extraction
- mammoth for DOCX extraction
- express-rate-limit

### Authentication and persistence
- Supabase Auth
- Supabase database
- Supabase public/anon key in the browser; never put a service-role key in frontend configuration.

## Development setup

### Requirements
- Node.js 22 recommended.
- A Gemini API key.
- A Supabase project with the required Auth providers configured.

### Install and configure

    npm install
    cp .env.example .env

Configure the following values in .env:

- GEMINI_API_KEY
- VITE_SUPABASE_URL
- VITE_SUPABASE_ANON_KEY

The Vite-prefixed Supabase values are used by the browser and the Express API's Supabase token verification. They are public project URL/anon-key values, not service-role credentials.

### Run locally

    npm run dev

The development server runs on http://localhost:3000.

### Verify changes

    npm run lint
    npm test
    npm run build

GitHub Actions runs the same type-check, unit-test and production-build steps for pushes to main and codex/** branches, and pull requests targeting main.

## Supabase setup and security

1. Create a Supabase project.
2. Configure the authentication providers that the deployment will offer.
3. Set the project URL and anon key in the environment.
4. Verify the deployed database schema and Row Level Security (RLS) policies before using real candidate data.
5. Ensure every user-owned record is restricted to its authenticated owner.

The current application still uses the legacy single-CV users record shape. The Master Career Profile and independent CV document tables are planned but have not been migrated. Do not apply a database migration based only on this README.

The Express AI endpoints verify Supabase access tokens for signed-in requests. Anonymous sandbox requests are subject to a shared IP-based guest limit. Per-user subscription quotas and paid entitlements are not yet enforced server-side; the current plan/usage implementation is transitional and must not be treated as production billing/security.

## Current product limitations

- PDF export is currently image-based; selectable text and reliable multi-page pagination are planned.
- The current data model stores one CV and one latest tailoring result per user.
- Templates and themes are still combined in the existing preview style selector.
- AI tailoring is a single generation workflow; evidence mapping, per-change approval and full factual verification are planned.
- Subscription checkout is disabled until real payment processing and server-side entitlements are implemented.
- Live Supabase schema/RLS and production deployment configuration must be reviewed before public launch.

## Development strategy

See docs/DEVELOPMENT_STRATEGY.md for the approved product direction, target architecture, phased roadmap and delivery rules.

See docs/IMPLEMENTATION_LOG.md for changes, verification status and open blockers.

## Legacy configuration

Firebase configuration and Firestore rules remain in the repository pending a complete usage/deployment audit. They are not the active authentication/database integration described by the current application code. Do not remove them until all runtime and deployment references have been checked.

## License

MIT
