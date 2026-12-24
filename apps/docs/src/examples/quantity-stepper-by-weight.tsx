"use client";

import { MoneyProvider, multiplyMoney, Price, PriceUnit, QuantityStepper } from "glowyx-ui";
import { useState } from "react";

const perKilogram = "5.80";

export default function QuantityStepperByWeight() {
  const [weight, setWeight] = useState(0.5);
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <div className="flex w-full max-w-sm flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col">
          <span className="font-medium text-sm">Vine tomatoes</span>
          <PriceUnit value={perKilogram} unit="kilogram" />
        </div>
        <QuantityStepper
          itemName="Vine tomatoes"
          unit="kilogram"
          locale="en-IE"
          step={0.25}
          max={5}
          value={weight}
          onValueChange={setWeight}
        />
        <span className="w-16 text-end">
          <Price value={multiplyMoney(perKilogram, weight, "EUR")} />
        </span>
      </div>
    </MoneyProvider>
  );
}
