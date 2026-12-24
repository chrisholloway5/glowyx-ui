import { Card, CardContent, CardHeader, LinkArea, LinkOverlay } from "glowyx-ui";

export default function LinkOverlaySelectable() {
  return (
    <LinkArea lift selectable render={<Card />} className="max-w-sm">
      <CardHeader>
        <h3 className="font-semibold text-lg leading-snug">
          <LinkOverlay href="#invoice-2041">Invoice 2041</LinkOverlay>
        </h3>
      </CardHeader>
      <CardContent className="text-sm">
        <p>Pay to NL91 ABNA 0417 1643 00</p>
        <p className="mt-1 text-muted-foreground">Due on 14 March</p>
      </CardContent>
    </LinkArea>
  );
}
