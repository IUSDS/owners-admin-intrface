export default function Table({ columns, rows, onRowClick, empty = 'No records', caption }) {
  if (!rows || rows.length === 0) {
    return (
      <div className="py-16 text-center text-text-muted text-sm">{empty}</div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="text-left text-text-muted border-b border-divider-blue">
            {columns.map(col => (
              <th
                key={col.key}
                scope="col"
                className="px-4 py-3 font-medium uppercase text-[11px] tracking-wide"
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={row.id ?? i}
              onClick={() => onRowClick?.(row)}
              className={[
                'border-b border-divider-blue/40 transition-colors',
                onRowClick ? 'cursor-pointer hover:bg-chip' : '',
              ].join(' ')}
            >
              {columns.map(col => (
                <td key={col.key} className="px-4 py-5 text-text-slate">
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
