import { SwipeAction, SwipeActions, SwipeActionsGroup, type SwipeActionsProps } from "glowyx-ui";
import { useState } from "react";

const names = ["Ana", "Ben", "Chloé", "Dev", "Eva", "Finn", "Gita", "Hugo", "Ines", "Jon"];

/** What has been done, where the test can read it. */
function say(what: string) {
  const { dataset } = document.documentElement;
  dataset.done = `${dataset.done ?? ""}${what};`;
}

/** Rows of a mailbox. Each opens its mail when it is pressed. */
function Rows(props: Partial<SwipeActionsProps>) {
  const [mail, setMail] = useState(names);
  const take = (name: string) => setMail((mail) => mail.filter((one) => one !== name));
  return (
    <SwipeActionsGroup>
      <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
        {mail.map((name) => (
          <SwipeActions
            key={name}
            render={<li />}
            label={name}
            style={{ borderBottom: "1px solid #ccc" }}
            start={<SwipeAction full label="Read" onAction={() => say(`read ${name}`)} />}
            end={
              <>
                <SwipeAction label="Flag" onAction={() => say(`flag ${name}`)} />
                <SwipeAction
                  full
                  removes
                  tone="error"
                  label="Delete"
                  onAction={() => {
                    say(`delete ${name}`);
                    take(name);
                  }}
                />
              </>
            }
            {...props}
          >
            <button
              type="button"
              onClick={() => say(`open ${name}`)}
              style={{ width: "100%", height: 80, border: 0, background: "#eee", color: "#111" }}
            >
              Letter from {name}
            </button>
          </SwipeActions>
        ))}
      </ul>
    </SwipeActionsGroup>
  );
}

export const Mail = () => <Rows />;

/** No row can be swept all the way. */
export const Without = () => <Rows fullSwipe={false} />;

/** The actions have to show nearly whole, or the row is thrown. */
export const Stiff = () => <Rows threshold={0.9} />;

/** Asked to delete it, the app keeps it. */
export function Refused() {
  return (
    <SwipeActions
      label="Ana"
      end={<SwipeAction full removes label="Delete" onAction={() => say("asked")} />}
    >
      <p style={{ margin: 0, height: 80 }}>Letter from Ana</p>
    </SwipeActions>
  );
}
