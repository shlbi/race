/* Render the race application at the site root. */
import RaceApp from "./race-app";
/** Open the race discovery application at the root path. */
export default function Home() {
  return <RaceApp initialPath="/" />;
}
