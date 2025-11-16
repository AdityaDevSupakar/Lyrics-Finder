

export interface Source {
  uri: string;
  title: string;
}

export interface Person {
  name: string;
  imageUrl: string;
}

export interface SongDetails {
  songName: string;
  filmName: string;
  filmReleaseYear: string;
  singers: Person[];
  composer: Person;
  lyricist: Person;
  originalLanguage: string;
  originalLyrics: string;
  translatedLyrics: string;
  youtubeVideoId: string;
  maleActor: Person;
  femaleActor: Person;
  albumArtUrl: string;
}

export interface HistoryEntry {
  songTitle: string;
  language: string;
}