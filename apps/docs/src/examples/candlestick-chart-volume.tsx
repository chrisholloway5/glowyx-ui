import { CandlestickChart } from "glowyx-ui";

/** Invented prices: a slow wave, a faster one, and some noise. Weekdays only, as a market has them. */
function pricesOf(days: number) {
  const rows: {
    day: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
  }[] = [];
  let close = 60;
  for (let i = 0; rows.length < days; i++) {
    const date = new Date(Date.UTC(2025, 8, 1 + i));
    if (date.getUTCDay() % 6 === 0) continue;
    const noise = (step: number) => ((i * i * step) % 97) / 97 - 0.5;
    const open = close + noise(7) * 0.6;
    close = open + Math.sin(i / 23) * 0.32 + noise(13) * 2.1;
    rows.push({
      day: date.toISOString().slice(0, 10),
      open: Number(open.toFixed(2)),
      high: Number((Math.max(open, close) + Math.abs(noise(29)) * 1.4).toFixed(2)),
      low: Number((Math.min(open, close) - Math.abs(noise(31)) * 1.4).toFixed(2)),
      close: Number(close.toFixed(2)),
      volume: Math.round(90_000 + Math.abs(close - open) * 60_000 + Math.abs(noise(5)) * 80_000),
    });
  }
  return rows;
}

const prices = pricesOf(60);

export default function CandlestickChartVolume() {
  return (
    <CandlestickChart
      data={prices}
      index="day"
      volumeKey="volume"
      averages={[
        { size: 10, label: "10-day average" },
        { size: 30, label: "30-day average" },
      ]}
      legend="toggle"
      size="lg"
      label="Price of a tonne of copper scrap, with what was traded"
      format={{ style: "currency", currency: "EUR" }}
      locale="en-US"
      className="w-full max-w-2xl"
    />
  );
}
