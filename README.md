# TUGZ Studio website

The official TUGZ Studio site: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, GSAP + ScrollTrigger, Lenis and Swiper, with a built-in visual editor at `/admin`.

## Run it

Needs Node 22.12 or newer.

```bash
npm install
npm run dev      # http://localhost:3100, with a SITE EDITOR button
```

On the Mac this was built on, Node lives in `~/.local/share/node24` and is not on the PATH. Start each terminal with:

```bash
export PATH="$HOME/.local/share/node24/bin:$PATH"
```

| Command | What it does |
| --- | --- |
| `npm run build` then `npm start` | Production build, served on port 3100 |
| `npm run check` | Lint, type check, unit tests and build |
| `npm run test:e2e` | Drives the built site in your installed Chrome (build first) |
| `npm run assets` | Rebuilds web images from `assets-src/` |
| `npm run admin:setup` | Creates the admin password hash and session secret |

## Edit the site without code

Open `/admin`. Pick a section on the left, or click it in the preview, then change it on the right. The preview updates as you type.

- **Save draft** keeps your work in this browser only. Visitors do not see it.
- **Publish** updates the live site for everyone. It stays disabled until publishing is set up.
- **Export / Import** saves and loads all settings as a file. **Reset** returns to the original content and can be undone.
- Reorder sections by dragging, or with the arrow buttons. The eye button hides a section, along with the menu links to it.

With no credentials, `npm run dev` opens the editor in a labelled demo mode (drafts only), and a production site keeps `/admin` locked.

### Publishing

1. **Password.** Run `npm run admin:setup` and add the two values it prints to your host. To try it on your own computer, run `npm run admin:setup -- --write` and restart; this also turns on the file store.
2. **Content store.** Choose one:
   - **Vercel, Netlify or other serverless hosts:** create a Supabase project, run `supabase/schema.sql` in its SQL editor, then set `CONTENT_STORE=supabase`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. The key must stay server-side.
   - **One server with a permanent disk:** set `CONTENT_STORE=file`, and point `CONTENT_DIR` at a folder that is backed up.

Uploads accept PNG, JPG, WebP, AVIF, MP4 and WebM up to 25 MB. Vercel limits a request to about 4.5 MB, so host larger videos elsewhere and paste their `https://` address.

## Project inquiries

The form always validates and prepares a draft that visitors can copy or download. A **Send inquiry** button appears only when `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` (an address on a domain verified with Resend) and `CONTACT_TO_EMAIL` are all set. The site says "Sent" only after the email provider accepts the message. Add a public email address in the editor (Contact) to also show an "Open in email" button.

Spam checks are a hidden field, a minimum fill time and a limit of 5 per 10 minutes. The limit is counted per server instance; add your host's firewall rules if you need a strict one.

## Deploy

### Vercel

1. On GitHub, create a new **empty, private** repository named `tugz-studio`.
2. Put your GitHub email on the commit, so Vercel recognizes you as its author:

   ```bash
   git config user.email "YOUR-GITHUB-EMAIL" && git commit --amend --reset-author --no-edit
   ```

3. Connect and upload, with your GitHub username in the address:

   ```bash
   git remote add origin https://github.com/YOUR-USERNAME/tugz-studio.git && git push -u origin main
   ```

4. On Vercel, choose **Add New > Project**, import the repository and press **Deploy**. Keep the default settings. No variables are needed for the first launch: the site uses its free Vercel address by itself.
5. With your own domain, add it in the Vercel project, set `NEXT_PUBLIC_SITE_URL` to it (with `https://`), and redeploy.

After that, every push to `main` updates the live site. Redeploy after changing any variable.

### Other hosts

**Netlify:** import the repository with build command `npm run build`. Netlify detects Next.js.

**Your own server:** `npm ci && npm run build && npm start` behind an HTTPS proxy that sets `X-Forwarded-Host` and overwrites `X-Real-IP`.

Outside Vercel, always set `NEXT_PUBLIC_SITE_URL` to the final address **before building**. The sitemap, canonical link and social image use it.

## Where things are

| Folder | Contents |
| --- | --- |
| `data/` | Built-in content: site text, games, services |
| `components/` | One file per section, plus `VisualEditor/` and shared `ui/` |
| `hooks/useSiteMotion.ts` | The animation system; components opt in with `data-` attributes |
| `lib/schema.ts` | Every editable setting and its limits |
| `assets-src/` | Untouched originals. Web copies in `public/` are generated |
| `tests/` | Unit and end-to-end tests |
| `screenshots/` | Desktop, tablet, mobile and editor captures |

The logo video was re-encoded, silent, with `scripts/encode-video.swift` (macOS). The design and timing are unchanged.

## Before launch

- [ ] Set `NEXT_PUBLIC_SITE_URL` (optional on Vercel until you have your own domain)
- [ ] Admin password and content store, if you want to publish from the browser
- [ ] Inquiry email, and a public contact address
- [ ] Social links and a privacy policy address. Both stay hidden until you add them. If you collect inquiries by email, prepare a privacy policy first
- [ ] Confirm the title **Realm of the Last Guardians**, shown as "Proposed working title"
- [ ] Replace that game's artwork. It is borrowed from your own Echo of the Hollow project until it has its own
