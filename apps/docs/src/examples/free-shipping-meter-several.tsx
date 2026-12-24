"use client";

import { FreeShippingMeter, Slider, SliderLabel, SliderValue } from "glowyx-ui";
import { CoffeeIcon } from "lucide-react";
import { useState } from "react";

const goals = [
  { at: 40, label: "free delivery" },
  { at: 75, label: "a free sample", icon: <CoffeeIcon /> },
  { at: 100, label: "10% off" },
];

export default function FreeShippingMeterSeveral() {
  const [cart, setCart] = useState(52);
  return (
    <div className="flex w-full max-w-md flex-col gap-8">
      <FreeShippingMeter variant="steps" value={cart} goals={goals} currency="EUR" locale="en-IE" />
      <Slider
        value={cart}
        onValueChange={setCart}
        max={120}
        locale="en-IE"
        format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      >
        <SliderLabel>In the cart</SliderLabel>
        <SliderValue />
      </Slider>
    </div>
  );
}
