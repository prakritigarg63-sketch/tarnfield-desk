# Tarnfield submission desk

[Open the desk](https://prakritigarg63-sketch.github.io/tarnfield-desk/) · [Client walkthrough (MP4)](https://github.com/prakritigarg63-sketch/tarnfield-desk/releases/download/v2.0/Tarnfield-LLM.mp4)

Synthetic data only. Use a current desktop Chrome browser. No sign-in or API key required. Each browser gets its own demo inbox. Use a fresh private window to start again.

## Run the LLM agents

1. Switch to Leo (assistant) and choose **New → Analyze sample packet**. This fetches a [narrative letter](samples/Broker-letter.pdf) and [two-tab workbook](samples/Warehouse-values.xlsx) and runs fresh inference in your browser. The first run loads about 90 MB of model and runtime assets. Allow time for download and CPU inference.
2. Open **Model answer** under Declared value. In our Chrome test the model generated $99,500,000. The source check recovered $9,500,000 from the letter. Check the two worksheet rows, other values and any conflicting passages. Correct or clear guesses before confirming evidence. Empty required fields hold the file.
3. Confirm the evidence and run rules. The two locations total $9.5M. Losses of $315,000 trigger referral rule R2. Send to underwriting, switch to Maya, select your own outcome and explain it. Inspect the audit JSON to compare prompts, raw model answers, suggested values, reviewer edits, the recommendation and the final decision.
4. To try other synthetic documents, select files under New and run intake. The bundled eight inbox items deliberately start on the faster structured path. Adding a PDF or XLSX invokes model-assisted review. TXT and CSV alone use the structured path unless updating an existing model-reviewed packet.

## What runs

The agents share [quantized FLAN-T5 Small](https://huggingface.co/Xenova/flan-t5-small) via Transformers.js 2.17.2 and ONNX Runtime Web on the CPU. Weights and runtime are served by this site. Remote model loading is disabled. No cloud inference, credentials or document uploads to an API. This is a compact instruction-tuned language model with narrow tasks. The code controls retrieval and execution order.

- **Intake** uses PDF.js text extraction and sentence retrieval in inference.js. It asks field-specific questions, matches answers to text and uses source patterns for amounts, dates and names. Structured labels already handled by agents.js skip inference. A single matching source span can supply a value when generation fails. Review the full document for omissions.
- **Schedule** reads XLSX through ExcelJS. It asks the model to identify columns using headers and a sample row on each sheet, checks choices against header aliases, and falls back to unambiguous aliases. JavaScript reads and sums actual rows. Ambiguous mappings require a corrected workbook.
- **Loss review** asks for a cause when it finds an incident passage. Unsupported output is withheld from the summary and kept in the raw trace. Source matches can still be wrong. Verify every suggestion.
- **Decision boundary** is separate. Deterministic checks and the versioned appetite guide run on confirmed evidence. The model cannot invoke a decision, email a broker or write a policy. Only the simulated underwriter can select an outcome and confirm with a rationale.

## File limits and assumptions

Use short, English, text-layer PDFs and values-only .xlsx location schedules. No OCR, legacy .xls, formula calculation, arbitrary forms or claims workbook interpretation. Include a recognizable address and total insured value column on each tab. Keep each sheet within 1,500 rows and 80 columns and use small packets due to browser storage. Avoid merged cells, subtotals and unrelated tabs. Re-upload corrected sheets under the same filename. Prompts use up to 850 characters of retrieved context. Long or wrapped sentences, multiple applicants, repeated or conflicting amounts, abbreviated units and nonstandard date formats can be missed or misunderstood. Use full USD amounts and ISO dates. The model is fallible and the rule set is synthetic.

## Try structured follow-up

1. Switch from Maya to Leo at the top. Filter to Needs info and open Beacon Print Works. Review and save the broker draft. Nothing is sent.
2. Choose Update files. Download the linked Beacon loss report and upload it in that dialog. Run intake. The $310,000 loss triggers R2. Send to underwriter.
3. Switch back to Maya. Inspect the report in Documents. Record a decision with a rationale. Audit trail includes the prior snapshots. Download JSON to inspect the full record.
4. Try a different outcome from the recommendation on Alder & Finch. Compare the saved decision and recommendation. Cedar Ridge demonstrates a values mismatch. Summit exceeds the property limit. Harbor triggers the exclusion.

## Architecture and assumptions

- Static browser app, no backend. The manifest models a shared inbox. The first visit parses 8 real synthetic packets. Received time means import time. The demo outbox stores drafts. The local case store and downloadable JSON stand in for policy-system staging. No policy is created or changed.
- Fictional US combined Property + GL only, USD, 2024–26 loss period. For the structured path use a text PDF or TXT with one label per line. Required labels are Insured, Operations, State (two capitals), Coverage (Property + GL), Effective (YYYY-MM-DD), Declared value, GL limit, Period (2024-2026), Incurred and Broker. Use plain numbers and an Address,Value CSV with positive values. See samples.  Matching filenames replace prior documents. Other files append.
- Missing inputs and detected inconsistencies block decisions. Otherwise D1 precedes R1–R4, then Q1. Thresholds are strict greater-than. Unknown operations refer. Ready means ready for human review. The guide is illustrative, not validated underwriting authority. Any complete file can be decided by Maya with a reason. Referral ends this review. Pricing, binding, senior routing and broker communication are outside this prototype.
- Audit JSON captures parsed text rather than binary originals, evidence pointers (zero-based document and page), checks, recommendations, actor, time and rationale. Role names are simulated. Browser storage is editable, size limited, and can be cleared. This is neither secure multi-user storage nor an immutable regulatory archive. Human verification is essential, especially for unlabeled text, identity, dates, loss totals and locations. Before real use add identity and authority enforcement, protected original storage, immutable event history, retention policy, malware scanning, concurrency control, tested integrations and underwriting validation.
- Pilot in shadow mode. Compare median and tail response times, assistant minutes per file, missing-item accuracy and missed referrals against manual review. Investigate overrides by reason.

## Run and verify

Serve the repository root with `python3 -m http.server 8094` and visit http://localhost:8094. No build step. Vendored PDF.js 4.10.38, Papa Parse and Lucide SVGs have license files under vendor. GitHub Pages serves main. For the browser smoke test install Playwright with `npm install --no-save playwright` and run `node smoke.cjs` with Chrome installed and the server running. Pass the deployed URL as an optional argument.

Run `node llm-test.cjs` from the repository root for the real-model integration test. It also accepts a deployed URL. It checks the two-sheet total, reviewer edits, assistant restrictions, a human override, persistence and blocked decisions on missing data. Vendored FLAN-T5 and Transformers.js use Apache 2.0. ExcelJS and ONNX Runtime use MIT. See vendor for notices.
