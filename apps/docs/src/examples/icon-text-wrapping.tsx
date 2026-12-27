import { IconText } from "glowyx-ui";
import { TruckIcon, WarehouseIcon } from "lucide-react";

export default function IconTextWrapping() {
  return (
    <div className="grid w-64 max-w-full gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground text-sm">
      <IconText icon={<TruckIcon />} iconTone="primary">
        Delivered to your door between 9 and 12, or to a neighbour if nobody is at home
      </IconText>
      <IconText icon={<WarehouseIcon />} iconTone="primary" iconSize="large" valign="center">
        <span className="block font-medium">Collect it yourself</span>
        <span className="block text-muted-foreground">Ready in two hours</span>
      </IconText>
    </div>
  );
}
