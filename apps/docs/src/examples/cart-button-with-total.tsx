import { CartButton, MoneyProvider } from "glowyx-ui";

export default function CartButtonWithTotal() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      {/* A container, so that a narrow header shows the icon alone. */}
      <header className="@container w-full max-w-md rounded-lg border border-border">
        <div className="flex items-center justify-between gap-4 px-4 py-2">
          <span className="font-semibold">Paper and Ink</span>
          <CartButton count={3} total="147.00" variant="outline" />
        </div>
      </header>
    </MoneyProvider>
  );
}
