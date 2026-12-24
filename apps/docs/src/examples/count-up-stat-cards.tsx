import { Card, CardDescription, CardHeader, CardTitle, CountUp } from "glowyx-ui";

export default function CountUpStatCards() {
  return (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-3">
      <Card>
        <CardHeader>
          <CardDescription>Revenue</CardDescription>
          <CardTitle className="text-2xl">
            <CountUp
              value={48250}
              format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
            />
          </CardTitle>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <CardDescription>Conversion</CardDescription>
          <CardTitle className="text-2xl">
            <CountUp value={0.384} format={{ style: "percent", maximumFractionDigits: 1 }} />
          </CardTitle>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <CardDescription>Visitors in Germany</CardDescription>
          <CardTitle className="text-2xl">
            <CountUp value={1240000} locale="de-DE" format={{ notation: "compact" }} />
          </CardTitle>
        </CardHeader>
      </Card>
    </div>
  );
}
