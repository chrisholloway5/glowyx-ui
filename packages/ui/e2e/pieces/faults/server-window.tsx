/** Asks the window for something while it renders. */
export default function ServerWindow() {
  return <p>{window.location.pathname}</p>;
}
