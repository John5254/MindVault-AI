# MINDVAULT AI — Phase 1

## Completed

- Six functional sections with responsive, collapsible navigation.
- Overview with live counts, recent notes and real learning activity; no seeded or fabricated user data.
- Notes: create, read, edit, delete, categories, tags, title/content/tag search, grid/list views.
- IndexedDB persistence for notes, learning materials, session scores and preferences.
- AI Studio: five selectable tools, vault-note input, detail/difficulty selection, input validation. No inference requests or fake responses.
- Learning Lab: manually authored flashcards, card flipping and recall scoring; manually authored quizzes with answer selection and scoring; persistent revision history.
- Knowledge Explorer: search, category filtering and tag discovery.
- Settings: local profile, compact cards, future AI preference, privacy consent preference, storage information, JSON backup export and confirmed data clearing.
- Loading, empty, validation and storage-error states.

## Structure

- `src/routes/`: one route per workspace section; `__root.tsx` mounts shared navigation, the vault provider and notifications.
- `src/components/`: shared shell, note editors/detail dialogs, knowledge views, and local state provider; `ui/` contains design-system controls.
- `src/lib/vault-storage.ts`: browser-safe types, IndexedDB functions, search, validation and quiz scoring.
- `src/styles.css`: semantic color/font tokens, shared layout and responsive styling.
- `src/test/`: route and local persistence/logic tests.
- `src/assets/`: hosted custom neural artwork pointer.

## Not configured — requires Phase 1 review first

Firebase AI Logic hybrid inference, supported Gemini Nano/on-device capability detection, cloud-hosted Gemini, Firebase Authentication, Firestore and App Check. No Firebase SDK or direct Gemini endpoint is connected. Preferences for these future capabilities do not activate them.

## Local-data limits

Data belongs to this browser profile and origin, not a signed-in account. Clearing browser/site storage removes it. Local data is not application-encrypted. Preview and a published domain have separate local vaults. Export a backup before changing origins. The backup is export-only in Phase 1; importing is not implemented.
