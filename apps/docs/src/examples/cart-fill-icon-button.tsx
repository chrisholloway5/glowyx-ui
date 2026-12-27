"use client";

import { Button, CartButton, CartFillIcon } from "glowyx-ui";
import { useState } from "react";

export default function CartFillIconButton() {
  const [count, setCount] = useState(3);
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <header className="flex items-center justify-between rounded-lg border border-border px-4 py-2">
        <span className="font-semibold">Paper and Ink</span>
        <CartButton
          count={count}
          total={count * 9}
          currency="EUR"
          locale="en-IE"
          indicator="dot"
          icon={<CartFillIcon count={count} />}
          render={<a href="#cart" suppressHydrationWarning />}
        />
      </header>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="outline" onClick={() => setCount(count + 1)}>
          Add a notebook
        </Button>
        <Button variant="outline" disabled={count === 0} onClick={() => setCount(count - 1)}>
          Take one out
        </Button>
      </div>
    </div>
  );
}
