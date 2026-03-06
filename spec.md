# Song Lyrics Finder

## Current State
New project. No existing code.

## Requested Changes (Diff)

### Add
- Fuzzy search bar with real-time suggestions using Fuse.js
- "Add Song" button that opens a modal form with Song Title and Lyrics Content fields
- Save/Done button that persists song data to localStorage
- Lyrics display panel that shows full lyrics when a song is selected from search results
- Sample seed songs so the app is useful on first load
- Responsive layout for mobile and desktop

### Modify
N/A

### Remove
N/A

## Implementation Plan
- Backend: Store songs with title and lyrics fields. Expose CRUD operations: addSong, getSongs, getSong, deleteSong.
- Frontend:
  - Load songs from backend on app start; also sync with localStorage for persistence
  - Search input wired to Fuse.js for fuzzy matching on song titles
  - Dropdown suggestions list appears as user types
  - Clicking a suggestion loads lyrics into main display area
  - "Add Song" button opens a Dialog/Modal with Title and Lyrics textarea
  - Save persists to backend and updates local Fuse.js index
  - Empty state shown when no song is selected
  - Responsive single-column layout on mobile, two-column on desktop
