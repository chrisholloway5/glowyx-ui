import { EmailFrame, EmailImage } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type emailImage from "../content/items/email-image.ts";

const hills = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240"><path fill="#bcd3e6" d="M0 0h480v240H0z"/><circle cx="360" cy="70" r="28" fill="#fff3cf"/><path fill="#7ea58a" d="M0 170c90-60 170-50 250-10s160 30 230-20v100H0z"/><path fill="#4d7a62" d="M0 210c110-40 260-40 480 0v30H0z"/></svg>',
)}`;

export default function EmailImageVariant({ rounded, state }: CombinationOf<typeof emailImage>) {
  return (
    <EmailFrame title="The hills" variant="plain" width={240} className="w-60 max-w-full">
      <EmailImage
        src={state === "shown" ? hills : "data:image/png;base64,"}
        alt="Green hills on a clear day"
        width={240}
        height={120}
        rounded={rounded === "yes"}
        space={0}
      />
    </EmailFrame>
  );
}
