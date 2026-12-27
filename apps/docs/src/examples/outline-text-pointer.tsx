import { OutlineText } from "glowyx-ui";

export default function OutlineTextPointer() {
  return (
    // Never wider than the window with its longest word, however large somebody sets the text.
    <h2 className="max-w-3xl text-center font-extrabold text-[min(3.75rem,22vw)] leading-none sm:text-[min(6rem,22vw)]">
      <OutlineText fill="pointer" thickness="thin" reach={160}>
        Look a little closer
      </OutlineText>
    </h2>
  );
}
