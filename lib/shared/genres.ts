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

export function isGenreId(value: unknown): value is GenreId {
  return GENRES.some((g) => g.id === value);
}
