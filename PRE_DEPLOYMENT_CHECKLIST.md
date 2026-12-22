# PDFWork AI — Pre-deployment checklist

Production domain: https://pdfwork-ai.vercel.app

## Project behaviour

- Available PDF tools are free to use without an account.
- Firebase email/password registration and login are optional.
- No credit balance, weekly claim, per-tool deduction, payment, or subscription is used.
- The Word to PDF route remains marked Coming Soon and is excluded from the indexable sitemap.
- The separate Cloudflare Worker archive is not part of this Vercel frontend project.

## Before deploying

1. Keep a copy of the currently deployed project and do not overwrite it until checks pass.
2. In the Vercel project, confirm the Root Directory points to this project root.
3. Use `npm install` (or `npm ci` when the lockfile is accepted), `npm run lint`, and `npm run build`.
4. Confirm the Vite output directory is `dist`.
5. Confirm `dist/sitemap.xml` is generated and contains the expected public routes.
6. Confirm each prerendered route is emitted as an HTML file under `dist`, including `/tools/merge-pdf` and `/tools/pdf-to-word`.
7. Confirm the canonical URLs use `https://pdfwork-ai.vercel.app`.

## Firebase optional login checks

1. In Firebase Authentication, enable Email/Password if optional login is wanted.
2. Add `pdfwork-ai.vercel.app` to Firebase Authentication authorized domains.
3. Test registration, logout, login, and invalid-password feedback.
4. Test the website and every PDF tool in a signed-out browser session. Tools must remain usable without login.
5. If optional login is not needed at launch, the PDF tools still work; the login button can remain available for later testing.

## Browser acceptance checks

- Open the home page and each of the 15 working PDF tools.
- Test one representative input/output workflow for every tool.
- Confirm Word to PDF displays Coming Soon and does not pretend to process a file.
- Open several tool URLs directly in a fresh tab (not only by clicking from the home page).
- Check browser console and network errors.
- Check mobile layout and file download behaviour.
- Open `/sitemap.xml`, `/about`, `/privacy`, and `/contact`.

## Important

This ZIP is a prepared source package, not a deployment approval. A successful local production build and live smoke test are still required. Do not upload Firebase Admin service-account keys, `.env.local`, `node_modules`, build caches, or the separate Cloudflare Worker ZIP to the Vercel frontend project.
