import Fuse from "fuse.js";
import {
  ChevronRight,
  Loader2,
  MicVocal,
  Music,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import { Textarea } from "@/components/ui/textarea";

import type { Song } from "./backend.d.ts";
import { useAddSong, useDeleteSong, useGetAllSongs } from "./hooks/useQueries";

// ─── Fuzzy search config ────────────────────────────────────────────────────

const fuseOptions = {
  keys: ["title"],
  threshold: 0.4,
  minMatchCharLength: 1,
};

// ─── Sample seed songs (shown on first load if backend is empty) ─────────────
const _SEED_SONGS: Omit<Song, "id">[] = [
  {
    title: "Bohemian Rhapsody",
    lyrics:
      "Is this the real life?\nIs this just fantasy?\nCaught in a landslide\nNo escape from reality\n\nOpen your eyes\nLook up to the skies and see\nI'm just a poor boy, I need no sympathy\nBecause it's easy come, easy go\nLittle high, little low\nAnyway the wind blows doesn't really matter to me, to me",
  },
  {
    title: "Hotel California",
    lyrics:
      "On a dark desert highway\nCool wind in my hair\nWarm smell of colitas\nRising up through the air\n\nUp ahead in the distance\nI saw a shimmering light\nMy head grew heavy and my sight grew dim\nI had to stop for the night\n\nWelcome to the Hotel California\nSuch a lovely place, such a lovely face\nPlenty of room at the Hotel California\nAny time of year, you can find it here",
  },
  {
    title: "Imagine",
    lyrics:
      "Imagine there's no heaven\nIt's easy if you try\nNo hell below us\nAbove us only sky\n\nImagine all the people\nLivin' for today\nAh-ah-ah\n\nImagine there's no countries\nIt isn't hard to do\nNothing to kill or die for\nAnd no religion, too",
  },
  {
    title: "Stairway to Heaven",
    lyrics:
      "There's a lady who's sure all that glitters is gold\nAnd she's buying a stairway to heaven\nWhen she gets there she knows if the stores are all closed\nWith a word she can get what she came for\n\nOoh, ooh, and she's buying a stairway to heaven",
  },
  {
    title: "Smells Like Teen Spirit",
    lyrics:
      "Load up on guns, bring your friends\nIt's fun to lose and to pretend\nShe's over-bored and self-assured\nOh no, I know a dirty word\n\nHello, hello, hello, how low\nHello, hello, hello, how low\n\nWith the lights out, it's less dangerous\nHere we are now, entertain us",
  },
];

// ─── Sidebar ────────────────────────────────────────────────────────────────

function Sidebar({
  songs,
  selectedSong,
  onSelect,
  isLoading,
}: {
  songs: Song[];
  selectedSong: Song | null;
  onSelect: (song: Song) => void;
  isLoading: boolean;
}) {
  const sorted = [...songs].sort((a, b) => a.title.localeCompare(b.title));

  return (
    <aside className="hidden lg:flex flex-col w-64 xl:w-72 shrink-0 bg-card border-r border-border">
      <div className="px-5 py-4 border-b border-border">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground font-display">
          All Songs
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {songs.length} {songs.length === 1 ? "track" : "tracks"}
        </p>
      </div>
      <ScrollArea className="flex-1 scrollbar-thin">
        {isLoading ? (
          <div className="p-4 space-y-3" data-ocid="sidebar.loading_state">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-8 w-full bg-muted/40" />
            ))}
          </div>
        ) : songs.length === 0 ? (
          <div className="p-6 text-center" data-ocid="sidebar.empty_state">
            <Music className="w-8 h-8 mx-auto mb-2 text-muted-foreground/40" />
            <p className="text-xs text-muted-foreground">No songs yet</p>
          </div>
        ) : (
          <nav data-ocid="sidebar.list" className="p-2">
            {sorted.map((song, idx) => (
              <button
                type="button"
                key={song.id.toString()}
                data-ocid={`sidebar.item.${idx + 1}`}
                onClick={() => onSelect(song)}
                className={`w-full text-left px-3 py-2.5 rounded-md text-sm transition-all duration-150 flex items-center gap-2 group mb-0.5 ${
                  selectedSong?.id === song.id
                    ? "bg-primary/15 text-primary font-medium"
                    : "text-foreground/70 hover:bg-accent hover:text-foreground"
                }`}
              >
                <MicVocal
                  className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                    selectedSong?.id === song.id
                      ? "text-primary"
                      : "text-muted-foreground/50 group-hover:text-muted-foreground"
                  }`}
                />
                <span className="truncate">{song.title}</span>
                {selectedSong?.id === song.id && (
                  <ChevronRight className="w-3 h-3 ml-auto shrink-0 text-primary" />
                )}
              </button>
            ))}
          </nav>
        )}
      </ScrollArea>
    </aside>
  );
}

// ─── Search Bar with Suggestions ────────────────────────────────────────────

function SearchBar({
  songs,
  onSelect,
}: {
  songs: Song[];
  onSelect: (song: Song) => void;
}) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Song[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const fuse = useRef<Fuse<Song>>(new Fuse([], fuseOptions));

  useEffect(() => {
    fuse.current = new Fuse(songs, fuseOptions);
  }, [songs]);

  const handleSearch = useCallback((value: string) => {
    setQuery(value);
    setActiveIdx(-1);
    if (!value.trim()) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    const results = fuse.current
      .search(value)
      .slice(0, 8)
      .map((r) => r.item);
    setSuggestions(results);
    setOpen(true);
  }, []);

  const handleSelect = (song: Song) => {
    onSelect(song);
    setQuery(song.title);
    setOpen(false);
    setSuggestions([]);
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter") {
      if (activeIdx >= 0 && suggestions[activeIdx]) {
        handleSelect(suggestions[activeIdx]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none" />
        <Input
          ref={inputRef}
          data-ocid="search.search_input"
          type="text"
          placeholder="Search for a song..."
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (suggestions.length > 0) setOpen(true);
          }}
          className="pl-12 pr-10 h-14 text-base bg-muted/30 border-border/60 rounded-xl focus:border-primary/60 focus:bg-muted/50 transition-all duration-200 font-body placeholder:text-muted-foreground/50"
          autoComplete="off"
          aria-label="Search for a song"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSuggestions([]);
              setOpen(false);
              inputRef.current?.focus();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="absolute z-50 w-full mt-2 bg-popover border border-border rounded-xl shadow-2xl shadow-black/40 overflow-hidden"
          >
            {suggestions.length === 0 ? (
              <div
                data-ocid="search.empty_state"
                className="py-8 flex flex-col items-center gap-2 text-muted-foreground"
              >
                <Search className="w-5 h-5 opacity-40" />
                <p className="text-sm">
                  No results found for &ldquo;{query}&rdquo;
                </p>
              </div>
            ) : (
              <ul className="py-1.5">
                {suggestions.map((song, idx) => (
                  <li
                    key={song.id.toString()}
                    data-ocid={`search.suggestions.item.${idx + 1}`}
                  >
                    <button
                      type="button"
                      className={`suggestion-item w-full text-left px-4 py-3 flex items-center gap-3 transition-colors duration-100 ${
                        idx === activeIdx
                          ? "bg-accent text-foreground"
                          : "text-foreground/85 hover:bg-accent"
                      }`}
                      onClick={() => handleSelect(song)}
                      onMouseEnter={() => setActiveIdx(idx)}
                      aria-selected={idx === activeIdx}
                    >
                      <MicVocal className="w-4 h-4 shrink-0 text-primary/70" />
                      <span className="font-medium text-sm">{song.title}</span>
                      <ChevronRight className="w-3.5 h-3.5 ml-auto text-muted-foreground/50" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Add Song Dialog ─────────────────────────────────────────────────────────

function AddSongDialog({
  open,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSuccess: () => void;
}) {
  const [title, setTitle] = useState("");
  const [lyrics, setLyrics] = useState("");
  const { mutateAsync: addSong, isPending } = useAddSong();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !lyrics.trim()) return;
    try {
      await addSong({ title: title.trim(), lyrics: lyrics.trim() });
      toast.success(`"${title.trim()}" added to your collection`);
      setTitle("");
      setLyrics("");
      onOpenChange(false);
      onSuccess();
    } catch {
      toast.error("Failed to add song. Please try again.");
    }
  };

  const handleClose = () => {
    if (!isPending) {
      setTitle("");
      setLyrics("");
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        data-ocid="add_song.dialog"
        className="sm:max-w-lg bg-card border-border"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-xl flex items-center gap-2">
            <span className="text-primary">+</span> Add New Song
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5 mt-2">
          <div className="space-y-2">
            <Label
              htmlFor="song-title"
              className="text-sm font-medium text-foreground/80"
            >
              Song Title <span className="text-primary">*</span>
            </Label>
            <Input
              id="song-title"
              data-ocid="add_song.title_input"
              placeholder="e.g. Bohemian Rhapsody"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              disabled={isPending}
              className="bg-muted/30 border-border/60 focus:border-primary/60 h-11"
            />
          </div>
          <div className="space-y-2">
            <Label
              htmlFor="song-lyrics"
              className="text-sm font-medium text-foreground/80"
            >
              Lyrics Content <span className="text-primary">*</span>
            </Label>
            <Textarea
              id="song-lyrics"
              data-ocid="add_song.lyrics_textarea"
              placeholder="Paste or type the full lyrics here..."
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              required
              disabled={isPending}
              rows={10}
              className="bg-muted/30 border-border/60 focus:border-primary/60 resize-none font-mono text-sm leading-relaxed scrollbar-thin"
            />
          </div>
          <DialogFooter className="gap-2 pt-2">
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                data-ocid="add_song.cancel_button"
                disabled={isPending}
                className="border-border/60"
              >
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="submit"
              data-ocid="add_song.save_button"
              disabled={isPending || !title.trim() || !lyrics.trim()}
              className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold"
            >
              {isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Song"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Delete Confirm Dialog ───────────────────────────────────────────────────

function DeleteConfirmDialog({
  open,
  onOpenChange,
  songTitle,
  onConfirm,
  isPending,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  songTitle: string;
  onConfirm: () => void;
  isPending: boolean;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="bg-card border-border">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display">
            Delete Song?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-muted-foreground">
            This will permanently remove{" "}
            <strong className="text-foreground">"{songTitle}"</strong> from your
            collection. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel
            data-ocid="lyrics.cancel_button"
            disabled={isPending}
            className="border-border/60"
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            data-ocid="lyrics.confirm_button"
            onClick={onConfirm}
            disabled={isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Deleting...
              </>
            ) : (
              "Delete"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ─── Lyrics Panel ────────────────────────────────────────────────────────────

function LyricsPanel({
  song,
  onDelete,
}: {
  song: Song | null;
  onDelete: (song: Song) => void;
}) {
  return (
    <div data-ocid="lyrics.panel" className="flex-1 flex flex-col min-h-0">
      <AnimatePresence mode="wait">
        {!song ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            data-ocid="lyrics.empty_state"
            className="flex-1 flex flex-col items-center justify-center py-20 px-8 text-center"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.4, ease: "easeOut" }}
              className="relative mb-8"
            >
              <div className="w-24 h-24 rounded-full bg-muted/30 flex items-center justify-center border border-border/50">
                <MicVocal className="w-10 h-10 text-muted-foreground/30" />
              </div>
              <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center">
                <Search className="w-3 h-3 text-primary/60" />
              </div>
            </motion.div>
            <motion.div
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.4 }}
            >
              <h2 className="font-display text-2xl font-semibold text-foreground/70 mb-3">
                Find Your Song
              </h2>
              <p className="text-muted-foreground max-w-sm leading-relaxed">
                Search for a song above or browse your collection in the
                sidebar. Add your own lyrics using the{" "}
                <span className="text-primary font-medium">Add Song</span>{" "}
                button.
              </p>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key={song.id.toString()}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex-1 flex flex-col min-h-0"
          >
            {/* Song header */}
            <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-4 border-b border-border/50">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-semibold uppercase tracking-widest text-primary/70 font-display">
                    Now Reading
                  </span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground leading-tight">
                  {song.title}
                </h1>
              </div>
              <Button
                variant="ghost"
                size="sm"
                data-ocid="lyrics.delete_button"
                onClick={() => onDelete(song)}
                className="shrink-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors mt-1"
                aria-label="Delete song"
              >
                <Trash2 className="w-4 h-4 mr-1.5" />
                <span className="hidden sm:inline text-sm">Delete</span>
              </Button>
            </div>

            {/* Lyrics */}
            <ScrollArea className="flex-1 scrollbar-thin">
              <div className="px-6 py-6">
                <pre className="lyrics-text text-sm sm:text-base leading-loose">
                  {song.lyrics}
                </pre>
              </div>
            </ScrollArea>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── App Shell ───────────────────────────────────────────────────────────────

export default function App() {
  const { data: songs = [], isLoading } = useGetAllSongs();
  const { mutateAsync: deleteSong, isPending: isDeleting } = useDeleteSong();
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [songToDelete, setSongToDelete] = useState<Song | null>(null);

  // If selected song was deleted, deselect
  useEffect(() => {
    if (selectedSong && !songs.find((s) => s.id === selectedSong.id)) {
      setSelectedSong(null);
    }
  }, [songs, selectedSong]);

  const handleDeleteRequest = (song: Song) => {
    setSongToDelete(song);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!songToDelete) return;
    try {
      await deleteSong(songToDelete.id);
      toast.success(`"${songToDelete.title}" removed`);
      if (selectedSong?.id === songToDelete.id) setSelectedSong(null);
      setDeleteDialogOpen(false);
      setSongToDelete(null);
    } catch {
      toast.error("Failed to delete. Please try again.");
    }
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background">
      {/* Header */}
      <header className="shrink-0 border-b border-border/60 bg-card/50 backdrop-blur-sm z-10">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center">
              <MicVocal className="w-4.5 h-4.5 text-primary" />
            </div>
            <span className="font-display font-bold text-lg tracking-tight text-foreground hidden sm:inline">
              LyricsFinder
            </span>
          </div>

          <div className="flex-1 max-w-xl">
            {isLoading ? (
              <Skeleton className="h-14 w-full rounded-xl bg-muted/40" />
            ) : (
              <SearchBar songs={songs} onSelect={setSelectedSong} />
            )}
          </div>

          <Button
            data-ocid="add_song.open_modal_button"
            onClick={() => setAddDialogOpen(true)}
            className="shrink-0 bg-primary text-primary-foreground hover:bg-primary/90 font-semibold gap-2 shadow-lg shadow-primary/20"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Song</span>
          </Button>
        </div>
      </header>

      {/* Body */}
      <div className="flex-1 flex overflow-hidden max-w-screen-xl mx-auto w-full">
        {/* Sidebar */}
        <Sidebar
          songs={songs}
          selectedSong={selectedSong}
          onSelect={setSelectedSong}
          isLoading={isLoading}
        />

        {/* Main content */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {isLoading ? (
            <div
              className="flex-1 flex flex-col gap-6 p-6"
              data-ocid="lyrics.loading_state"
            >
              <Skeleton className="h-12 w-1/2 bg-muted/40" />
              <Skeleton className="h-4 w-full bg-muted/40" />
              <Skeleton className="h-4 w-5/6 bg-muted/40" />
              <Skeleton className="h-4 w-4/5 bg-muted/40" />
              <Skeleton className="h-4 w-full bg-muted/40" />
              <Skeleton className="h-4 w-3/4 bg-muted/40" />
            </div>
          ) : (
            <LyricsPanel song={selectedSong} onDelete={handleDeleteRequest} />
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="shrink-0 border-t border-border/40 bg-card/30">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 h-10 flex items-center justify-between">
          <p className="text-xs text-muted-foreground/50">
            {songs.length} {songs.length === 1 ? "song" : "songs"} in your
            collection
          </p>
          <p className="text-xs text-muted-foreground/50">
            © {new Date().getFullYear()}. Built with love using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary transition-colors"
            >
              caffeine.ai
            </a>
          </p>
        </div>
      </footer>

      {/* Dialogs */}
      <AddSongDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        onSuccess={() => {}}
      />

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={(v) => {
          setDeleteDialogOpen(v);
          if (!v) setSongToDelete(null);
        }}
        songTitle={songToDelete?.title ?? ""}
        onConfirm={handleDeleteConfirm}
        isPending={isDeleting}
      />

      <Toaster
        position="bottom-right"
        toastOptions={{
          className: "bg-card border-border text-foreground font-body",
        }}
      />
    </div>
  );
}
