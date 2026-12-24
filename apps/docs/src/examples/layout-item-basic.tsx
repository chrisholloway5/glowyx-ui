import { LayoutItem, Stack } from "glowyx-ui";

const box = "rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-center text-sm";

export default function LayoutItemBasic() {
  return (
    <Stack
      direction="row"
      gap={2}
      padding={3}
      width="fill"
      className="rounded-xl border border-border border-dashed"
    >
      <LayoutItem width="hug" className={box}>
        Hug
      </LayoutItem>
      <LayoutItem width="fill" className={box}>
        Fill
      </LayoutItem>
      <LayoutItem width={20} className={box}>
        Fixed
      </LayoutItem>
    </Stack>
  );
}
