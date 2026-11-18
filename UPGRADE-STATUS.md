# IDEA-ONE upgrade status

Release review completed on November 18, 2026. The original upgrade features are implemented; the latest acceptance results and operating limits below describe what was verified. The future minimalist redesign is outside this release.

## Implemented

- Seven navigation destinations. Timelines are embedded in Dashboard; active Eisenhower and Spaced Repetition features are removed. The user declined migration of old Eisenhower tasks.
- Kanban priority selection and filtering.
- Personal Pinboard: in-page note editor, click-to-place or pin-in-view, free overlapping positions, pointer/touch dragging, keyboard movement, paper colors, small/large sizes, saved stacking order, zoom, fit-to-notes, delayed text saving, save status, and retry.
- Mind Maps: saved libraries, create/rename/delete, child and sibling creation, supporting notes, direct text editing, drag handles and keyboard movement, canvas panning, zoom/fit, branch reconnection with cycle prevention, collapse/expand, subtree deletion, per-map undo/redo, and a tree-layout action. New AI maps use the same tree layout. Existing maps retain positions until Arrange tree is selected.
- Flashcards: saved deck library, edit/study modes, add/edit/delete/reorder cards, landscape review cards, keyboard review, source page, symbols/units, conditions, review flags, and a shared safe KaTeX component with plain-text fallback.
- Aria: structured saved map/deck generation, document formula extraction before card generation, reported source coverage, one JSON repair attempt, explicit source selection, and retries retaining the generation request ID. Saved result links select the exact item. The PDF session remains mounted across navigation.
- Server-derived account ownership, optimistic revisions, serialized local saves, content/tree validation, generation request IDs, and tool render error boundaries.

## Checks run

- Frontend lint and production build.
- Render regression checks for loading, empty libraries, and saved content in all three visual tools.
- Formula checks for valid notation, invalid notation fallback, and escaped content.
- Shared tree-layout checks for ancestry, parent centering, unique positions, preservation of content, and immutability.
- Backend syntax check. Earlier focused validation checks cover duplicate map IDs, cycles, malformed cards, and invalid coordinates.

These checks do not establish live two-account isolation, real provider accuracy, or complete mobile interaction coverage.

## Verification boundaries

The dated acceptance notes below supersede historical pending-check statements in earlier release notes. Unreadable-page detection is model-reported, not independently certified OCR. Generation accepts at most 60 pages in groups of 12; chat accepts up to 12. Formula decks contain at most 24 generated cards. Model readings always require source review.

Automated touch/pen events and narrow desktop browser layouts are checked; this is not an exhaustive certification of every physical phone or stylus. The later minimalist visual redesign remains a separate project, as requested.

## Deployment

Use the existing Vercel frontend and Render backend settings, including VITE_API_URL, Supabase variables, MONGO_URI, and GEMINI_API_KEY. Layout helpers are included inside each deployment root; a parity check keeps their results identical. No database deletion or migration is run. New artifact collections/indexes are managed by Mongoose.

## Managed document release

PDF Space now stores account-owned uploads in MongoDB, validates PDF/image types and the 15 MB limit, exposes only metadata, supports reopening/deleting recent uploads, and checks expiry on every read. Up to five active uploads are allowed. App access expires after 24 hours; provider copies follow Gemini retention and are not guaranteed to disappear immediately when the app record is deleted.

Physical page ranges (for example 1-4,7) are validated server-side. At most 12 pages are copied into a PDF subset per request, uploaded using the Gemini Files API, and cached by selection. The original-to-subset page mapping is supplied to Gemini. This bounds processing but does not yet automatically split a long chapter into many generation requests. Stored decks distinguish submitted pages from model-reported processed/unreadable pages.

ARIA_DAILY_REQUEST_LIMIT defaults to 20 request attempts per account per UTC day. Formula requests may make multiple provider calls. Saved generation retries reuse their result; a persistent pending lock prevents simultaneous duplicate generation. Missing/expired sources, budget exhaustion, unreadable extraction, and save failures have specific messages.

The initial six backend fixture checks pass for PDF parsing/subsets, ranges, ownership query filtering, cache reuse, conditional budget increments, saved retries, and pending locks. These use mocked database/provider operations; live MongoDB concurrency and Gemini output accuracy still need acceptance checks.

## Batched generation and Kanban movement

Generation is now a persisted job with progress, a recent-job list, polling, a worker heartbeat, and interrupted-job detection. Refreshing or moving between tools does not require keeping one generation HTTP request open. Queued work is started on submission or when opened from recent jobs. Interrupted work is explicitly retried; it is not silently treated as successful.

PDF generation selects at most 60 pages, grouped by 12. Each successful group analysis is cached under its owner, document, selected pages, and analysis mode. Retrying reuses that analysis. Results explicitly list analyzed, unreadable, failed, and skipped pages. Retry incomplete creates a new result using cached work; existing edited material remains unchanged. Formula consolidation preserves case-sensitive variables and distinct symbol/condition contexts.

The daily allowance counts provider calls (AI steps), including each uncached analysis group, final generation, and any repair call. A 60-page job may use six or more steps. ARIA_DAILY_REQUEST_LIMIT remains configurable with default 20.

Kanban supports native mouse dragging and touch/pen handle movement between columns. Task movement is checked against the active board; the server rejects invalid target columns and preserves priority while updating completion. An Express route test checks those behaviors and ownership filtering.

Backend fixture checks now include batching partial failures/cache reuse, normalized citations, job artifact ownership, and renewed-job lock protection. Live Render/MongoDB job interruption, Gemini accuracy, and browser touch/drag workflows remain acceptance work.

Release checks: 11 backend tests, frontend lint/build, visual-tool render regression checks, and formula rendering checks passed. The Kanban integration fixture uses a local Express server and mocked persistence; it does not replace live database or browser interaction acceptance.

## Typed creation actions and concept decks

Natural chat now supplies Gemini with one typed creation tool. Supported arguments are restricted to map/deck kind, creation prompt, selected source, and card style. Questions about maps/cards can remain ordinary conversation; actual creation actions use the existing persisted job workflow. Model-supplied ownership/document identifiers are never used. Source metadata is scoped to the authenticated user and contains no document bytes. Larger page selections can be deferred to generation rather than incorrectly claiming they were read in chat.

Explicit shortcuts skip action routing. Formula/concept style selection is available, and natural requests can explicitly select a style. PDF concept cards analyze concepts in a separate cache mode and retain source citations; an empty formula extraction points to the Concept cards shortcut. Generation retries preserve their chosen action, source, style, and request ID.

Pinboard has a dedicated pan-mode toggle, including pointer capture and touch handling; a completed pan gesture does not also place a new note.

Four additional fixture checks cover supported/invalid/extra action arguments, source-metadata ownership and long-PDF handling, ordinary responses without function calls, and the separate concepts cache. These validate application behavior, not Gemini's actual intent-classification accuracy. No local Gemini key is configured. The existing Edge workspace window was minimized during attempted UI inspection, so live acceptance remains pending.

## Editing recovery and interaction verification

Visual tools now register unsaved changes and guard navigation, sign-out, and browser unload. Save failures offer a local JSON draft download and an explicit load-saved-version action. Server revision conflicts never silently retry with a newer revision. Explicit reload resets the writer revision chain only after pending writes finish. Unsaved maps/decks remain visible if their server record disappears during refresh. Clicking the current sidebar destination no longer remounts an artifact opened from an Aria result.

Mind-map text undo captures the actual state at focus time rather than a potentially stale server snapshot. Pinboard note ordering maps stored timestamps to bounded CSS layer numbers; selected notes can reliably rise above overlapping notes. Deletion drains that note's pending save queue before removing it and blocks new saves during removal.

Nine frontend checks now cover queued revision chains, transient failures, conflict protection, safe reload, map undo with pending writes, deck recovery after remote deletion, Pinboard conflict recovery, overlapping-note ordering, and deletion during a pending save. Interaction checks use React Testing Library and JSDOM with mocked API persistence; run npm test in frontend. These are in addition to render checks and the existing backend checks.

Live browser inspection remains unavailable: the Idea-One Edge window is minimized, and launching Edge did not restore that window through the available controls. No live account or provider acceptance is claimed.

## Live provider failure diagnosis

The deployed signed-in workspace was reached. A conversational question about mind maps returned an explanation without a creation link. A subsequent small mind-map creation reached the persisted generation job but failed. Render application logs identify Gemini status 503 (temporary service unavailability); no credential rejection was observed in that check.

Model calls now share a bounded retry policy: at most three total attempts, exponential delay with jitter, and an overall 120-second provider-call budget. SDK retries are explicitly disabled for these calls to avoid multiplying attempts. Every actual attempt reserves an application allowance step. Quota/authentication/validation errors are not auto-retried. Exhausted temporary provider errors receive a specific service-busy response.

Five new focused tests cover recovery from 503, the attempt cap, non-retryable errors, allowance enforcement before retries, and shrinking per-attempt timeouts. Existing backend checks remain part of the release gate. A successful post-fix live generation is still required before claiming recovery.

## Post-deployment live acceptance

Render confirmed commit 8682f67 live on November 18, 2026. Retrying the existing failed QA Photosynthesis generation succeeded. Its result link opened the saved map with Photosynthesis at the center and the three requested main branches (Light energy; Water and carbon dioxide; Glucose and oxygen), plus supporting child ideas. After a full browser refresh and reopening Mind Maps, the same map and contents loaded from the account library. This verifies topic-to-map generation, result navigation, and persistence in the deployed signed-in workspace. It does not establish whether that successful request needed an automatic provider retry.

All 20 backend tests passed for this release. Live PDF/formula accuracy, two-account isolation, and touch interaction acceptance remain outstanding; the full upgrade plan is not yet marked complete.

## PDF formula-card acceptance and presentation

A controlled two-page PDF was uploaded in the signed-in production workspace. It contained Newton's second law and kinetic energy on page 1, Ohm's law on page 2, and a deliberate repeat of Newton's law. A natural-language request created a saved three-card deck, with no extra repeated card. All three answers contained the expected equations, supplied symbols/units, conditions, and correct physical-page references (1, 1, 2). KaTeX displayed the equations visually. The deck remained available after refreshing the browser and reopening Flashcards. This checks a clean text PDF; scanned handwriting, OCR ambiguity, complex equations, and large page batches still need separate acceptance.

The live check exposed cards shrinking to their question text's width, and redundant details in generated answer text. Cards now use the available width up to 680px regardless of question length. Formula-card instructions explicitly separate the concise answer, LaTeX equation, symbols/units, and conditions. The first generation request now uses the same LaTeX instructions as JSON repair. Existing generated decks are preserved.

Release checks: 20 backend tests, nine frontend interaction/queue checks, frontend lint, and production build passed. Two-account live isolation and touch/pen acceptance remain pending.

## Final acceptance hardening

Editor teardown cancels queued artifact writes and aborts the current save. Late reads/mutations cannot invoke callbacks or initiate follow-up requests after the account workspace unmounts; superseded reads cannot invoke stale success callbacks. A StrictMode interaction test checks that normal saves still start and teardown aborts them.

Touch dragging saves the actual pointer-release position. Cancelled Pinboard and mind-map drags restore their starting positions; map dragging remains undoable. Kanban touch/pen dragging scrolls near the screen edge to reach columns farther down a small screen, with the animation stopped on drop, cancellation, board change, or unmount.

An authenticated HTTP route test uses two independently verified fixture identities to check private note/map/deck listings, rejected cross-account updates/deletions, forged ownership fields, document content/metadata separation, and generation-job reads/retries. These tests exercise the real authentication middleware/routes with controlled auth and persistence fixtures, not the production database. Existing task-movement checks also reject another account's board.

PDF analysis now retains the underlying provider error when all groups fail, and identifies temporary outages in partial-group messages. This distinguishes service failure from unreadable content after bounded retries.

Current release checks: 22 backend tests, 18 frontend checks, render/math regression checks, lint, and production build. Live two-account and scanned/batched PDF acceptance is being recorded separately.

## Scanned-source acceptance and final workflow fixes

Two separate signed-in accounts were inspected in normal and InPrivate Edge windows. The original account's new QA note was present in its own Pinboard and absent from the other account, which retained its own pre-existing note. The original account had an empty mind-map library while the other retained its generated Photosynthesis map. No pre-existing user material was changed in this comparison.

A 13-page fixture exercised two analysis groups: a raster-only scanned quadratic formula on page 1, an intentionally blank page 7, and capacitor energy on page 13. Natural-language generation created two cards, with the quadratic visually rendered using a fraction, square root and plus/minus. Source coverage explicitly listed all 13 submitted/analyzed pages and flagged page 7 as unreadable rather than inventing content. The check exposed structured symbol definitions being coerced to '[object Object]'; source analysis (including older cached analyses) and final card conversion now preserve object/array definitions as bounded readable text.

Dashboard schedule editing was missing from the prior implementation and is now provided through an Edit control using the existing editor. Changes validate time ordering and preserve completion/color. A focused interaction test covers that workflow. Creating/renaming maps and decks now uses in-page name forms with pending-change protection, bounded input, error retention and retry, replacing browser naming prompts.

Release checks for this change: 24 backend tests, 21 frontend tests, lint and production build. The post-fix deployed symbol display and manual editing check are recorded after deployment.

## Final deployed acceptance

Vercel and Render both confirmed 87741c5 live. The same saved 13-page source was reopened after a browser refresh, then generated again using the completed page analyses. The resulting quadratic card displayed readable definitions for a, b, c and x, the expected equation and original page 1. The earlier capacitor card correctly cited original page 13. The verified deck was renamed through the new in-page form and the saved library reflected that name.

In production, a new QA schedule block was created, reopened through Edit, renamed, and found with its corrected title after a full refresh. A separate QA mind map was created using the in-page form, given a child branch, edited, and reopened after refresh with the saved branch text intact. Existing user maps were left untouched.

The private second-account session was signed out through its profile menu. Its workspace was replaced by the Google sign-in screen. The original account stayed signed in with its own saved map and schedule. Automated teardown tests additionally cover pending requests and queued writes during unmount; this live sign-out occurred with no pending edits.

Kanban native and touch drop paths, priority retention, edge scrolling and cancellation pass interaction tests. Pinboard zoom-aware movement, overlap order, cancellation, queued deletion and failed-save recovery pass interaction tests. Narrow browser navigation and theme readability were inspected live. These are specified acceptance samples, not an exhaustive guarantee for every device or AI-generated document.

Regular API requests now allow 60 seconds for a sleeping free backend to wake; the previous 10-second timeout produced a live loading failure. Requests remain bounded and retain retry/error controls.

Final validation: 24 backend tests and 21 frontend tests pass; render/math regression checks, lint and production build pass. No database migration was run because the user declined the old Eisenhower tasks. No paid service or new environment setting is required. The remaining limitations are the operating limits above: model-reported OCR/coverage, review of uncertain equations, bounded page/card counts, and provider availability. The implementation and release acceptance work is complete within those boundaries.
