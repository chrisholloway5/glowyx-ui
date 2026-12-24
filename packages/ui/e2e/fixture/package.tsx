// The page package.spec.ts opens: an app's own markup, with class names that styles.css uses too,
// beside our components and inside a Card.
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Aurora,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  GradientText,
  Input,
  Skeleton,
  Spinner,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

/** The app's own part of the page. With a prefix, its class names are ones nobody else can have. */
function Host({ prefix = "", id }: { prefix?: string; id: string }) {
  const own = (names: string) =>
    names
      .split(" ")
      .map((name) => prefix + name)
      .join(" ");
  return (
    <section data-testid={id} style={{ position: "relative" }}>
      <nav className={own("hidden md:flex")}>
        <a href="#pricing">Pricing</a>
      </nav>
      <button type="button" className={own("md:hidden")}>
        Open the menu
      </button>
      <div className={own("container")}>
        <div className={own("table")}>One</div>
        <table className={own("table")}>
          <tbody>
            <tr>
              <td className={own("p-4 text-sm")}>Two</td>
            </tr>
          </tbody>
        </table>
        <div className={own("flex")}>
          <span className={own("sr-only")}>Three</span>
          <span className={own("rounded-lg p-4 lg:p-8")}>Four</span>
        </div>
        <div className={own("block filter transition shadow")}>Five</div>
        <div className={own("absolute left-1/2 -translate-x-1/2")}>Six</div>
      </div>
    </section>
  );
}

function App() {
  return (
    <>
      <Host id="host" />
      <Host id="host-renamed" prefix="app-" />
      <Card>
        <CardHeader>
          <CardTitle>Plan</CardTitle>
        </CardHeader>
        <CardContent>
          <Host id="card-host" />
          <Host id="card-host-renamed" prefix="app-" />
        </CardContent>
      </Card>
      <div data-testid="parts">
        <Button variant="outline">Save</Button>
        <Input aria-label="Name" />
        <Alert>
          <AlertTitle>Payment received</AlertTitle>
          <AlertDescription>We emailed you a receipt.</AlertDescription>
        </Alert>
        <Spinner />
        <Skeleton style={{ height: 16 }} />
      </div>
      <section
        data-testid="lit"
        style={{ position: "relative", isolation: "isolate", width: 300, height: 120 }}
      >
        <Aurora data-testid="aurora" />
        {/* biome-ignore lint/a11y/useHeadingContent: GradientText's children fill it */}
        <GradientText data-testid="gradient" render={<h2 />}>
          Ship it
        </GradientText>
      </section>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
