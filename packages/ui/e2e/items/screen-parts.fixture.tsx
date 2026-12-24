// Work screens as the templates put them together. screen-parts.spec.ts uses each like a person.
import {
  Button,
  Field,
  FieldLabel,
  Input,
  PageHeaderAction,
  PageHeaderActions,
  SearchField,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useDraft,
} from "glowyx-ui";
import { SearchXIcon, TruckIcon } from "lucide-react";
import { type ComponentProps, useState } from "react";
import {
  DraftNotice,
  Screen,
  ScreenContent,
  ScreenEmpty,
  type ScreenFrameProps,
  ScreenHeader,
  type ScreenProps,
  ScreenSkeleton,
  type ScreenSkeletonProps,
  type ScreenStatus,
  ScreenToolbar,
  useScreen,
} from "../../src/components/ui/screen-parts.js";

/** As wide as its room. In a box that shrinks to its content a Screen, a container, would have no width. */
const Page = (props: ComponentProps<"main">) => (
  <main {...props} style={{ width: "100%", ...props.style }} />
);

const deliveries = [
  { id: "D-2041", to: "Rowing club, boathouse", day: "18 June", state: "On the road" },
  { id: "D-2040", to: "School kitchen, Mill Street", day: "18 June", state: "Loading" },
  { id: "D-2038", to: "Community radio, second floor", day: "17 June", state: "Delivered" },
  { id: "D-2035", to: "Printer's workshop", day: "16 June", state: "Delivered" },
];

type View = ScreenStatus | "empty" | "noMatches";

function Deliveries({
  view = "ready",
  onView,
  ...props
}: ScreenProps & Pick<ScreenFrameProps, "width"> & { view?: View; onView?: (view: View) => void }) {
  const isState = view !== "empty" && view !== "noMatches";
  return (
    <Screen
      status={isState ? view : "ready"}
      isEmpty={!isState}
      isFiltered={view === "noMatches"}
      error="The depot's server doesn't answer. Your changes are safe."
      onRetry={() => onView?.("ready")}
      locale="en-GB"
      {...props}
    >
      <ScreenHeader
        title="Deliveries"
        description="What is on its way today, and what has arrived."
      >
        <PageHeaderActions>
          <PageHeaderAction>Export</PageHeaderAction>
          <PageHeaderAction main>New delivery</PageHeaderAction>
        </PageHeaderActions>
      </ScreenHeader>
      <ScreenToolbar aria-label="Find deliveries">
        <SearchField aria-label="Search deliveries" className="w-64" />
        <Button variant="outline">On the road</Button>
        <Button variant="outline">This week</Button>
      </ScreenToolbar>
      <ScreenContent
        label="Deliveries"
        skeleton={<ScreenSkeleton rows={4} />}
        empty={
          <ScreenEmpty
            icon={<TruckIcon />}
            title="No deliveries yet"
            description="Plan the first one, and the driver sees it at once."
          >
            <Button>Plan a delivery</Button>
          </ScreenEmpty>
        }
        noMatches={
          <ScreenEmpty
            icon={<SearchXIcon />}
            title="No delivery matches"
            description="You are looking for “harbour”, on the road, this week."
          >
            <Button variant="outline" onClick={() => onView?.("ready")}>
              Clear the filters
            </Button>
          </ScreenEmpty>
        }
      >
        <Table surface="card" aria-label="Deliveries">
          <TableHeader>
            <TableRow>
              <TableHead>Number</TableHead>
              <TableHead>To</TableHead>
              <TableHead>Day</TableHead>
              <TableHead>State</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {deliveries.map(({ id, to, day, state }) => (
              <TableRow key={id}>
                <TableCell>{id}</TableCell>
                <TableCell>{to}</TableCell>
                <TableCell>{day}</TableCell>
                <TableCell>{state}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ScreenContent>
    </Screen>
  );
}

const views = ["ready", "loading", "refreshing", "error", "empty", "noMatches"] as const;

export function States() {
  const [view, setView] = useState<View>("ready");
  return (
    <Page>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: 16 }}>
        {views.map((name) => (
          <Button key={name} size="sm" variant="secondary" onClick={() => setView(name)}>
            {name}
          </Button>
        ))}
      </div>
      <Deliveries view={view} onView={setView} />
    </Page>
  );
}

export const Ready = () => <Deliveries />;
export const Empty = () => <Deliveries view="empty" />;
export const NoMatches = () => <Deliveries view="noMatches" />;
export const Failed = () => <Deliveries view="error" />;

function Facts() {
  const { contentLevel } = useScreen();
  const Heading = `h${contentLevel}` as "h3";
  return <Heading>Stops of route 4</Heading>;
}

/** A screen as a section of a page that has a heading of its own. */
export function Nested() {
  return (
    <Page style={{ padding: 16 }}>
      <h1>Depot</h1>
      <Screen
        headingLevel={2}
        width="reading"
        style={{ "--glowyx-screen-padding": "1rem 0" } as object}
      >
        <ScreenHeader title="Routes" description="Who drives where." />
        <ScreenContent label="Routes">
          <Facts />
        </ScreenContent>
      </Screen>
    </Page>
  );
}

const shapes: NonNullable<ScreenSkeletonProps["shape"]>[] = [
  "table",
  "cards",
  "form",
  "detail",
  "board",
  "calendar",
];
export function Skeletons() {
  return (
    <Page>
      {shapes.map((shape) => (
        <Screen key={shape} headingLevel={2}>
          <ScreenHeader title={shape} />
          <ScreenSkeleton shape={shape} />
        </Screen>
      ))}
    </Page>
  );
}

const blank = { name: "", street: "", town: "" };

export function Draft() {
  const [values, setValues] = useState(blank);
  const draft = useDraft({ key: "screen-parts-customer", values, wait: 50 });
  return (
    <Page>
      <Screen width="reading" locale="en-GB">
        <ScreenHeader title="New customer" />
        <form style={{ display: "grid", gap: 20 }}>
          <DraftNotice draft={draft} onContinue={setValues} />
          {(["name", "street", "town"] as const).map((name) => (
            <Field key={name}>
              <FieldLabel>{{ name: "Name", street: "Street", town: "Town" }[name]}</FieldLabel>
              <Input
                value={values[name]}
                onValueChange={(value) => setValues({ ...values, [name]: value })}
              />
            </Field>
          ))}
          <p>{draft.savedAt ? "Kept on this device" : "Not kept"}</p>
        </form>
      </Screen>
    </Page>
  );
}

/** The notice as it looks, without a store. */
export function DraftFound() {
  const found = { values: blank, savedAt: Date.parse("2026-06-17T14:32:00Z") };
  return (
    <Page>
      <Screen width="reading" locale="en-GB" timeZone="UTC">
        <ScreenHeader title="New customer" />
        <DraftNotice
          draft={{ found, restore: () => blank, discard: () => {} }}
          onContinue={() => {}}
        />
      </Screen>
    </Page>
  );
}
