import { Avatar, AvatarFallback, AvatarImage } from "glowyx-ui";

// An inline portrait: the docs use no external images, so a page never logs a failed request.
const portrait = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#c7d2fe"/><circle cx="48" cy="38" r="16" fill="#4338ca"/><path d="M16 96c0-20 14-34 32-34s32 14 32 34z" fill="#4338ca"/></svg>',
)}`;

export default function AvatarBasic() {
  return (
    <div className="flex items-center gap-4">
      <Avatar size="lg">
        <AvatarImage src={portrait} alt="Jo Doyle" />
        <AvatarFallback>JD</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
      <Avatar size="sm">
        <AvatarFallback>MK</AvatarFallback>
      </Avatar>
    </div>
  );
}
