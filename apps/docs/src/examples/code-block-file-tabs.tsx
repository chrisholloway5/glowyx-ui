import { CodeBlock } from "glowyx-ui";

const files = [
  {
    title: "forecast.py",
    language: "python",
    code: `from statistics import mean

def forecast(readings: list[float], days: int = 3) -> float:
    """The mean of the last days."""
    if not readings:
        raise ValueError("No readings yet")
    return round(mean(readings[-days:]), 1)
`,
  },
  {
    title: "readings.sql",
    language: "sql",
    code: `SELECT day, temperature
FROM readings
WHERE station = 'harbour'
ORDER BY day;
`,
  },
  {
    title: "station.json",
    language: "json",
    code: `{
  "name": "harbour",
  "height": 4.5,
  "sensors": ["temperature", "wind"]
}
`,
  },
];

export default function CodeBlockFileTabs() {
  return <CodeBlock files={files} label="A forecast" lineNumbers className="w-full max-w-xl" />;
}
