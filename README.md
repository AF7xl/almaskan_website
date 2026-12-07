# Al Maskan — final showcase package

This package preserves the V2 Supabase schema, authentication and published content. It includes the Beyond the Ceiling red/charcoal theme, official logo with transparent outer background, bilingual public website, gallery with category filters and photo viewer, and the content editor.

## Replace your existing local project safely
1. Stop Next.js (Ctrl+C). Keep the existing V2 folder as a backup.
2. Extract this ZIP. Open the inner `al-maskan-final` folder in VS Code.
3. Copy your existing V2 `.env.local` into the new folder (next to package.json). Do not share or commit it. No new credentials needed.
4. Run `npm install`, then `npm run dev`. Open the Local URL printed in terminal, and `/admin` on that URL.
5. Do NOT rerun setup.sql for an already configured project. The same database and administrator account are reused. The SQL file is only for a fresh installation.

## Content checklist (admin only; no code)
- Company: confirm contact details and statistics; remove any old uploaded logo to use the bundled transparent logo (or upload public/al-maskan-logo.png), then publish. An existing uploaded logo overrides the bundled one. Upload a real hero photo when available.
- Content: review English and Arabic text; replace test headline if desired. Confirm Arabic naming and terminology with a fluent speaker before launch.
- Services: confirm the three initial service/market descriptions; add or edit only actual offerings in both languages.
- Projects: enable Show project gallery; add real photos, an English and Arabic title, and category (Villa/Office/Other). Each entry is one photograph. Reuse the project title for additional views. Publish. No photos are represented as completed work until uploaded by you. Until then, gallery displays a preparation message.
- Social: add HTTPS links when available; leave empty otherwise.
- Publish changes, then refresh the public page. Uploaded media is publicly accessible even before publish; use only approved, non-private photographs.

## Launch checks
Verify anonymous visitor cannot update site content or upload media; verify unauthorized signed-in account cannot access admin; verify logout, uploads, gallery, contact links, language switch and mobile layout. Run `npm run build`. Keep admin route noindex. Root metadata currently noindex pending launch approval; change root robots to index:true,follow:true only when content is approved and production is ready. Hosting and DNS require company account access and confirmation of existing email records; preserve MX/TXT records. Do not expose service-role credentials.

## Scope / verification
Syntax parsing passed. Full dependency installation, build, browser tests and live database permissions were not verified in the package creation environment. Existing user-published data is intentionally preserved; it may override bundled defaults. This is a single-page showcase, not a general-purpose page builder. Public content is client-loaded, so full bilingual crawlable SEO is not implemented. No fake client logos or project photos included.
