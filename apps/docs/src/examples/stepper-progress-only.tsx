import {
  Stepper,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperTitle,
  StepperTrigger,
} from "glowyx-ui";
import { HouseIcon, PackageIcon, TruckIcon, WarehouseIcon } from "lucide-react";

const stages = [
  { value: "packed", title: "Packed", time: "Monday, 14:20", icon: PackageIcon },
  { value: "depot", title: "At the depot", time: "Tuesday, 06:05", icon: WarehouseIcon },
  { value: "way", title: "On its way to you", time: "Today, 08:40", icon: TruckIcon },
  { value: "home", title: "Delivered", time: "Today between 11 and 13", icon: HouseIcon },
];

export default function StepperProgressOnly() {
  return (
    <Stepper
      steps={stages.map(({ value }) => value)}
      value="way"
      readOnly
      orientation="vertical"
      label="Your parcel"
      className="max-w-sm"
    >
      <StepperList>
        {stages.map(({ value, title, time, icon: Icon }) => (
          <StepperItem key={value} value={value}>
            <StepperTrigger>
              <StepperIndicator>
                <Icon />
              </StepperIndicator>
              <StepperTitle>{title}</StepperTitle>
              <StepperDescription>{time}</StepperDescription>
            </StepperTrigger>
          </StepperItem>
        ))}
      </StepperList>
    </Stepper>
  );
}
