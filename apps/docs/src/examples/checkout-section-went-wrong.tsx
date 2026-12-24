"use client";

import {
  Checkout,
  CheckoutSection,
  CheckoutSectionContent,
  CheckoutSectionContinue,
  CheckoutSectionSummary,
  CheckoutSectionTitle,
  ChoiceCardTitle,
  InlineMessage,
  RadioCard,
  RadioGroup,
} from "glowyx-ui";
import { useState } from "react";

const addresses = ["4 Mill Lane, Cork", "Parcel station 112, Cork"];
const ways = ["Tomorrow before noon", "By Friday"];

export default function CheckoutSectionWentWrong() {
  const [address, setAddress] = useState("Parcel station 112, Cork");
  const [way, setWay] = useState("Tomorrow before noon");
  // Nobody can bring a parcel to a station before noon.
  const isWrong = address.startsWith("Parcel") && way === "Tomorrow before noon";
  return (
    <Checkout
      className="w-full max-w-lg"
      defaultValue="payment"
      defaultCompleted={["address", "way"]}
    >
      <CheckoutSection value="address">
        <CheckoutSectionTitle>Address</CheckoutSectionTitle>
        <CheckoutSectionSummary>{address}</CheckoutSectionSummary>
        <CheckoutSectionContent>
          <RadioGroup aria-label="Address" value={address} onValueChange={setAddress}>
            {addresses.map((each) => (
              <RadioCard key={each} value={each}>
                <ChoiceCardTitle>{each}</ChoiceCardTitle>
              </RadioCard>
            ))}
          </RadioGroup>
          <CheckoutSectionContinue />
        </CheckoutSectionContent>
      </CheckoutSection>
      <CheckoutSection value="way" status={isWrong ? "error" : undefined}>
        <CheckoutSectionTitle>Delivery</CheckoutSectionTitle>
        <CheckoutSectionSummary>
          {way}
          {isWrong && (
            <InlineMessage tone="error" className="mt-1">
              Not possible at a parcel station. Choose another day.
            </InlineMessage>
          )}
        </CheckoutSectionSummary>
        <CheckoutSectionContent>
          <RadioGroup aria-label="Delivery" value={way} onValueChange={setWay}>
            {ways.map((each) => (
              <RadioCard key={each} value={each}>
                <ChoiceCardTitle>{each}</ChoiceCardTitle>
              </RadioCard>
            ))}
          </RadioGroup>
          <CheckoutSectionContinue onContinue={() => !isWrong} />
        </CheckoutSectionContent>
      </CheckoutSection>
      <CheckoutSection value="payment">
        <CheckoutSectionTitle>Payment</CheckoutSectionTitle>
        <CheckoutSectionSummary>Invoice</CheckoutSectionSummary>
        <CheckoutSectionContent>
          <p className="text-muted-foreground text-sm">You get an invoice with the parcel.</p>
          <CheckoutSectionContinue disabled={isWrong}>Place the order</CheckoutSectionContinue>
        </CheckoutSectionContent>
      </CheckoutSection>
    </Checkout>
  );
}
