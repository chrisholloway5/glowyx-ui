import {
  DirectionProvider,
  FieldsetLegend,
  RangeFilter,
  RangeFilterFields,
  RangeFilterHistogram,
  type RangeFilterProps,
  RangeFilterSlider,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const commits: unknown[] = [];
Object.assign(window, { commits });

function Price(props: Partial<RangeFilterProps>) {
  return (
    <RangeFilter
      max={500}
      step={10}
      locale="en-US"
      labels={{ lowest: "Lowest price", highest: "Highest price" }}
      onValueCommitted={(value) => commits.push(value)}
      {...props}
    >
      <FieldsetLegend>Price</FieldsetLegend>
      <RangeFilterHistogram counts={[1, 2, 3, 4, 5, 5, 4, 3, 2, 1]} />
      <RangeFilterSlider />
      <RangeFilterFields />
    </RangeFilter>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ padding: 16 }}>
    <div data-testid="ltr">
      <Price defaultValue={[100, 350]} />
    </div>
    <div data-testid="rtl" dir="rtl">
      <DirectionProvider direction="rtl">
        <Price defaultValue={[100, 350]} />
      </DirectionProvider>
    </div>
    <form data-testid="form" action="#sent">
      <Price swapOnBlur={false} names={["min", "max"]} defaultValue={[100, 350]} />
      <button type="submit">Search</button>
    </form>
  </div>,
);
