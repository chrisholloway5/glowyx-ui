import { Avatar, AvatarFallback, CircularProgress } from "glowyx-ui";

export default function CircularProgressAroundAvatar() {
  return (
    <div className="flex items-center gap-4">
      <CircularProgress value={45} size="lg" thickness="thin" aria-label="Uploading your picture">
        <Avatar className="size-13">
          <AvatarFallback>AL</AvatarFallback>
        </Avatar>
      </CircularProgress>
      <div className="grid gap-0.5 text-sm">
        <span className="font-medium">Ada Lovelace</span>
        <span className="text-muted-foreground">Uploading your picture</span>
      </div>
    </div>
  );
}
