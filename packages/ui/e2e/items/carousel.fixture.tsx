import { type CSSProperties, type ReactNode, useState } from "react";
import {
  Carousel,
  CarouselIndicator,
  CarouselNext,
  type CarouselOwnProps,
  CarouselPrevious,
  CarouselRotation,
  CarouselSlide,
  CarouselViewport,
  useCarousel,
} from "../../src/components/ui/carousel.js";

const card: CSSProperties = {
  boxSizing: "border-box",
  height: 160,
  padding: 16,
  border: "1px solid",
};

/** Slides with a button each, since Safari's Tab key doesn't stop at links. */
const slides = (count: number, first = 1, inside?: ReactNode) =>
  Array.from({ length: count }, (_, at) => {
    const name = `Slide ${first + at}`;
    return (
      <CarouselSlide key={name} data-testid={name}>
        <div style={card}>
          <button type="button">{`In ${name.toLowerCase()}`}</button>
          {inside}
        </div>
      </CarouselSlide>
    );
  });

/** A page that is higher than the window, with something below the carousel. */
function Frame({ width = 600, children }: { width?: number | string; children: ReactNode }) {
  return (
    <div
      style={{ boxSizing: "border-box", width, maxWidth: "100%", margin: "0 auto", padding: 20 }}
    >
      {children}
      <p data-testid="after">Below it</p>
      <div style={{ height: 2000 }} />
    </div>
  );
}

const Controls = () => (
  <>
    <CarouselPrevious />
    <CarouselNext />
    <CarouselIndicator data-testid="dots" />
  </>
);

/** A carousel, and all the numbers it has told. */
function Told({ children, ...props }: CarouselOwnProps & { children: ReactNode }) {
  const [told, setTold] = useState<number[]>([]);
  return (
    <>
      <Carousel {...props} onIndexChange={(index) => setTold((all) => [...all, index])}>
        {children}
      </Carousel>
      <output>{told.join(" ")}</output>
    </>
  );
}

export const One = () => (
  <Frame width={640}>
    <Told label="Rooms">
      <CarouselViewport>{slides(8)}</CarouselViewport>
      <Controls />
    </Told>
  </Frame>
);

export const Several = () => (
  <Frame width={741.5}>
    <Carousel label="Rooms" perView={3}>
      <CarouselViewport>{slides(8)}</CarouselViewport>
      <Controls />
    </Carousel>
  </Frame>
);

/** In a wide window all of them fit, and only the stylesheet knows. */
export const Fits = () => (
  <Frame width="100%">
    <Carousel label="Rooms" perView={{ base: 1, md: 3 }}>
      <CarouselViewport>{slides(3)}</CarouselViewport>
      <Controls />
    </Carousel>
  </Frame>
);

/** So many dots as nobody knows before the page is there. */
export const Unsure = () => (
  <Frame width="100%">
    <Carousel label="Rooms" perView={{ base: 1.2, sm: 2, lg: 3 }} controls="below">
      <div data-testid="head" style={{ height: 30 }}>
        Above it
      </div>
      <CarouselViewport>{slides(8)}</CarouselViewport>
      <Controls />
    </Carousel>
  </Frame>
);

export const Fade = () => (
  <Frame width={640}>
    <Told label="Rooms" transition="fade">
      <CarouselViewport>{slides(4)}</CarouselViewport>
      <Controls />
    </Told>
  </Frame>
);

function AtOnce() {
  const { goTo } = useCarousel();
  return (
    <button type="button" onClick={() => goTo(1, { instant: true })}>
      The second at once
    </button>
  );
}

/** A jump from inside, and a number from outside. */
export function Jumps() {
  const [index, setIndex] = useState(0);
  return (
    <Frame width={640}>
      <Carousel label="Rooms" index={index} onIndexChange={setIndex}>
        <CarouselViewport>{slides(5)}</CarouselViewport>
        <AtOnce />
      </Carousel>
      <button type="button" onClick={() => setIndex(3)}>
        The fourth
      </button>
    </Frame>
  );
}

/** Whoever keeps the number says no to everything but the button. */
export function Held() {
  const [index, setIndex] = useState(1);
  return (
    <Frame width={640}>
      <Carousel label="Rooms" index={index}>
        <CarouselViewport>{slides(5)}</CarouselViewport>
        <Controls />
      </Carousel>
      <button type="button" onClick={() => setIndex(3)}>
        The fourth
      </button>
    </Frame>
  );
}

export function Grows() {
  const [first, setFirst] = useState(5);
  return (
    <Frame width={640}>
      <Told label="Rooms">
        <CarouselViewport>{slides(9 - first, first)}</CarouselViewport>
        <Controls />
      </Told>
      <button type="button" onClick={() => setTimeout(() => setFirst(first - 2), 300)}>
        Two earlier ones
      </button>
      <button type="button" onClick={() => setFirst(first + 1)}>
        One fewer
      </button>
    </Frame>
  );
}

export function Closed() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Frame width={640}>
      <button type="button" onClick={() => setIsOpen(!isOpen)}>
        Open
      </button>
      <div hidden={!isOpen}>
        <Carousel label="Rooms" defaultIndex={3} perView={{ base: 1, sm: 2 }}>
          <CarouselViewport>{slides(8)}</CarouselViewport>
          <Controls />
        </Carousel>
      </div>
    </Frame>
  );
}

export const Upright = () => (
  <Frame width={400}>
    <Carousel label="News" orientation="vertical">
      <CarouselViewport style={{ height: 200 }}>{slides(4)}</CarouselViewport>
      <Controls />
    </Carousel>
  </Frame>
);

export const Free = () => (
  <Frame width={640}>
    <Carousel label="Rooms" perView={2.5} snap={false}>
      <CarouselViewport>{slides(8)}</CarouselViewport>
      <Controls />
    </Carousel>
  </Frame>
);

export const Rotating = () => (
  <Frame width={640}>
    <Carousel label="Rooms" interval={5000}>
      <CarouselRotation />
      <CarouselViewport>{slides(3)}</CarouselViewport>
      <Controls />
    </Carousel>
  </Frame>
);

/** The controls in all their places, with something above the slides. */
export const Around = () => (
  <Frame width={440}>
    {(["horizontal", "vertical"] as const).map((orientation) =>
      (["overlay", "below"] as const).map((controls) => (
        <div key={`${orientation}, ${controls}`} data-testid={`${orientation}, ${controls}`}>
          <Carousel label="Rooms" orientation={orientation} controls={controls}>
            <p data-testid="head">Above it</p>
            <CarouselViewport style={orientation === "vertical" ? { height: 200 } : undefined}>
              {slides(4)}
            </CarouselViewport>
            <CarouselPrevious />
            <CarouselNext />
            {controls === "below" && <CarouselIndicator variant="bars" data-testid="bars" />}
          </Carousel>
        </div>
      )),
    )}
  </Frame>
);

export const Heights = () => (
  <Frame width={640}>
    <Carousel label="Rooms" autoHeight>
      <CarouselViewport>
        {[100, 300, 160].map((height) => (
          <CarouselSlide key={height}>
            <div style={{ ...card, height }}>{height}</div>
          </CarouselSlide>
        ))}
      </CarouselViewport>
      <Controls />
    </Carousel>
  </Frame>
);

export const Field = () => (
  <Frame width={640}>
    <Carousel label="Rooms">
      <CarouselViewport>
        {slides(4, 1, <input aria-label="Name" defaultValue="Ines" />)}
      </CarouselViewport>
      <Controls />
    </Carousel>
  </Frame>
);

/** In a row beside something that is higher. */
export const Beside = () => (
  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>
    <Carousel label="Rooms">
      <CarouselViewport>{slides(3)}</CarouselViewport>
      <Controls />
    </Carousel>
    <p style={{ height: 900 }}>All about them</p>
  </div>
);
