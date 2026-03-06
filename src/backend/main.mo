import Nat "mo:core/Nat";
import Map "mo:core/Map";
import Order "mo:core/Order";
import Array "mo:core/Array";
import Iter "mo:core/Iter";
import Runtime "mo:core/Runtime";

actor {
  type Song = {
    id : Nat;
    title : Text;
    lyrics : Text;
  };

  module Song {
    public func compare(s1 : Song, s2 : Song) : Order.Order {
      Nat.compare(s1.id, s2.id);
    };
  };

  let songStore = Map.empty<Nat, Song>();
  var nextId = 1;

  // Seed with sample songs on first deploy
  public shared ({ caller }) func init() : async () {
    if (songStore.size() == 0) {
      let samples = [
        (
          "Whispering Mountains",
          "The mountains call my name, In echoes pure and clear. Their whispers bring me solace, And gently draw me near.",
        ),
        (
          "Ocean's Embrace",
          "Waves crash on sandy shores, Salt carries in the breeze. The ocean's gentle murmur lulls my heart with ease.",
        ),
        (
          "City Lights",
          "Neon flashing, city bright, Reflections skitter in the night. Footsteps linger, hearts ignite, In shadows cast by glowing light.",
        ),
        (
          "Silent Meadows",
          "Dew drops glisten in the morn, Fickle breezes gently form. Silent whispers, tranquil eyes, Meadows sing with lullabies.",
        ),
        (
          "Starry Dreams",
          "Stars above, a tapestry sewn, Weaving hopes I've always known. Through the night, my wishes fly, Chasing dreams that never die.",
        ),
      ];

      for ((title, lyrics) in samples.values()) {
        let song : Song = { id = nextId; title; lyrics };
        songStore.add(nextId, song);
        nextId += 1;
      };
    };
  };

  public shared ({ caller }) func addSong(title : Text, lyrics : Text) : async Nat {
    let song : Song = { id = nextId; title; lyrics };
    songStore.add(nextId, song);
    nextId += 1;
    song.id;
  };

  public query ({ caller }) func getSong(id : Nat) : async Song {
    switch (songStore.get(id)) {
      case (null) { Runtime.trap("Song does not exist") };
      case (?song) { song };
    };
  };

  public query ({ caller }) func getAllSongs() : async [Song] {
    songStore.values().toArray().sort();
  };

  public shared ({ caller }) func deleteSong(id : Nat) : async () {
    switch (songStore.get(id)) {
      case (null) { Runtime.trap("Song does not exist") };
      case (?_) {
        songStore.remove(id);
      };
    };
  };
};
