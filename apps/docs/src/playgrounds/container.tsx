import { Container } from "glowyx-ui";

export default function Page() {
  return (
    <main className="w-full rounded-lg bg-muted py-10">
      <Container size="prose">
        <div className="rounded-md border border-foreground/40 border-dashed bg-background p-6">
          <h3 className="font-semibold text-lg">Orders</h3>
          <p className="pt-2 text-muted-foreground">
            The dashed line is the edge of what the container holds.
          </p>
        </div>
      </Container>
    </main>
  );
}
