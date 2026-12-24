/**
 * The picture at the top of the README, and the one a link to the repository shows: the name, and a
 * few of the real components over an Aurora. `npm run media` takes it.
 */
import {
  Aurora,
  Button,
  Card,
  CardContent,
  Field,
  FieldLabel,
  Input,
  Label,
  Switch,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <main className="social">
      <div className="glow">
        <Aurora />
      </div>
      <div className="copy">
        <h1>
          Glowyx <span>UI</span>
        </h1>
        <p className="tagline">
          Accessible React components, charts and animated effects. Install the package or copy the
          source.
        </p>
        <p className="meta">Free and open source, MIT licensed</p>
      </div>
      <Card className="sample">
        <CardContent className="parts">
          <Field>
            <FieldLabel>Project name</FieldLabel>
            <Input defaultValue="my-app" />
          </Field>
          <Label>
            <Switch defaultChecked /> Reduced motion
          </Label>
          <div className="actions">
            <Button>Get started</Button>
            <Button variant="outline">Docs</Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
