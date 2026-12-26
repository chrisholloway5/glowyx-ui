import { SpoilerText } from "glowyx-ui";

export default function SpoilerTextFilm() {
  return (
    <p className="max-w-md text-pretty text-lg leading-relaxed">
      For two hours the village looks for whoever puts out the lamp each night. In the last scene{" "}
      <SpoilerText label="Show the ending">
        the keeper’s daughter climbs the tower, and we see that she wants the ships to stay
      </SpoilerText>
      . See it in a dark room.
    </p>
  );
}
