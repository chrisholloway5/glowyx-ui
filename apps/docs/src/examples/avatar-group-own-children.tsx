import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarMark,
  initialsOf,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "glowyx-ui";

const people = [
  { id: "ana", name: "Ana López", online: true },
  { id: "ben", name: "Ben Okafor", online: false },
  { id: "chloe", name: "Chloé Martin", online: true },
  { id: "dev", name: "Dev Patel", online: false },
  { id: "elif", name: "Elif Yılmaz", online: false },
  { id: "finn", name: "Finn Berg", online: false },
];

export default function AvatarGroupOwnChildren() {
  return (
    <AvatarGroup label="In this document" max={4} size="lg">
      {people.map(({ id, name, online }) => (
        <Tooltip key={id}>
          <TooltipTrigger render={<a href={`#${id}`} />}>
            <AvatarMark mark={online && <span className="bg-success" />} label="Online">
              <Avatar aria-hidden="true">
                <AvatarFallback>{initialsOf(name)}</AvatarFallback>
              </Avatar>
              <span className="sr-only">{name}</span>
            </AvatarMark>
          </TooltipTrigger>
          <TooltipContent>{online ? `${name}, online` : name}</TooltipContent>
        </Tooltip>
      ))}
    </AvatarGroup>
  );
}
