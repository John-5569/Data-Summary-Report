import { useState } from 'react'

/**
 * ColumnTable.jsx
 *
 * Renders a full-width scrollable table of per-column statistics.
 * Adapts columns shown based on whether the column is numeric or categorical.
 * Supports filtering by column name.
 */

/** Badge indicating numeric or categorical column type */
function TypeBadge({ isNumeric }) {
    return isNumeric ? (
        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-brand-500/20 text-brand-400 border border-brand-500/30">
            Numeric
        </span>
    ) : (
        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/20 text-amber-400 border border-amber-500/30">
            Categorical
        </span>
    )
}

/** Small pill showing missing % with colour coding */
function MissingBadge({ pct }) {
    const color = pct === 0
        ? 'text-emerald-400'
        : pct < 10
            ? 'text-amber-400'
            : 'text-red-400'
    return (
        <span className={`font-mono text-xs ${color}`}>
            {pct.toFixed(1)}%
        </span>
    )
}

/** Format a float to 4 decimal places or return '—' */
const fmt = (v) => (v !== null && v !== undefined ? Number(v).toFixed(4) : '—')

export default function ColumnTable({ data }) {
    const [filter, setFilter] = useState('')
    const [sortKey, setSortKey] = useState('name')
    const [sortAsc, setSortAsc] = useState(true)

    const columns = data.column_names.map((name) => ({
        name,
        ...data.columns[name],
        isNumeric: data.columns[name]?.mean !== undefined && data.columns[name]?.mean !== null,
    }))

    // Filter by column name
    const filtered = columns.filter((c) =>
        c.name.toLowerCase().includes(filter.toLowerCase())
    )

    // Sort
    const sorted = [...filtered].sort((a, b) => {
        let av = a[sortKey] ?? ''
        let bv = b[sortKey] ?? ''
        if (typeof av === 'string') av = av.toLowerCase()
        if (typeof bv === 'string') bv = bv.toLowerCase()
        if (av < bv) return sortAsc ? -1 : 1
        if (av > bv) return sortAsc ? 1 : -1
        return 0
    })

    const handleSort = (key) => {
        if (sortKey === key) setSortAsc(!sortAsc)
        else { setSortKey(key); setSortAsc(true) }
    }

    const SortIcon = ({ col }) => {
        if (sortKey !== col) return <span className="ml-1 text-gray-600">⇅</span>
        return <span className="ml-1 text-brand-400">{sortAsc ? '↑' : '↓'}</span>
    }

    return (
        <div className="glass-card overflow-hidden animate-slide-up">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-white/5">
                <div>
                    <h2 className="text-lg font-bold text-white">Column Analysis</h2>
                    <p className="text-xs text-gray-400 mt-0.5">
                        {sorted.length} of {columns.length} columns
                    </p>
                </div>
                {/* Filter input */}
                <input
                    type="text"
                    placeholder="Filter columns…"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="w-full sm:w-56 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-sm text-gray-300 placeholder-gray-500 focus:outline-none focus:border-brand-500 transition-colors"
                />
            </div>

            {/* Scrollable table */}
            <div className="overflow-x-auto">
                <table className="w-full data-table">
                    <thead className="bg-surface-750">
                        <tr>
                            {[
                                { key: 'name', label: 'Column' },
                                { key: 'dtype', label: 'Type' },
                                { key: 'isNumeric', label: 'Kind' },
                                { key: 'missing_values', label: 'Missing' },
                                { key: 'mean', label: 'Mean' },
                                { key: 'std', label: 'Std Dev' },
                                { key: 'min', label: 'Min' },
                                { key: 'max', label: 'Max' },
                                { key: 'unique_count', label: 'Unique' },
                            ].map(({ key, label }) => (
                                <th
                                    key={key}
                                    onClick={() => handleSort(key)}
                                    className="cursor-pointer select-none hover:text-white transition-colors"
                                >
                                    {label}
                                    <SortIcon col={key} />
                                </th>
                            ))}
                            <th>Top Values / Stats</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sorted.map((col) => (
                            <tr key={col.name} className="group">
                                {/* Column name */}
                                <td className="font-mono font-medium text-white whitespace-nowrap max-w-[180px] truncate" title={col.name}>
                                    {col.name}
                                </td>
                                {/* Pandas dtype */}
                                <td className="font-mono text-xs text-gray-400 whitespace-nowrap">
                                    {col.dtype}
                                </td>
                                {/* Numeric / Categorical badge */}
                                <td>
                                    <TypeBadge isNumeric={col.isNumeric} />
                                </td>
                                {/* Missing */}
                                <td>
                                    <div className="flex flex-col">
                                        <span className="text-xs text-gray-400">{col.missing_values.toLocaleString()}</span>
                                        <MissingBadge pct={col.missing_percentage} />
                                    </div>
                                </td>
                                {/* Numeric stats */}
                                <td className="font-mono text-xs">{fmt(col.mean)}</td>
                                <td className="font-mono text-xs">{fmt(col.std)}</td>
                                <td className="font-mono text-xs">{fmt(col.min)}</td>
                                <td className="font-mono text-xs">{fmt(col.max)}</td>
                                {/* Unique count (categorical) */}
                                <td className="font-mono text-xs text-gray-400">
                                    {col.unique_count !== null && col.unique_count !== undefined
                                        ? col.unique_count.toLocaleString()
                                        : '—'}
                                </td>
                                {/* Top values or compact numeric summary */}
                                <td className="max-w-[240px]">
                                    {col.isNumeric ? (
                                        <span className="text-xs text-gray-500 font-mono">
                                            median: {fmt(col.median)}
                                        </span>
                                    ) : col.top_5_values ? (
                                        <div className="flex flex-wrap gap-1">
                                            {Object.entries(col.top_5_values).slice(0, 3).map(([val, count]) => (
                                                <span
                                                    key={val}
                                                    title={`${val}: ${count}`}
                                                    className="px-2 py-0.5 rounded-full bg-white/5 text-xs text-gray-300 border border-white/10 truncate max-w-[80px]"
                                                >
                                                    {val} <span className="text-gray-500">×{count}</span>
                                                </span>
                                            ))}
                                        </div>
                                    ) : '—'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {sorted.length === 0 && (
                    <div className="py-12 text-center text-gray-500 text-sm">
                        No columns match your filter.
                    </div>
                )}
            </div>
        </div>
    )
}
