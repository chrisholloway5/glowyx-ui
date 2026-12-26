import { BackLink, Heading } from "glowyx-ui";

export default function BackLinkBasic() {
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-2">
      <BackLink href="/customers">Back to Customers</BackLink>
      <Heading level={3}>Ada Brandt</Heading>
      <p className="text-muted-foreground text-sm">Customer since 2019, 14 orders</p>
    </div>
  );
}
