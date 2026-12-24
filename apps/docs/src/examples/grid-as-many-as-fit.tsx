import { Grid } from "glowyx-ui";

const people = [
  { name: "Mira Kovac", role: "Ceramics" },
  { name: "Tom Adeyemi", role: "Weaving" },
  { name: "Ines Duarte", role: "Bookbinding" },
  { name: "Jonas Lind", role: "Joinery" },
  { name: "Aiko Mori", role: "Printmaking" },
];

export default function GridAsManyAsFit() {
  return (
    <Grid minItemWidth="11rem" maxColumns={4} gap={3} width="fill" render={<ul />}>
      {people.map(({ name, role }) => (
        <li key={name} className="rounded-xl border border-border bg-card p-4 text-sm">
          <p className="font-medium">{name}</p>
          <p className="text-muted-foreground">{role}</p>
        </li>
      ))}
    </Grid>
  );
}
