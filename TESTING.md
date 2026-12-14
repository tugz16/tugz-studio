# Testing report

Run on 14 December 2026 against the production build, on a Mac with installed Chrome.

| Check | Result |
| --- | --- |
| ESLint, TypeScript, production build | Pass |
| Unit tests (`npm test`) | 16 of 16 |
| End-to-end tests in Chrome (`npm run test:e2e`) | 28 of 28, no browser errors |
| `npm audit` | 0 known vulnerabilities |

## What the end-to-end tests cover

- **Intro:** plays, skips by button and Escape, shows once per session, falls back to the still logo when video fails
- **Navigation:** every header link, active section, Back to Top, mobile menu
- **Game Lab:** buttons, thumbnails, arrow keys, touch swipe, details window and focus return
- **Inquiry form:** validation, copy, download, and no "sent" message when nothing was sent
- **Accessibility:** keyboard order, reduced motion, reading without JavaScript, and axe scans of the page, form errors, details window and editor
- **Layout:** no overflow, clipped headlines or undersized controls at 3840, 1920, 1440, 1024, 768, 430, 375 and 320 px
- **Editor:** sign-in, live edits, undo and redo, drag-and-drop, colors, sizes, games, uploads, preview sizes, drafts, export, reset, import, publish as seen by a separate visitor, sign-out
- **Security:** locked admin, refused anonymous and cross-site requests, unsafe upload and link rejection

## Lighthouse 13.8 (first visit, simulated throttling)

| | Performance | Accessibility | Best practices | SEO | Largest paint | Layout shift |
| --- | --- | --- | --- | --- | --- | --- |
| Mobile | 100 | 100 | 100 | 100 | 1.1 s | 0 |
| Desktop | 100 | 100 | 100 | 100 | 0.3 s | 0 |

These were measured on localhost. Measure again after deploying, because hosting and distance will lower them.

## iPhone Safari (iOS 27 simulator)

Checked by eye: the intro autoplays, and a direct link to the Game Lab lands correctly.

## Not tested

- A physical iPhone or Android device, Firefox, or desktop Safari
- Real email delivery through Resend (tested with a simulated provider)
- The Supabase content store against a live project (the file store is tested end to end)
- Deployment to Vercel or Netlify
- Measured frame rate on low-powered phones
