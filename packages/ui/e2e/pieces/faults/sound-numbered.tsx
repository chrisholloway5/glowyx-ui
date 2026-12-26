/** The styles write the number of each line, and a line that is only in the other column leaves its cell empty. */
export default function SoundNumbered() {
  return (
    <table className="font-mono">
      <tbody>
        {["const door = open();", "door.close();"].map((line, at) => (
          <tr key={line}>
            <td
              data-line={at + 1}
              className="bg-[#0a5c36] px-2 text-white before:content-[attr(data-line)]"
            />
            <td className="px-2">{line}</td>
            <td className="w-20 bg-[#0a5c36]" />
          </tr>
        ))}
      </tbody>
    </table>
  );
}
