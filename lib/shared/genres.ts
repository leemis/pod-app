// The six genres, in the order the make page shows them (REQ-3 AC1).

export const GENRES = [
  { id: "country", name: "Country" },
  { id: "pop", name: "Pop" },
  { id: "metal", name: "Metal" },
  { id: "rock", name: "Rock" },
  { id: "christmas", name: "Christmas" },
  { id: "surprise", name: "Surprise Me" },
] as const;

export type GenreId = (typeof GENRES)[number]["id"];

/** The five named genres: what a song is sung in, and what Surprise Me picks from (REQ-3 AC4). */
export const NAMED_GENRES = ["country", "pop", "metal", "rock", "christmas"] as const satisfies readonly GenreId[];

export type NamedGenreId = (typeof NAMED_GENRES)[number];

export function isGenreId(value: unknown): value is GenreId {
  return GENRES.some((g) => g.id === value);
}

export function isNamedGenreId(value: unknown): value is NamedGenreId {
  return NAMED_GENRES.some((g) => g === value);
}

export function genreName(id: GenreId): string {
  return GENRES.find((g) => g.id === id)?.name ?? id;
}

/** "Country", or "Surprise Me: Country" when Surprise Me picked it (REQ-3 AC4). */
export function genreLabel(genre: NamedGenreId, surprise: boolean): string {
  return surprise ? `${genreName("surprise")}: ${genreName(genre)}` : genreName(genre);
}
