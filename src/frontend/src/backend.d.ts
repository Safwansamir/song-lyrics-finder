import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Song {
    id: bigint;
    title: string;
    lyrics: string;
}
export interface backendInterface {
    addSong(title: string, lyrics: string): Promise<bigint>;
    deleteSong(id: bigint): Promise<void>;
    getAllSongs(): Promise<Array<Song>>;
    getSong(id: bigint): Promise<Song>;
    init(): Promise<void>;
}
