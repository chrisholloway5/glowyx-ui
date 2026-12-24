import { LocalTime } from "glowyx-ui";

const offices = ["America/New_York", { timeZone: "Asia/Kolkata", label: "Pune" }, "Asia/Tokyo"];

export default function LocalTimeCities() {
  return (
    <section aria-labelledby="planning" className="w-full max-w-sm">
      <h3 id="planning" className="mb-1 font-medium">
        Planning of the spring release
      </h3>
      <LocalTime value="2027-01-12T21:00:00Z" zones={offices} zonesIn="list" />
    </section>
  );
}
