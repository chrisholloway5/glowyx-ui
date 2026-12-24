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

const icons = [
  { name: "Sun", Icon: AnimatedSunIcon },
  { name: "Cloud and sun", Icon: AnimatedCloudSunIcon },
  { name: "Cloud", Icon: AnimatedCloudIcon },
  { name: "Rain", Icon: AnimatedRainIcon },
  { name: "Snow", Icon: AnimatedSnowIcon },
  { name: "Lightning", Icon: AnimatedLightningIcon },
  { name: "Wind", Icon: AnimatedWindIcon },
  { name: "Fog", Icon: AnimatedFogIcon },
  { name: "Moon", Icon: AnimatedMoonIcon },
  { name: "Cloud and moon", Icon: AnimatedCloudMoonIcon },
  { name: "Sunrise", Icon: AnimatedSunriseIcon },
  { name: "Thermometer", Icon: AnimatedThermometerIcon },
];

export default function AnimatedWeatherBasic() {
  return (
    <ul className="grid w-full max-w-2xl grid-cols-2 gap-2 text-sm sm:grid-cols-4 md:grid-cols-6">
      {icons.map(({ name, Icon }) => (
        // The whole tile plays its icon.
        <li
          key={name}
          data-icon-trigger
          className="flex min-w-0 flex-col items-center gap-3 rounded-lg px-2 py-4 text-center hover:bg-muted"
        >
          <Icon size={36} />
          {name}
        </li>
      ))}
    </ul>
  );
}
