import { Button, Container } from "glowyx-ui";

export default function ContainerBasic() {
  return (
    <div className="w-full rounded-xl border border-border bg-card text-card-foreground">
      <div className="border-border border-b">
        <Container size="md" className="flex items-center justify-between gap-4 py-3">
          <span className="font-semibold">Harbour Kitchen</span>
          <Button size="sm">Book a table</Button>
        </Container>
      </div>
      <Container size="md" className="py-10">
        <h3 className="font-semibold text-2xl">What the boats bring in</h3>
        <p className="mt-2 max-w-prose text-muted-foreground">
          We write the menu at noon, when we know what was caught. Lunch is from twelve to three,
          dinner from six until the last guest leaves.
        </p>
      </Container>
      <div className="border-border border-t text-muted-foreground text-sm">
        <Container size="md" className="py-3">
          Quay 4, open Tuesday to Sunday
        </Container>
      </div>
    </div>
  );
}
