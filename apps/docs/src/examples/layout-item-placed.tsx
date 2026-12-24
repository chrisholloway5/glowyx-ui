import { Avatar, AvatarFallback, LayoutItem, Stack } from "glowyx-ui";

export default function LayoutItemPlaced() {
  return (
    <Stack direction="row" gap={3} align="center">
      <Stack width="hug">
        <Avatar>
          <AvatarFallback>MK</AvatarFallback>
        </Avatar>
        <LayoutItem
          place="bottom-end"
          width={3}
          height={3}
          className="rounded-full bg-success ring-2 ring-background forced-colors:border"
          render={<span role="img" aria-label="Online" />}
        />
      </Stack>
      <p className="font-medium text-sm">Mira Kovac</p>
    </Stack>
  );
}
