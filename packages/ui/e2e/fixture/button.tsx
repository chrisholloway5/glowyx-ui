// The Buttons that button.spec.ts looks at, found by their test ids.
import { Button, buttonVariants } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const variants = ["default", "secondary", "outline", "ghost", "destructive", "link"] as const;
const iconSizes = ["icon-xs", "icon-sm", "icon", "icon-lg"] as const;

function Trash({ label }: { label?: string }) {
  return (
    <svg role="img" aria-hidden={!label} aria-label={label} viewBox="0 0 24 24">
      <path d="M5 7h14l-1 13H6z" />
    </svg>
  );
}

function App() {
  return (
    <main style={{ display: "grid", gap: 16, justifyItems: "start" }}>
      {variants.map((variant) => (
        <Button key={variant} data-testid={variant} variant={variant}>
          Save
        </Button>
      ))}
      <a data-testid="filled-link" href="#save" className={buttonVariants()}>
        Save
      </a>
      <Button data-testid="own-colours" className="own-colours">
        Save
      </Button>
      <Button data-testid="icon-link" variant="link" size="icon" aria-label="Remove row">
        <Trash />
      </Button>
      <fieldset disabled>
        {variants.map((variant) => (
          <Button key={variant} data-testid={`fieldset-${variant}`} variant={variant}>
            Save
          </Button>
        ))}
        <Button data-testid="fieldset-loading" loading>
          Save
        </Button>
      </fieldset>
      {/* What a link out of use carries, as Pagination's do. */}
      <span
        data-testid="disabled-link"
        data-disabled=""
        className={buttonVariants({ variant: "ghost" })}
      >
        Next
      </span>
      <Button data-testid="with-icon">
        Sign in with <Trash label="GitHub" />
      </Button>
      <Button data-testid="with-icon-loading" loading>
        Sign in with <Trash label="GitHub" />
      </Button>
      <Button data-testid="icon-filled" size="icon" aria-label="Remove row">
        <Trash />
      </Button>
      <Button data-testid="disabled-outline" variant="outline" disabled>
        Save
      </Button>
      <Button data-testid="disabled" disabled>
        Save
      </Button>
      <Button data-testid="disabled-focusable" disabled focusableWhenDisabled>
        Save
      </Button>
      <Button data-testid="loading" loading>
        <span>Save</span>
      </Button>
      <Button data-testid="loading-gap" loading style={{ gap: 24 }}>
        <span>Save</span>
      </Button>
      <Button data-testid="loading-reversed" loading style={{ flexDirection: "row-reverse" }}>
        <span>Save</span>
      </Button>
      {iconSizes.map((size) => (
        <div key={size}>
          <Button data-testid={size} size={size} variant="outline">
            <Trash />
            <span className="sr-only">Remove row</span>
          </Button>
          <Button data-testid={`${size}-loading`} size={size} variant="outline" loading>
            <Trash />
            <span className="sr-only">Remove row</span>
          </Button>
        </div>
      ))}
      <div data-testid="scroller" style={{ height: 40, overflow: "auto" }}>
        <div style={{ height: 3000 }} />
        <Button size="icon">
          <Trash />
          <span className="sr-only">Remove row</span>
        </Button>
        <a href="#remove" className={buttonVariants({ size: "icon" })}>
          <Trash />
          <span className="sr-only">Remove row</span>
        </a>
      </div>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
