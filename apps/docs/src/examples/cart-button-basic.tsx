"use client";

import { Button, CartButton } from "glowyx-ui";
import { useState } from "react";

export default function CartButtonBasic() {
  const [count, setCount] = useState(2);
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <header className="flex items-center justify-between rounded-lg border border-border px-4 py-2">
        <span className="font-semibold">Paper and Ink</span>
        <CartButton count={count} render={<a href="#cart" />} />
      </header>
      <Button variant="outline" className="self-center" onClick={() => setCount(count + 1)}>
        Add a notebook
      </Button>
    </div>
  );
}
