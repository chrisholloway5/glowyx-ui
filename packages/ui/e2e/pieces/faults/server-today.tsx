/** The day the page was built isn't the day it is read. */
export default function ServerToday() {
  return <p>{new Date().toISOString().slice(0, 10)}</p>;
}
