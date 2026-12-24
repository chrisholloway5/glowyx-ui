import { AvatarName } from "glowyx-ui";

// Inline pictures: the docs use no external images, so a page never logs a failed request.
const portrait = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#c7d2fe"/><circle cx="48" cy="38" r="16" fill="#4338ca"/><path d="M16 96c0-20 14-34 32-34s32 14 32 34z" fill="#4338ca"/></svg>',
)}`;

const logo = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#0f766e"/><path d="M22 66 48 26l26 40z" fill="#ccfbf1"/></svg>',
)}`;

export default function AvatarExtrasNames() {
  return (
    <div className="flex flex-col gap-4">
      <AvatarName name="Jo Doyle" detail="Product designer" src={portrait} />
      <AvatarName name="Ana María López" detail="ana@example.com" />
      <AvatarName name="Fjordline Travel" detail="12 members" src={logo} shape="square" />
    </div>
  );
}
