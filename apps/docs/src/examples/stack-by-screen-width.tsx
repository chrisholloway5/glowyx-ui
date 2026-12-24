import { Button, Stack } from "glowyx-ui";

export default function StackByScreenWidth() {
  return (
    <Stack
      direction={{ base: "column", md: "row" }}
      align={{ md: "center" }}
      justify="between"
      gap={{ base: 4, md: 8 }}
      width="fill"
    >
      <Stack gap={1}>
        <p className="font-medium">Your trial ends on Friday</p>
        <p className="text-muted-foreground text-sm">
          Pick a plan to keep your projects and everyone's comments.
        </p>
      </Stack>
      <Button>See the plans</Button>
    </Stack>
  );
}
