import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Song } from "../backend.d.ts";
import { useActor } from "./useActor";

const SONGS_KEY = "songs";
const LS_KEY = "lyricsfindr_songs";

function songsToLS(songs: Song[]) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(songs));
  } catch {
    // ignore quota errors
  }
}

function songsFromLS(): Song[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<{
      id: string;
      title: string;
      lyrics: string;
    }>;
    return parsed.map((s) => ({ ...s, id: BigInt(s.id) }));
  } catch {
    return [];
  }
}

export function useGetAllSongs() {
  const { actor, isFetching } = useActor();
  return useQuery<Song[]>({
    queryKey: [SONGS_KEY],
    queryFn: async () => {
      if (!actor) return songsFromLS();
      const songs = await actor.getAllSongs();
      songsToLS(songs);
      return songs;
    },
    initialData: songsFromLS,
    enabled: !!actor && !isFetching,
    staleTime: 30_000,
  });
}

export function useAddSong() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      title,
      lyrics,
    }: { title: string; lyrics: string }) => {
      if (!actor) throw new Error("Actor not ready");
      const id = await actor.addSong(title, lyrics);
      return id;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: [SONGS_KEY] });
      const songs = queryClient.getQueryData<Song[]>([SONGS_KEY]) ?? [];
      songsToLS(songs);
    },
  });
}

export function useDeleteSong() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Actor not ready");
      await actor.deleteSong(id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: [SONGS_KEY] });
      const songs = queryClient.getQueryData<Song[]>([SONGS_KEY]) ?? [];
      songsToLS(songs);
    },
  });
}
