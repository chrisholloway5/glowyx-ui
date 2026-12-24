import { Avatar, AvatarFallback, AvatarImage } from "glowyx-ui";

const sizes = ["xs", "sm", "md", "lg", "xl", "2xl"] as const;

const portrait = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#c7d2fe"/><circle cx="48" cy="38" r="16" fill="#4338ca"/><path d="M16 96c0-20 14-34 32-34s32 14 32 34z" fill="#4338ca"/></svg>',
)}`;

export default function AvatarExtrasSizesAndShapes() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-4">
        {sizes.map((size) => (
          <Avatar key={size} size={size}>
            <AvatarImage src={portrait} alt={`Jo Doyle, size ${size}`} />
            <AvatarFallback>JD</AvatarFallback>
          </Avatar>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-4">
        {sizes.map((size) => (
          <Avatar key={size} size={size} shape="square">
            <AvatarFallback>FT</AvatarFallback>
          </Avatar>
        ))}
      </div>
    </div>
  );
}
