# 9D Wellness Audit: website prototype

A static website (no build step): open `index.html`, or serve the folder with any web host.

| File | Purpose |
| --- | --- |
| `js/data.js` | The 9 dimensions, 2 additional assessments, all 46 questions and guidance (English, Hindi, Marathi) |
| `js/i18n.js` | Interface text in the three languages |
| `js/engine.js` | Scoring and analysis. Replace `Engine.analyse()` with a call to your backend to use a real AI service |
| `js/art.js` | Icons and the nine-petal lotus chart |
| `js/pdf.js` | PDF report generator |
| `js/app.js` | Pages, assessment flow, save and resume, dashboard |
| `tools/` | Code that draws the illustrations in `assets/img` (`node tools/render-art.js`, needs Playwright) |

## Before launch

- Questions, scoring, referral rules and Hindi/Marathi text need professional review.
- Analysis is rule-based and runs in the browser; it is not yet connected to an AI service.
- Data lives in the visitor's browser only. Accounts, a database and consultation booking need a backend.

Fonts: Marcellus, Mukta and Tiro Devanagari Hindi (SIL Open Font License).
