import { SongMakeYourOwn } from "@/components/song-make-your-own";

// On a song page Make your own is a text link at the end of the app bar
// (docs/mockup.html#maker-song, #teammate-song; REQ-8, BUG-16).
export default function AppbarSongPage() {
  return (
    <>
      <span className="spacer" />
      <SongMakeYourOwn />
    </>
  );
}
