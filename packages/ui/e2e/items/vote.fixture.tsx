import { Vote, type VoteProps } from "glowyx-ui";

/** Each of these gets or loses a character with a vote. */
const sums = [9, 99, 999, 0, -9];
const props = { locale: "en-US" } as const;

export function Sums() {
  return (
    <main style={{ display: "flex", flexWrap: "wrap", gap: 12, padding: 12 }}>
      {sums.map((sum) =>
        (["stacked", "row"] as const).map((layout) => (
          <Vote
            key={`${sum} ${layout}`}
            {...props}
            label={`${sum} ${layout}`}
            down
            layout={layout}
            defaultCount={sum}
          />
        )),
      )}
      <Vote {...props} label="Only up" layout="row" size="lg" defaultCount={99} />
      <Vote {...props} label="Hidden" layout="row" hideCount="until-voted" defaultCount={128} />
    </main>
  );
}

export function Sizes() {
  return (
    <main style={{ display: "flex", flexWrap: "wrap", gap: 12, padding: 12 }}>
      {(["sm", "md", "lg"] as const).flatMap((size) =>
        (["stacked", "row"] as const).flatMap((layout) =>
          [false, true].flatMap((down) =>
            ([undefined, "always"] as const).map((hideCount) => {
              const own: Partial<VoteProps> = { size, layout, down, hideCount };
              const label = JSON.stringify(own);
              return <Vote key={label} {...props} {...own} label={label} defaultCount={7} />;
            }),
          ),
        ),
      )}
    </main>
  );
}

/** Beside a long text, in a row and in a column that would stretch it. */
export function Stretched() {
  return (
    <main style={{ width: 280 }}>
      <div data-testid="row" style={{ display: "flex", gap: 12 }}>
        <Vote {...props} label="In a row" defaultCount={7} />
        <p style={{ height: 120, margin: 0 }}>A shared calendar</p>
      </div>
      <div data-testid="column" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <Vote {...props} label="In a column" down layout="row" defaultCount={7} />
        <Vote {...props} label="Seen only" readOnly layout="row" defaultValue={1} count={7} />
      </div>
    </main>
  );
}

export function Reason() {
  return (
    <main style={{ padding: 40 }}>
      <Vote
        {...props}
        label="Vote for: shared calendar"
        defaultCount={7}
        reason={
          <>
            To vote, <a href="#sign-in">sign in</a>.
          </>
        }
      />
      <button type="button">After</button>
    </main>
  );
}

export function Refused() {
  return (
    <main style={{ padding: 40 }}>
      <Vote
        {...props}
        label="Vote for: shared calendar"
        defaultCount={7}
        onValueChange={() => Promise.reject(new Error("503"))}
      />
    </main>
  );
}

/** In the language of the browser. */
export function Language() {
  return <Vote label="Vote" defaultCount={-1234} down />;
}
