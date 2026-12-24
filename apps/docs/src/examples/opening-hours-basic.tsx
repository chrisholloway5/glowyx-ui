import { OpeningHours } from "glowyx-ui";

const weekday = [{ start: "09:00", end: "18:00" }];
const hours = {
  timeZone: "Europe/London",
  week: {
    1: weekday,
    2: weekday,
    3: weekday,
    4: weekday,
    5: weekday,
    6: [{ start: "10:00", end: "16:00" }],
  },
};

export default function OpeningHoursBasic() {
  return <OpeningHours hours={hours} locale="en-GB" />;
}
