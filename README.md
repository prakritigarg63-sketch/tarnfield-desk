# Tarnfield submission desk

[Open the desk](https://prakritigarg63-sketch.github.io/tarnfield-desk/) · [Client walkthrough (MP4)](https://github.com/prakritigarg63-sketch/tarnfield-desk/releases/download/v1.0/Tarnfield.mp4)

Synthetic data only. Use a current desktop Chrome browser. No sign-in or API key required. Each browser gets its own demo inbox. Use a fresh private window to start again.

## Try a complete file

1. Switch from Maya to Leo at the top. Filter to Needs info and open Beacon Print Works. Review and save the broker draft. Nothing is sent.
2. Choose Update files. Download the linked Beacon loss report and upload it in that dialog. Run intake. The $310,000 loss triggers R2. Send to underwriter.
3. Switch back to Maya. Inspect the report in Documents. Record a decision with a rationale. Audit trail includes the prior snapshots. Download JSON to inspect the full record.
4. Try a different outcome from the recommendation on Alder & Finch. Compare the saved decision and recommendation. Cedar Ridge demonstrates a values mismatch. Summit exceeds the property limit. Harbor triggers the exclusion.

## Architecture and assumptions

- Static browser app, no backend. The manifest models a shared inbox. The first visit parses 8 real synthetic packets. Received time means import time. The demo outbox stores drafts. The local case store and downloadable JSON stand in for policy-system staging. No policy is created or changed.
- In agents.js the reader selects PDF.js, Papa Parse or text by file type. The validation logic collects evidence, checks completeness and contradictions, aggregates locations and plans broker requests. The appetite logic evaluates the versioned guide. These are bounded deterministic agents implemented as a single pipeline. No LLM, OCR or external inference. They cannot choose a binding action. desk.js handles role views, review, persistence and export.
- Fictional US combined Property + GL only, USD, 2024–26 loss period. Use a text PDF or TXT with one label per line. Required labels are Insured, Operations, State (two capitals), Coverage (Property + GL), Effective (YYYY-MM-DD), Declared value, GL limit, Period (2024-2026), Incurred and Broker. Use plain numbers and an Address,Value CSV with positive values. See samples. No XLSX, scans or general ACORD layout support. Extra prose is visible but unscored. Matching filenames replace prior documents. Other files append.
- Missing inputs and detected inconsistencies block decisions. Otherwise D1 precedes R1–R4, then Q1. Thresholds are strict greater-than. Unknown operations refer. Ready means ready for human review. The guide is illustrative, not validated underwriting authority. Any complete file can be decided by Maya with a reason. Referral ends this review. Pricing, binding, senior routing and broker communication are outside this prototype.
- Audit JSON captures parsed text rather than binary originals, evidence pointers (zero-based document and page), checks, recommendations, actor, time and rationale. Role names are simulated. Browser storage is editable, size limited, and can be cleared. This is neither secure multi-user storage nor an immutable regulatory archive. Human verification is essential, especially for unlabeled text, identity, dates, loss totals and locations. Before real use add identity and authority enforcement, protected original storage, immutable event history, retention policy, malware scanning, concurrency control, tested integrations and underwriting validation.
- Pilot in shadow mode. Compare median and tail response times, assistant minutes per file, missing-item accuracy and missed referrals against manual review. Investigate overrides by reason.

## Run and verify

Serve the repository root with `python3 -m http.server 8094` and visit http://localhost:8094. No build step. Vendored PDF.js 4.10.38, Papa Parse and Lucide SVGs have license files under vendor. GitHub Pages serves main. For the browser smoke test install Playwright with `npm install --no-save playwright` and run `node smoke.cjs` with Chrome installed and the server running. Pass the deployed URL as an optional argument.
