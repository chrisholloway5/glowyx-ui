import { LayoutItem, Stack } from "glowyx-ui";

const box = "rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-center text-sm";

export default function LayoutItemShares() {
  return (
    <Stack
      direction={{ base: "column", sm: "row" }}
      gap={3}
      padding={3}
      width="fill"
      height={36}
      className="rounded-xl border border-border border-dashed"
    >
      <LayoutItem width="fill" height="fill" grow={2} className={box}>
        Two shares
      </LayoutItem>
      <LayoutItem width="fill" height="fill" className={box}>
        One share
      </LayoutItem>
    </Stack>
  );
}
