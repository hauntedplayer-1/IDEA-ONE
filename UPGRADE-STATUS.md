# IDEA-ONE upgrade status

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

## Still incomplete

- Independently verified text/OCR coverage and automatic long-document batching. Current uploads have managed IDs and 24-hour app expiry; requests select at most 12 physical pages. Unreadable-page detection is model-reported rather than independent OCR.
- Gemini tool-based request routing; current routing uses explicit buttons and creation phrase detection.
- Broader live acceptance checks for provider/save failure distinctions. Daily request-attempt allowances are now persistent and configurable.
- Kanban column drag-and-drop (current task movement uses a destination selector).
- Full live acceptance checks: two accounts, real PDF formula accuracy, provider failures/limits, sign-out during requests, and mobile interaction workflows.
- Further minimalist design polish and automated interaction coverage. Pinboard currently uses scroll navigation rather than dedicated canvas panning.

The original nine-phase plan remains in progress.

## Deployment

Use the existing Vercel frontend and Render backend settings, including VITE_API_URL, Supabase variables, MONGO_URI, and GEMINI_API_KEY. Layout helpers are included inside each deployment root; a parity check keeps their results identical. No database deletion or migration is run. New artifact collections/indexes are managed by Mongoose.

## Managed document release

PDF Space now stores account-owned uploads in MongoDB, validates PDF/image types and the 15 MB limit, exposes only metadata, supports reopening/deleting recent uploads, and checks expiry on every read. Up to five active uploads are allowed. App access expires after 24 hours; provider copies follow Gemini retention and are not guaranteed to disappear immediately when the app record is deleted.

Physical page ranges (for example 1-4,7) are validated server-side. At most 12 pages are copied into a PDF subset per request, uploaded using the Gemini Files API, and cached by selection. The original-to-subset page mapping is supplied to Gemini. This bounds processing but does not yet automatically split a long chapter into many generation requests. Stored decks distinguish submitted pages from model-reported processed/unreadable pages.

ARIA_DAILY_REQUEST_LIMIT defaults to 20 request attempts per account per UTC day. Formula requests may make multiple provider calls. Saved generation retries reuse their result; a persistent pending lock prevents simultaneous duplicate generation. Missing/expired sources, budget exhaustion, unreadable extraction, and save failures have specific messages.

Six backend fixture checks pass for PDF parsing/subsets, ranges, ownership query filtering, cache reuse, conditional budget increments, saved retries, and pending locks. These use mocked database/provider operations; live MongoDB concurrency and Gemini output accuracy still need acceptance checks.
