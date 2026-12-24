import {
  Banner,
  BannerActions,
  BannerClose,
  BannerContent,
  type BannerProps,
  Button,
} from "glowyx-ui";

function Notice({ children, ...props }: BannerProps) {
  return (
    <Banner {...props}>
      <BannerContent>{children}</BannerContent>
      <BannerActions>
        <a href="#more">More about {props.label}</a>
      </BannerActions>
      <BannerClose label={`Close ${props.label}`} />
    </Banner>
  );
}

const fields = (
  <main>
    {Array.from({ length: 40 }, (_, i) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: they never change places.
      <input key={i} aria-label={`Field ${i + 1}`} style={{ display: "block", margin: 20 }} />
    ))}
  </main>
);

/** Two at the top and one at the bottom, over more fields than a screen holds. */
export function Fixed() {
  return (
    <>
      <Notice position="top" label="first">
        Trains are late.
      </Notice>
      <Notice position="top" label="second" tone="warning">
        The lift is out of order.
      </Notice>
      <Notice position="bottom" label="third" tone="info">
        The kiosk closes at six.
      </Notice>
      {fields}
    </>
  );
}

export function Sticky() {
  return (
    <>
      <p style={{ height: 100, margin: 0 }}>Head</p>
      <Notice position="sticky" label="first">
        Trains are late.
      </Notice>
      {fields}
    </>
  );
}

export function LongAction() {
  return (
    <Banner label="first" tone="default">
      <BannerContent>You see the app as Ada does.</BannerContent>
      <BannerActions>
        <Button size="sm" variant="outline">
          Back to my own account
        </Button>
      </BannerActions>
    </Banner>
  );
}

export function Static() {
  return (
    <>
      <Notice label="first" tone="error">
        Donaudampfschifffahrtsgesellschaftskapitänskajütenschlüssel are lost, and nobody can say
        when somebody will find them.
      </Notice>
      <button type="button">After</button>
      <Notice label="second" rememberAs="second">
        The lift is out of order.
      </Notice>
    </>
  );
}
