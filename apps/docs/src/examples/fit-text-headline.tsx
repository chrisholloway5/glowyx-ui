import { FitText } from "glowyx-ui";

export default function FitTextHeadline() {
  return (
    <section className="w-full max-w-xl">
      <FitText render={<h2 />}>Spring plant fair</FitText>
      <p className="mt-3 text-muted-foreground">
        Saturday and Sunday in the walled garden, from nine until the last tray is gone.
      </p>
    </section>
  );
}
