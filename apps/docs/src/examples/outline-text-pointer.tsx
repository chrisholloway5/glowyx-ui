import { OutlineText } from "glowyx-ui";

export default function OutlineTextPointer() {
  return (
    <h2 className="max-w-3xl text-center font-extrabold text-6xl sm:text-8xl">
      <OutlineText fill="pointer" thickness="thin" reach={160}>
        Look a little closer
      </OutlineText>
    </h2>
  );
}
