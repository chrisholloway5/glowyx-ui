"use client";

import { DeliveryEstimate, DeliveryEstimateForm, type DeliveryWay, MoneyProvider } from "glowyx-ui";
import { useState } from "react";

interface Answer {
  place: string;
  ways: DeliveryWay[];
}

const standard = { title: "Standard", price: 0 };
const express = { title: "Express", price: "9.90" };

/** Stands in for your server. It knows two postcodes. */
const answers: Record<string, Answer> = {
  "1010": {
    place: "1010 Vienna",
    ways: [
      { ...standard, arrives: "2027-01-07" },
      { ...express, arrives: "2027-01-05", orderBy: "2027-01-04T14:00:00+01:00" },
    ],
  },
  "6900": { place: "6900 Bregenz", ways: [{ ...standard, arrives: "2027-01-11" }] },
};

export default function DeliveryEstimatePostcode() {
  const [answer, setAnswer] = useState(answers["1010"]);
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <DeliveryEstimate
        variant="card"
        locale="en-IE"
        className="w-full max-w-sm"
        place={answer?.place}
        ways={answer?.ways}
        now="2027-01-04T10:47:30+01:00"
        timeZone="Europe/Vienna"
        onPlaceChange={async (postcode) => {
          await new Promise((done) => setTimeout(done, 700));
          const found = answers[postcode];
          if (!found) return { error: "Try 1010 or 6900 here." };
          setAnswer(found);
        }}
        form={
          <DeliveryEstimateForm
            hint="Four digits, such as 1010"
            pattern="\d{4}"
            patternHint="A postcode in Austria has four digits."
          />
        }
      />
    </MoneyProvider>
  );
}
