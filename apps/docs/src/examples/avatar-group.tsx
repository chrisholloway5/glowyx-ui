import { Avatar, AvatarFallback, AvatarGroup } from "glowyx-ui";

export default function AvatarGroupExample() {
  return (
    <AvatarGroup>
      <Avatar>
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>MK</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>JD</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>
          <span dir="ltr">+2</span>
        </AvatarFallback>
      </Avatar>
    </AvatarGroup>
  );
}
