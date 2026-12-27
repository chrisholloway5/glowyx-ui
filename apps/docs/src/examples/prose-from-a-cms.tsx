import { Prose } from "glowyx-ui";

/** As it comes from the database. Our editors wrote it, and the server has cleaned it. */
const post = `
  <h2>The library van is back</h2>
  <p>From Monday it stops at the school again, <em>every second week</em>.</p>
  <table>
    <tr><th>Stop</th><th>Day</th></tr>
    <tr><td>School yard</td><td>Monday, 14:00</td></tr>
    <tr><td>Village hall</td><td>Thursday, 10:30</td></tr>
  </table>
  <p>Bring <a href="#card">your card</a>, or two photos for a new one.</p>
`;

export default function ProseFromACms() {
  return <Prose html={post} trusted />;
}
