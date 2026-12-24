/** Written in the reader's own way, which the server can't know. */
export default function ServerVisitor() {
  return <p>{(1234.5).toLocaleString()}</p>;
}
