import {
  Backdrop,
  BackdropContent,
  BackdropLayer,
  GridPattern,
  Heading,
  ScrollArea,
  Text,
} from "glowyx-ui";

export default function BackdropWholePage() {
  return (
    // The frame stands for the window here. On a page, Backdrop goes around everything else.
    // Its padding is the room for the ring that shows the focus of what scrolls.
    <div className="h-80 w-full overflow-hidden rounded-lg border border-border p-1 contain-paint">
      <ScrollArea aria-label="A long page" className="h-full">
        <Backdrop fixed>
          <BackdropLayer>
            <GridPattern variant="dots" />
          </BackdropLayer>
          <BackdropContent panel="soft" className="mx-auto max-w-prose">
            <Heading level={3} size="title-xl">
              How to mend a stone wall
            </Heading>
            <Text>
              Take it down first. A wall that leans has lost its middle, and no stone put on top
              will bring that back. Lay the stones out on the grass, the large ones nearest.
            </Text>
            <Text>
              Then set the largest in the trench, with their long sides into the wall. Fill the
              middle as you go, with small stones that you place and don't throw.
            </Text>
            <Text>
              Every stone sits on two and under two. When one rocks, turn it before you wedge it.
              Put a long one right through the wall at the height of your knee.
            </Text>
            <Text>
              The last row stands on its edge. It is heavy, it holds the rest down, and sheep don't
              like to jump over it.
            </Text>
          </BackdropContent>
        </Backdrop>
      </ScrollArea>
    </div>
  );
}
