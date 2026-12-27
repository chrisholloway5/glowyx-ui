// Dashboards as the templates put them together. dashboard-parts.spec.ts uses each like a person.
import {
  BarChart,
  Button,
  LineChart,
  Stat,
  StatChange,
  StatLabel,
  StatValue,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import { useState } from "react";
import {
  Dashboard,
  DashboardActions,
  DashboardCard,
  DashboardDescription,
  DashboardFreshness,
  DashboardGrid,
  DashboardHeader,
  type DashboardProps,
  type DashboardStatus,
  DashboardTitle,
  useDashboard,
} from "../../src/components/ui/dashboard-parts.js";
import { sampleNow } from "../../src/lib/sample-series.js";

const before = (minutes: number) => Date.parse(sampleNow) - minutes * 60_000;

const income = [820, 940, 0, 1120, 1380, 760, 890, 1010, 610, 0, 930, 1490, 1260, 700].map(
  (amount, i) => ({ day: `${i + 5} June`, amount, before: Math.round(amount * 0.86) }),
);
const jobs = [
  { kind: "Brakes", jobs: 34 },
  { kind: "Gears", jobs: 27 },
  { kind: "Tyres", jobs: 22 },
  { kind: "Lights", jobs: 9 },
];
const figures = [
  { label: "Jobs finished", value: 92, change: 0.08 },
  { label: "Income", value: 11910, change: 0.142, money: true },
  { label: "Days to finish", value: 2.4, change: -0.12, good: "down" },
  { label: "Jobs reopened", value: 3, change: 0.5, good: "down" },
] as const;

function Figures() {
  const { locale, currency = "EUR", status } = useDashboard();
  return figures.map(({ label, value, change, ...rest }) => (
    <DashboardCard key={label} bare span={3} narrowSpan={3}>
      <Stat surface="card" loading={status === "loading"}>
        <StatLabel>{label}</StatLabel>
        <StatValue
          value={status === "error" ? null : value}
          locale={locale}
          format={
            "money" in rest ? { style: "currency", currency, maximumFractionDigits: 0 } : undefined
          }
        />
        <StatChange
          value={status === "error" ? null : change}
          good={"good" in rest ? rest.good : "up"}
          locale={locale}
          from="from May"
        />
      </Stat>
    </DashboardCard>
  ));
}

function IncomeChart() {
  const { locale, currency = "EUR" } = useDashboard();
  return (
    <LineChart
      className="grow"
      style={{ minHeight: "14rem" }}
      label="Income by day"
      data={income}
      index="day"
      series={[
        { key: "amount", label: "June", area: true },
        { key: "before", label: "May", color: "var(--muted-foreground)" },
      ]}
      format={{ style: "currency", currency, maximumFractionDigits: 0 }}
      locale={locale}
    />
  );
}

function JobsChart() {
  const { locale } = useDashboard();
  return (
    <BarChart
      className="grow"
      orientation="horizontal"
      label="Jobs by kind"
      data={jobs}
      index="kind"
      series={[{ key: "jobs", label: "Jobs" }]}
      locale={locale}
    />
  );
}

const settings = { locale: "en-GB", currency: "EUR", timeZone: "Europe/Berlin", now: sampleNow };

function Workshop({
  updatedAt = before(2),
  stale = 30 * 60_000,
  onRefresh = () => {},
  ...props
}: DashboardProps & { updatedAt?: number | null; stale?: number; onRefresh?: () => unknown }) {
  return (
    <Dashboard {...settings} {...props}>
      <DashboardHeader>
        <DashboardTitle>Workshop</DashboardTitle>
        <DashboardDescription>1 to 18 June, against the same days in May</DashboardDescription>
        <DashboardFreshness updatedAt={updatedAt} stale={stale} onRefresh={onRefresh} />
        <DashboardActions>
          <Button variant="outline">Export</Button>
          <Button>New job</Button>
        </DashboardActions>
      </DashboardHeader>
      <DashboardGrid>
        <Figures />
        <DashboardCard
          span={8}
          title="Income"
          description="The best day was Tuesday, 16 June"
          action={
            <ToggleGroup aria-label="Step" variant="outline" size="sm" defaultValue={["day"]}>
              <Toggle value="day">Day</Toggle>
              <Toggle value="week">Week</Toggle>
            </ToggleGroup>
          }
        >
          <IncomeChart />
        </DashboardCard>
        <DashboardCard
          title="Jobs by kind"
          footer={
            <a href="#jobs" className="glowyx font-medium text-primary text-sm hover:underline">
              See all jobs
            </a>
          }
        >
          <JobsChart />
        </DashboardCard>
      </DashboardGrid>
    </Dashboard>
  );
}

export function Basic() {
  return <Workshop />;
}

/**
 * Beside a sidebar that opens and closes: the window stays, and the room changes. In styles of its own,
 * since the spec's page has the classes of the package only.
 */
export function InsideAShell() {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", width: "100%" }}>
      {open && (
        <nav aria-label="Pages" style={{ flex: "0 1 16rem", background: "var(--muted)" }}>
          Workshop
        </nav>
      )}
      <main style={{ flex: "1 1 16rem", minWidth: 0 }}>
        <Button variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
          Sidebar
        </Button>
        <Workshop headingLevel={2} />
      </main>
    </div>
  );
}

export function Stale() {
  return <Workshop updatedAt={before(125)} />;
}

export function Compact() {
  return <Workshop density="compact" />;
}

/** One card failed, one is empty, one loads, and the words are long. */
export function OwnStates() {
  const [status, setStatus] = useState<DashboardStatus>("error");
  return (
    <Dashboard {...settings}>
      <DashboardHeader>
        <DashboardTitle>Instandhaltungsarbeiten in Gleisanschlussstellenbezirken</DashboardTitle>
      </DashboardHeader>
      <DashboardGrid>
        <DashboardCard
          title="Orders"
          status={status}
          error="The till is offline."
          onRetry={() => {
            setStatus("loading");
            setTimeout(() => setStatus("ready"), 300);
          }}
        >
          <p>23 orders to pack</p>
        </DashboardCard>
        <DashboardCard title="Returns" isEmpty />
        <DashboardCard title="Payouts" status="loading" />
        <DashboardCard
          title="Betriebskostenabrechnungszeitraum of the last quarter"
          description="What the landlord sent, and what is still open"
          action={<Button size="sm">Open the statement</Button>}
        >
          <p>Nothing is open.</p>
        </DashboardCard>
      </DashboardGrid>
    </Dashboard>
  );
}

export function AllFailed() {
  const [status, setStatus] = useState<DashboardStatus>("error");
  return (
    <Workshop
      status={status}
      updatedAt={null}
      error="The server didn't answer."
      onRetry={() => {
        setStatus("loading");
        setTimeout(() => setStatus("ready"), 300);
      }}
    />
  );
}

/** A refresh that fails, and one that works. */
export function Refreshing() {
  const [status, setStatus] = useState<DashboardStatus>("ready");
  const load = (next: DashboardStatus) => {
    setStatus("refreshing");
    setTimeout(() => setStatus(next), 300);
  };
  return (
    <div className="glowyx w-full">
      <Button variant="outline" onClick={() => load("error")}>
        Lose the connection
      </Button>
      <Workshop status={status} updatedAt={before(14)} onRefresh={() => load("ready")} />
    </div>
  );
}

/** Rows that aren't full, and cards that can be taken out. */
export function Holes() {
  const [all, setAll] = useState(true);
  return (
    <Dashboard {...settings}>
      <Button variant="outline" onClick={() => setAll(!all)}>
        Take one out
      </Button>
      <DashboardGrid>
        <DashboardCard title="One">1</DashboardCard>
        <DashboardCard title="Two">
          <p>A longer text, so that this card is higher than those beside it. </p>
          <p>And one line more.</p>
        </DashboardCard>
        <DashboardCard title="Three">3</DashboardCard>
        <DashboardCard title="Four" span={8}>
          4
        </DashboardCard>
        {all && <DashboardCard title="Five">5</DashboardCard>}
        <DashboardCard title="Six" span={3}>
          6
        </DashboardCard>
      </DashboardGrid>
    </Dashboard>
  );
}
