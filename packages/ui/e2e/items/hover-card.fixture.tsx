import {
  Avatar,
  AvatarFallback,
  Button,
  HoverCard,
  HoverCardActions,
  HoverCardContent,
  HoverCardFacts,
  HoverCardGroup,
  HoverCardHeader,
  HoverCardMedia,
  HoverCardTrigger,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Card({ name }: { name: string }) {
  return (
    <HoverCard openDelay={100}>
      <HoverCardTrigger>{name}</HoverCardTrigger>
      <HoverCardContent>
        <HoverCardMedia />
        <HoverCardHeader
          avatar={
            <Avatar size="lg">
              <AvatarFallback>{name[0]}</AvatarFallback>
            </Avatar>
          }
          name={`About ${name}`}
          description={"Averyveryverylongwordwithoutanyplacetobreakitinto".repeat(2)}
        />
        <HoverCardFacts
          items={[{ label: "Address", value: `https://example.com/${"a".repeat(80)}` }]}
        />
        <HoverCardActions>
          <Button size="sm">Follow</Button>
          <Button size="sm">Message</Button>
        </HoverCardActions>
      </HoverCardContent>
    </HoverCard>
  );
}

let tries = 0;
async function fail() {
  tries += 1;
  await new Promise((resolve) => setTimeout(resolve, 200));
  if (tries === 1) throw new Error("offline");
  return "Order 2041";
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main style={{ height: "200vh", padding: 40 }}>
      <Button>Before</Button>
      <p>
        Ask <Card name="Mara" />
      </p>
      <div style={{ display: "flex", gap: 8, marginTop: 400 }}>
        <HoverCardGroup>
          <Card name="Ada" />
          <Card name="Ben" />
        </HoverCardGroup>
      </div>
      <HoverCard load={fail}>
        <HoverCardTrigger>Order</HoverCardTrigger>
        <HoverCardContent>{(name: string) => <HoverCardHeader name={name} />}</HoverCardContent>
      </HoverCard>
    </main>,
  );
}
