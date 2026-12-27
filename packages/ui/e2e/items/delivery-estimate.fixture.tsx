import {
  Button,
  DeliveryEstimate,
  DeliveryEstimateForm,
  type DeliveryWay,
  MoneyProvider,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

/** Stands in the form of a product, which it must not send. */
function Product() {
  const [answer, setAnswer] = useState({ place: "1010 Vienna", arrives: "2027-01-07" });
  const [sent, setSent] = useState(0);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSent((times) => times + 1);
      }}
    >
      <DeliveryEstimate
        {...answer}
        now="2027-01-04T09:47:30Z"
        onPlaceChange={async (postcode) => {
          await new Promise((done) => setTimeout(done, 100));
          if (postcode === "9999") return { error: "We don't know this postcode." };
          setAnswer({ place: postcode, arrives: "2027-01-11" });
        }}
        form={<DeliveryEstimateForm pattern="\d{4}" patternHint="Four digits, please." />}
      />
      <Button type="submit">Add to the cart</Button>
      <output>Sent {sent}</output>
    </form>
  );
}

/** Counts on the visitor's own clock, and gets the next day when the time is over. */
function Counting() {
  const [dates, setDates] = useState({
    arrives: "2027-01-05",
    orderBy: "2027-01-04T10:00:00Z",
  });
  const [asked, setAsked] = useState(0);
  return (
    <div>
      <DeliveryEstimate
        {...dates}
        onExpire={() => {
          setAsked((times) => times + 1);
          setTimeout(
            () => setDates({ arrives: "2027-01-07", orderBy: "2027-01-06T10:00:00Z" }),
            1000,
          );
        }}
      />
      <output>Asked {asked}</output>
    </div>
  );
}

const long = "Lieferverzögerungsbenachrichtigungsdienst";
const ways: DeliveryWay[] = [
  { title: long, arrives: ["2026-12-30", "2027-01-08"], price: "1234567.89", freeFrom: "9999999" },
  { title: "شحن سريع", arrives: "2027-01-05", orderBy: "2027-01-04T13:00:00Z", price: 0 },
];

createRoot(document.getElementById("root") as HTMLElement).render(
  <MoneyProvider currency="EUR" locale="en-IE">
    <div style={{ display: "grid", gap: "2rem", justifyItems: "start" }}>
      <section id="product">
        <Product />
      </section>
      <section id="counting">
        <Counting />
      </section>
      <section id="narrow" style={{ width: 220, display: "grid", gap: "1rem" }}>
        <DeliveryEstimate
          variant="card"
          ways={ways}
          now="2027-01-04T09:47:30Z"
          place={`8010 ${long}`}
          onPlaceChange={() => {}}
        />
        <DeliveryEstimate {...ways[0]} now="2027-01-04T09:47:30Z" place={"W".repeat(40)} />
        <DeliveryEstimate status="error" onRetry={() => {}} labels={{ failed: long }} />
      </section>
    </div>
  </MoneyProvider>,
);
