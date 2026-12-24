"use client";

import {
  Button,
  CartButton,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  MoneyProvider,
  multiplyMoney,
  Price,
  QuantityStepper,
} from "glowyx-ui";
import { useState } from "react";

const price = "18.50";

export default function CartButtonOpensADrawer() {
  const [quantity, setQuantity] = useState(2);
  const total = multiplyMoney(price, quantity, "EUR");
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <Drawer>
        <DrawerTrigger
          render={<CartButton shape="label" variant="outline" count={quantity} total={total} />}
        />
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Your cart</DrawerTitle>
            <DrawerDescription>Delivery is worked out at the checkout.</DrawerDescription>
          </DrawerHeader>
          {quantity > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="font-medium text-sm">Dotted notebook, A5</span>
              <QuantityStepper
                size="sm"
                itemName="Dotted notebook"
                value={quantity}
                onValueChange={setQuantity}
                onRemove={() => setQuantity(0)}
              />
              <Price size="sm" value={total} />
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">Nothing in it yet.</p>
          )}
          <DrawerFooter>
            <Button disabled={quantity === 0} focusableWhenDisabled>
              Go to the checkout
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </MoneyProvider>
  );
}
