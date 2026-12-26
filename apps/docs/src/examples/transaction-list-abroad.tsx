import { TransactionList } from "glowyx-ui";
import { BedDoubleIcon, CoffeeIcon, TrainFrontIcon, TramFrontIcon } from "lucide-react";

export default function TransactionListAbroad() {
  return (
    <TransactionList
      label="Payments of a journey"
      variant="card"
      showTime
      currency="EUR"
      locale="en-IE"
      // The days and hours of the place where they were made.
      timeZone="Asia/Tokyo"
      className="max-w-xl"
      items={[
        {
          id: "coffee",
          at: "2026-10-14T00:20:00Z",
          amount: "-3.41",
          original: { amount: 550, currency: "JPY" },
          name: "Coffee stand at the station",
          icon: <CoffeeIcon />,
        },
        {
          id: "tram",
          at: "2026-10-13T23:48:00Z",
          amount: "-1.43",
          original: { amount: 230, currency: "JPY" },
          name: "City tram",
          icon: <TramFrontIcon />,
          status: "pending",
        },
        {
          id: "inn",
          at: "2026-10-13T06:10:00Z",
          amount: "-118.02",
          original: { amount: 19000, currency: "JPY" },
          name: "Inn by the river, two nights",
          icon: <BedDoubleIcon />,
        },
        {
          id: "train",
          at: "2026-10-13T01:32:00Z",
          amount: "-88.20",
          original: { amount: 14200, currency: "JPY" },
          name: "Railway tickets",
          icon: <TrainFrontIcon />,
        },
      ]}
    />
  );
}
