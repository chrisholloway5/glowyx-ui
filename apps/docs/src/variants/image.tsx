import { Image } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type image from "../content/items/image.ts";

const boat = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><path fill="#cfe0f7" d="M0 0h600v400H0z"/><circle cx="450" cy="100" r="36" fill="#fff4d6"/><path fill="#5f86bf" d="M0 270h600v130H0z"/><path fill="#f8f5ee" d="M306 70c70 60 96 110 100 164H306z"/><path fill="#e2684a" d="M294 96c-20 60-52 104-94 138h94z"/><path fill="#27375a" d="M180 250h250l-34 50H216z"/></svg>',
)}`;

export default function ImageVariant({ state, ...props }: CombinationOf<typeof image>) {
  return (
    <Image
      {...props}
      src={state === "error" ? undefined : boat}
      alt="A sailing boat"
      ratio={props.shape === "circle" ? 1 : 4 / 3}
      // The browser leaves a lazy picture that isn't displayed alone, so this one goes on loading.
      imageClassName={state === "loading" ? "hidden" : undefined}
      className="w-40 max-w-full"
    />
  );
}
