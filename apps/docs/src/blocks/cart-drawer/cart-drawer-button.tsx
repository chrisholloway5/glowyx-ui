"use client";

import { CartButton, type CartItem, InlineMessage, useSteadyPending } from "glowyx-ui";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { labels as ourLabels, whole as ourWhole } from "./cart-drawer-data";
import type { CartDrawerPanel, CartDrawerPanelProps } from "./cart-drawer-panel";

/** Pieces, not lines. What is weighed counts as one. */
const piecesIn = (items: readonly CartItem[]) =>
  items
    .filter(({ unavailable }) => !unavailable)
    .reduce((sum, { quantity, unit }) => sum + (unit === undefined ? quantity : 1), 0);

/**
 * The button with the number, and the drawer that it opens. Set it into the header of your pages. Most pages
 * are left without a look into the cart, so the drawer is fetched only when somebody is about to open it.
 */
export function CartDrawerButton(props: CartDrawerPanelProps) {
  const { cart, open, onOpenChange, whole = ourWhole } = props;
  const labels = { ...ourLabels, ...props.labels };
  const [Panel, setPanel] = useState<typeof CartDrawerPanel | null>(null);
  const [isReady, setReady] = useState(false);
  const [isLost, setLost] = useState(false);
  const isSlow = useSteadyPending(open && !Panel);

  const fetched = useRef<Promise<typeof import("./cart-drawer-panel")>>(undefined);
  const fetchPanel = useCallback(() => {
    if (!fetched.current) {
      fetched.current = import("./cart-drawer-panel");
      // Without a network, say. Whoever opens it is told, and the next time it is fetched anew.
      fetched.current.catch(() => {
        fetched.current = undefined;
      });
    }
    return fetched.current;
  }, []);

  const close = useRef(onOpenChange);
  useEffect(() => {
    close.current = onOpenChange;
  });
  useEffect(() => {
    if (!open || Panel) return;
    let isGone = false;
    fetchPanel().then(
      (loaded) => {
        if (isGone) return;
        setLost(false);
        // It is there closed for a moment, so that it slides in the first time as well.
        flushSync(() => setPanel(() => loaded.CartDrawerPanel));
        setReady(true);
      },
      () => {
        if (isGone) return;
        setLost(true);
        close.current(false);
      },
    );
    return () => {
      isGone = true;
    };
  }, [open, Panel, fetchPanel]);

  return (
    <div className="flex min-w-0 flex-col items-end gap-1.5">
      <CartButton
        variant="outline"
        size="lg"
        count={cart.items ? piecesIn(cart.items) : undefined}
        busy={isSlow}
        aria-haspopup="dialog"
        aria-expanded={open && isReady}
        onPointerEnter={fetchPanel}
        onFocus={fetchPanel}
        onClick={(event) => {
          // Safari doesn't focus what is pressed, and the drawer gives the focus back to what had it.
          event.currentTarget.focus();
          onOpenChange(true);
        }}
        labels={labels.opener}
      />
      <InlineMessage tone="error" live="polite">
        {isLost && !open && (
          <>
            {labels.lost} {whole && <a href={whole.href}>{whole.label}</a>}
          </>
        )}
      </InlineMessage>
      {Panel && <Panel {...props} open={open && isReady} />}
    </div>
  );
}
