// Light-blue read-only calculated value row
export function CalcRow({ label, value, description, bold, indent, highlight }) {
  const bg = highlight === 'net'
    ? 'bg-[#DCFCE7]'
    : highlight === 'total'
    ? 'bg-[#EDE9FE]'
    : 'bg-[#EFF6FF]';

  return (
    <tr className={`border-b border-[#CBD5E1] ${bg}`}>
      <td className={`px-3 py-2 text-sm text-[#334155] w-56 whitespace-nowrap ${bold ? 'font-semibold' : ''} ${indent ? 'pl-6' : ''}`}>
        {label}
      </td>
      <td className={`px-2 py-1 w-48 text-sm text-right text-[#1E293B] font-mono ${bold ? 'font-semibold' : ''}`}>
        {value}
      </td>
      <td className="px-3 py-2 text-xs text-[#64748B]">{description}</td>
    </tr>
  );
}
