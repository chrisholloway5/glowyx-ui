import {
  Form,
  Input,
  RadioGroup,
  RadioGroupItem,
  ShippingOption,
  type ShippingOptionOwnProps,
  ShippingOptions,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const settings = { currency: "EUR", locale: "en-IE", timeZone: "Europe/Vienna" } as const;

const express: ShippingOptionOwnProps = {
  value: "express",
  title: "Express",
  arrives: "2027-01-05",
  price: "9.90",
};
const standard: ShippingOptionOwnProps = {
  value: "standard",
  title: "Standard",
  arrives: ["2027-01-06", "2027-01-08"],
  price: "4.90",
};

/** A form in which one way asks for more. */
function Delivery() {
  const [sent, setSent] = useState("");
  return (
    <Form
      id="delivery"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(new URLSearchParams([...new FormData(event.currentTarget)] as never).toString());
      }}
    >
      <ShippingOptions name="way" variant="rows" aria-label="Way" {...settings}>
        <ShippingOption {...express} />
        <ShippingOption {...standard} />
        <ShippingOption
          value="collect"
          title="From one of our shops"
          arrivesText="Ready in two hours"
          price={0}
        >
          <p>Bring your order number.</p>
          <Input aria-label="Who collects it" defaultValue="Ana Reyes" />
          <RadioGroup aria-label="Shop" defaultValue="mill-lane">
            <RadioGroupItem value="mill-lane" aria-label="Mill Lane" />
            <RadioGroupItem value="harbour" aria-label="Harbour" />
          </RadioGroup>
        </ShippingOption>
      </ShippingOptions>
      <button type="submit">Send</button>
      <output>{sent}</output>
    </Form>
  );
}

/** The options of one address after another. */
function Address() {
  const [status, setStatus] = useState<"ready" | "loading" | "error">("error");
  const [options, setOptions] = useState([express, standard]);
  return (
    <section id="address">
      <ShippingOptions
        aria-label="Address"
        {...settings}
        status={status}
        options={options}
        onRetry={() => {
          setStatus("loading");
          setTimeout(() => setStatus("ready"), 50);
        }}
      />
      <button type="button" onClick={() => setOptions([{ ...standard, price: "12.90" }, freight])}>
        Move
      </button>
    </section>
  );
}

const freight: ShippingOptionOwnProps = {
  value: "freight",
  title: "Freight",
  arrives: ["2027-01-13", "2027-02-02"],
  price: "8.90",
};

/** Long words and large numbers, in a column of 220 pixels. */
function Narrow() {
  return (
    <section id="narrow" style={{ width: 220 }}>
      <ShippingOptions
        aria-label="Narrow"
        {...settings}
        options={[
          {
            value: "long",
            title: "WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW",
            arrives: ["2027-12-30", "2028-01-14"],
            price: "1234567.89",
            was: "2345678.90",
            icon: <svg aria-hidden="true" />,
            disabled: true,
            reason: "https://example.com/what-a-lorry-takes-and-what-it-does-not",
          },
          {
            value: "arabic",
            title: "التوصيل السريع إلى باب المنزل",
            arrives: "2027-01-05",
            price: 0,
          },
          { value: "bare", title: "Later" },
        ]}
      />
    </section>
  );
}

function App() {
  return (
    <main style={{ display: "grid", gap: 40, padding: 16, maxWidth: 480 }}>
      <Delivery />
      <Address />
      <Narrow />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
