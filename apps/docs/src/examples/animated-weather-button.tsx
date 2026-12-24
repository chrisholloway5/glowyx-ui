import { AnimatedCloudSunIcon, AnimatedSunriseIcon, Button } from "glowyx-ui";

export default function AnimatedWeatherButton() {
  return (
    <div className="flex flex-wrap gap-3">
      <Button nativeButton={false} render={<a href="#forecast" />}>
        <AnimatedCloudSunIcon />
        See the whole week
      </Button>
      <Button variant="outline" nativeButton={false} render={<a href="#sunrise" />}>
        <AnimatedSunriseIcon />
        Sunrise at 07:52
      </Button>
    </div>
  );
}
