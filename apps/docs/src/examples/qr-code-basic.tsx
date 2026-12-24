import { QrCode } from "glowyx-ui";

export default function QrCodeBasic() {
  return (
    <div className="flex max-w-full flex-wrap items-center gap-6">
      <QrCode value="https://example.com/menu" label="Code for the menu" />
      <div className="grid gap-1">
        <p className="font-medium">See the menu on your phone</p>
        <p className="text-muted-foreground text-sm">
          Point the camera at the code, or open{" "}
          <a href="https://example.com/menu" className="text-foreground underline">
            example.com/menu
          </a>
          .
        </p>
      </div>
    </div>
  );
}
