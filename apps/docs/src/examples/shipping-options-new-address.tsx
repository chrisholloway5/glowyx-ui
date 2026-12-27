"use client";

import {
  Field,
  FieldLabel,
  Link,
  NativeSelect,
  NativeSelectOption,
  type ShippingOptionOwnProps,
  ShippingOptions,
} from "glowyx-ui";
import { useState } from "react";

const express = { value: "express", title: "Express", arrives: "2027-01-05" };
const standard = { value: "standard", title: "Standard" };

// What your server would answer.
const ways: Record<string, ShippingOptionOwnProps[]> = {
  AT: [
    { ...express, price: "9.90" },
    { ...standard, arrives: ["2027-01-06", "2027-01-07"], price: "4.90" },
  ],
  CH: [
    { ...standard, arrives: ["2027-01-08", "2027-01-11"], price: "12.90" },
    { value: "freight", title: "Freight", arrives: ["2027-01-13", "2027-01-18"], price: "8.90" },
  ],
  IS: [],
};

export default function ShippingOptionsNewAddress() {
  const [country, setCountry] = useState("AT");
  const [options, setOptions] = useState(ways.AT);
  const [isLoading, setIsLoading] = useState(false);

  async function send(to: string) {
    setCountry(to);
    setIsLoading(true);
    await new Promise((done) => setTimeout(done, 900));
    setOptions(ways[to]);
    setIsLoading(false);
  }
  return (
    <div className="flex w-full max-w-md flex-col gap-5">
      <Field>
        <FieldLabel>Country</FieldLabel>
        <NativeSelect value={country} onValueChange={send}>
          <NativeSelectOption value="AT">Austria</NativeSelectOption>
          <NativeSelectOption value="CH">Switzerland</NativeSelectOption>
          <NativeSelectOption value="IS">Iceland</NativeSelectOption>
        </NativeSelect>
      </Field>
      <ShippingOptions
        currency="EUR"
        timeZone="Europe/Vienna"
        defaultValue="express"
        status={isLoading ? "loading" : "ready"}
        options={options}
        empty={<Link href="#shops">Find a shop that takes orders by phone</Link>}
      />
    </div>
  );
}
