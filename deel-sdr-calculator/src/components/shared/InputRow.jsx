// Yellow editable input row — Label | Yellow input | Description
export function InputRow({ label, value, onChange, type = 'text', prefix, suffix, description, options, min, max, step, placeholder }) {
  return (
    <tr className="border-b border-[#CBD5E1]">
      <td className="px-3 py-2 text-sm font-medium text-[#334155] w-56 whitespace-nowrap">
        {label}
      </td>
      <td className="px-2 py-1 w-48">
        <div className="flex items-center gap-1">
          {prefix && <span className="text-sm text-[#475569]">{prefix}</span>}
          {options ? (
            <select
              value={value}
              onChange={e => onChange(e.target.value)}
              className="w-full px-2 py-1 text-sm bg-[#FEF3C7] border border-[#F59E0B] rounded focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
            >
              {options.map(opt => (
                <option key={opt.value ?? opt} value={opt.value ?? opt}>
                  {opt.label ?? opt}
                </option>
              ))}
            </select>
          ) : (
            <input
              type={type}
              value={value}
              onChange={e => onChange(e.target.value)}
              min={min}
              max={max}
              step={step}
              placeholder={placeholder}
              className="w-full px-2 py-1 text-sm bg-[#FEF3C7] border border-[#F59E0B] rounded focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
            />
          )}
          {suffix && <span className="text-sm text-[#475569]">{suffix}</span>}
        </div>
      </td>
      <td className="px-3 py-2 text-xs text-[#64748B]">{description}</td>
    </tr>
  );
}
