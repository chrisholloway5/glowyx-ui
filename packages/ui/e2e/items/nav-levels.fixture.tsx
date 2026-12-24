import {
  NavLevels,
  NavLevelsBack,
  NavLevelsLink,
  NavLevelsList,
  NavLevelsPanel,
  type NavLevelsProps,
  NavLevelsTitle,
  NavLevelsTrigger,
} from "glowyx-ui";

const many = Array.from({ length: 30 }, (_, at) => at);

const Shop = (props: Partial<NavLevelsProps>) => (
  <NavLevels label="Shop" {...props}>
    <NavLevelsPanel>
      <NavLevelsList>
        {many.map((at) => (
          <NavLevelsTrigger key={at} value={at === 20 ? "lamps" : `none-${at}`}>
            {at === 20 ? "Lamps" : `Room ${at}`}
          </NavLevelsTrigger>
        ))}
      </NavLevelsList>
    </NavLevelsPanel>
    <NavLevelsPanel value="lamps">
      <NavLevelsBack />
      <NavLevelsTitle>Lamps</NavLevelsTitle>
      <label>
        Search <input />
      </label>
      <NavLevelsList>
        <NavLevelsLink href="#table">Table lamps</NavLevelsLink>
      </NavLevelsList>
    </NavLevelsPanel>
  </NavLevels>
);

export function Fill() {
  return (
    <main style={{ width: 240 }}>
      <div style={{ height: 300 }}>
        <Shop />
      </div>
      <button type="button">After</button>
    </main>
  );
}

export function Auto() {
  return (
    <main style={{ width: 240 }}>
      <Shop height="auto" style={{ maxHeight: 320 }} />
    </main>
  );
}
