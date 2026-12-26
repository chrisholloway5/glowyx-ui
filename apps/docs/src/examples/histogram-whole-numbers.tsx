import { Histogram } from "glowyx-ui";

/** Invented parties: how many times each size was booked. */
const sizes = [4, 38, 21, 34, 9, 12, 3, 5];
const bookings = sizes.flatMap((times, i) =>
  Array.from({ length: times }, () => ({ guests: i + 1 })),
);

export default function HistogramWholeNumbers() {
  return (
    <Histogram
      data={bookings}
      valueKey="guests"
      markers={["median", "mean"]}
      valueLabel="Guests at a table"
      countLabel="Bookings"
      label="Size of the parties"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
