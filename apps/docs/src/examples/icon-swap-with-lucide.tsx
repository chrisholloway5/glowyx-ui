"use client";

import { Button, IconSwap } from "glowyx-ui";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import { useState } from "react";

const next = { none: "ascending", ascending: "descending", descending: "none" } as const;
const words = { none: "not sorted", ascending: "lowest first", descending: "highest first" };

export default function IconSwapWithLucide() {
  const [order, setOrder] = useState<keyof typeof next>("none");
  return (
    <div className="relative">
      <Button variant="ghost" onClick={() => setOrder(next[order])}>
        Price
        <IconSwap
          icons={{
            none: <ArrowUpDownIcon className="text-muted-foreground" />,
            ascending: <ArrowUpIcon />,
            descending: <ArrowDownIcon />,
          }}
          value={order}
        />
      </Button>
      <span role="status" className="sr-only">
        {`Price, ${words[order]}`}
      </span>
    </div>
  );
}
