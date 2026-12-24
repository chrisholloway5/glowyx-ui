import { StockStatus } from "glowyx-ui";

export default function StockStatusWithADate() {
  return (
    <div className="flex flex-col items-start gap-4">
      <StockStatus status="in-stock" detail="Order by 3 pm and it ships today" />
      <StockStatus status="pre-order" detail="Out on 12 January" />
      <StockStatus status="back-order" variant="badge" detail="Ships in about two weeks" />
      <StockStatus status="out-of-stock" detail="Back in spring" />
    </div>
  );
}
