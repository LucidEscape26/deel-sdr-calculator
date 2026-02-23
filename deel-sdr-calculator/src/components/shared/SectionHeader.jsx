export function SectionHeader({ children, color = 'blue' }) {
  const colors = {
    blue: 'bg-[#0284C7] text-white',
    dark: 'bg-[#1E293B] text-white',
    green: 'bg-[#065F46] text-white',
    purple: 'bg-[#5B21B6] text-white',
  };
  return (
    <tr>
      <td
        colSpan={20}
        className={`px-3 py-2 text-sm font-semibold uppercase tracking-wide ${colors[color] || colors.blue}`}
      >
        {children}
      </td>
    </tr>
  );
}

export function SectionDiv({ children, color = 'blue' }) {
  const colors = {
    blue: 'bg-[#0284C7] text-white',
    dark: 'bg-[#1E293B] text-white',
    green: 'bg-[#065F46] text-white',
  };
  return (
    <div className={`px-4 py-2 text-sm font-semibold uppercase tracking-wide ${colors[color] || colors.blue}`}>
      {children}
    </div>
  );
}
