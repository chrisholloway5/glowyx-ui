import {
  AnimatedCloudIcon,
  AnimatedCloudMoonIcon,
  AnimatedCloudSunIcon,
  AnimatedFogIcon,
  AnimatedLightningIcon,
  AnimatedMoonIcon,
  AnimatedRainIcon,
  AnimatedSnowIcon,
  AnimatedSunIcon,
  AnimatedSunriseIcon,
  AnimatedThermometerIcon,
  AnimatedWindIcon,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type animatedWeather from "../content/items/animated-weather.ts";

const icons = {
  sun: AnimatedSunIcon,
  moon: AnimatedMoonIcon,
  cloud: AnimatedCloudIcon,
  "cloud-sun": AnimatedCloudSunIcon,
  "cloud-moon": AnimatedCloudMoonIcon,
  rain: AnimatedRainIcon,
  snow: AnimatedSnowIcon,
  lightning: AnimatedLightningIcon,
  wind: AnimatedWindIcon,
  fog: AnimatedFogIcon,
  thermometer: AnimatedThermometerIcon,
  sunrise: AnimatedSunriseIcon,
};

export default function AnimatedWeatherVariant({
  icon,
  ...props
}: CombinationOf<typeof animatedWeather>) {
  const Icon = icons[icon];
  return <Icon {...props} />;
}
