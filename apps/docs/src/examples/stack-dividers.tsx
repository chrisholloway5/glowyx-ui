import { Stack } from "glowyx-ui";

const figures = [
  { label: "Visitors", value: "12,480" },
  { label: "Sign-ups", value: "394" },
  { label: "Conversion", value: "3.2%" },
];

export default function StackDividers() {
  return (
    <Stack direction={{ base: "column", sm: "row" }} gap={{ base: 4, sm: 5 }} divider>
      {figures.map(({ label, value }) => (
        <Stack key={label} gap={1}>
          <span className="text-muted-foreground text-sm">{label}</span>
          <span className="font-semibold text-2xl tabular-nums">{value}</span>
        </Stack>
      ))}
    </Stack>
  );
}
