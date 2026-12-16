// The six genre tiles: one native radio group, so arrow keys move the pick
// and the tile shows a focus ring (REQ-3 AC1, AC2, AC5).
import { GENRES, type GenreId } from "@/lib/shared/genres";
import { Icon, type IconName } from "./icon";

/** Each genre's icon: on its tile, and as the song art on the song page. */
export const GENRE_ICONS: Record<GenreId, IconName> = {
  country: "hat",
  pop: "sparkle",
  metal: "bolt",
  rock: "guitar",
  christmas: "tree",
  surprise: "shuffle",
};

type Props = {
  name: string;
  value: GenreId | null;
  onChange: (genre: GenreId) => void;
  error?: string;
};

export function GenreTiles({ name, value, onChange, error }: Props) {
  const legendId = `${name}-legend`;
  const errorId = `${name}-error`;
  return (
    <fieldset className="stack genre-group" aria-describedby={error ? errorId : undefined}>
      <legend className="field-label" id={legendId}>
        Pick a genre
      </legend>
      <div className="genres" role="radiogroup" aria-labelledby={legendId}>
        {GENRES.map((genre) => (
          <label className="genre" key={genre.id}>
            <input
              type="radio"
              name={name}
              value={genre.id}
              checked={value === genre.id}
              onChange={() => onChange(genre.id)}
            />
            <span className="genre-icon">
              <Icon name={GENRE_ICONS[genre.id]} />
            </span>
            {genre.name}
          </label>
        ))}
      </div>
      {error ? (
        <div className="field-error" id={errorId}>
          <Icon name="alert" small />
          {error}
        </div>
      ) : null}
    </fieldset>
  );
}
