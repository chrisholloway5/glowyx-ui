const name = "minutes-of-the-spring-meeting-final.pdf";

/** The whole name lies unseen under a short one, to be found, copied and read out. */
export default function SoundCutName() {
  return (
    <p className="relative w-40 overflow-hidden whitespace-nowrap">
      <span className="text-transparent">{name}</span>
      <span aria-hidden="true" className="absolute inset-0 text-foreground">
        minutes-o….pdf
      </span>
    </p>
  );
}
