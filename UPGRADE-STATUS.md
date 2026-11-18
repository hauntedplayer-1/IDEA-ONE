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

- Server-managed documents/provider file IDs, selected-page requests, document expiration, unreadable/scanned-page detection, bounded long-document processing, and independently verified page coverage.
- Gemini tool-based request routing; current routing uses explicit buttons and creation phrase detection.
- Configurable persistent per-account generation allowances and complete provider/save failure distinctions.
- Kanban column drag-and-drop (current task movement uses a destination selector).
- Full live acceptance checks: two accounts, real PDF formula accuracy, provider failures/limits, sign-out during requests, and mobile interaction workflows.
- Further minimalist design polish and automated interaction coverage. Pinboard currently uses scroll navigation rather than dedicated canvas panning.

The original nine-phase plan remains in progress.

## Deployment

Use the existing Vercel frontend and Render backend settings, including VITE_API_URL, Supabase variables, MONGO_URI, and GEMINI_API_KEY. Layout helpers are included inside each deployment root; a parity check keeps their results identical. No database deletion or migration is run. New artifact collections/indexes are managed by Mongoose.
