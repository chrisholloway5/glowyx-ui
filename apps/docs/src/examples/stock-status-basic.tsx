import { StockStatus } from "glowyx-ui";

export default function StockStatusBasic() {
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-3">
      <StockStatus status="in-stock" />
      <StockStatus status="low" />
      <StockStatus status="pre-order" />
      <StockStatus status="back-order" />
      <StockStatus status="out-of-stock" />
      <StockStatus status="discontinued" />
    </div>
  );
}
