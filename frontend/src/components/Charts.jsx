import { useState } from 'react'
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    Cell,
} from 'recharts'

/**
 * Charts.jsx - Column visualizations (correlation heatmap removed)
 */

const CHART_COLOURS = [
    '#6366f1', '#8b5cf6', '#a78bfa', '#ec4899', '#f59e0b',
    '#10b981', '#06b6d4', '#f97316', '#84cc16', '#e11d48',
]

function CustomTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null
    return (
        <div className="bg-surface-700 border border-white/10 rounded-xl px-4 py-3 shadow-xl text-sm">
            <p className="font-semibold text-white mb-1">{label}</p>
            {payload.map((entry) => (
                <p key={entry.name} style={{ color: entry.color ?? entry.fill }}>
                    {entry.name}: <span className="font-mono text-white">{
                        typeof entry.value === 'number' ? entry.value.toFixed(4) : entry.value
                    }</span>
                </p>
            ))}
        </div>
    )
}

function NumericCharts({ colName, colData }) {
    const summaryData = [
        { name: 'Min', value: colData.min },
        { name: 'Q1', value: colData.q1 },
        { name: 'Mean', value: colData.mean },
        { name: 'Median', value: colData.median },
        { name: 'Q3', value: colData.q3 },
        { name: 'Max', value: colData.max },
    ].filter((d) => d.value !== null && d.value !== undefined)

    const colours = ['#06b6d4', '#a78bfa', '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b']

    const skewLabel = colData.skewness
        ? Math.abs(colData.skewness) < 0.5 ? 'Approximately Symmetric'
        : colData.skewness > 1 ? 'Highly Right-Skewed'
        : colData.skewness > 0.5 ? 'Moderately Right-Skewed'
        : colData.skewness < -1 ? 'Highly Left-Skewed'
        : 'Moderately Left-Skewed'
        : '—'

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-card p-5">
                <h3 className="font-semibold text-white mb-1">{colName} – Distribution</h3>
                <p className="text-xs text-gray-500 mb-4">Min / Q1 / Mean / Median / Q3 / Max</p>
                <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={summaryData} barCategoryGap="25%">
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey="name" tick={{ fill: '#9ca3af', fontSize: 12 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={false} tickLine={false} width={70} />
                        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                        <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                            {summaryData.map((_, i) => <Cell key={i} fill={colours[i % colours.length]} />)}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>

            <div className="glass-card p-5 flex flex-col">
                <h3 className="font-semibold text-white mb-1">{colName} – Statistics</h3>
                <p className="text-xs text-gray-500 mb-4">Extended descriptive statistics</p>
                <div className="grid grid-cols-2 gap-3 flex-1">
                    {[
                        { label: 'Mean', value: colData.mean, color: 'text-brand-400' },
                        { label: 'Std Dev', value: colData.std, color: 'text-purple-400' },
                        { label: 'Skewness', value: colData.skewness, color: 'text-cyan-400' },
                        { label: 'Kurtosis', value: colData.kurtosis, color: 'text-pink-400' },
                        { label: 'IQR', value: colData.iqr, color: 'text-emerald-400' },
                        { label: 'CV %', value: colData.cv !== null && colData.cv !== undefined ? `${colData.cv?.toFixed(1)}%` : null, color: 'text-amber-400' },
                        { label: 'Outliers', value: colData.outlier_count !== null ? `${colData.outlier_count} (${colData.outlier_percentage?.toFixed(1)}%)` : null, color: colData.outlier_percentage > 5 ? 'text-red-400' : 'text-emerald-400' },
                        { label: 'Missing', value: `${colData.missing_percentage.toFixed(1)}%`, color: colData.missing_percentage > 0 ? 'text-amber-400' : 'text-emerald-400' },
                    ].map(({ label, value, color }) => (
                        <div key={label} className="bg-white/[0.03] rounded-xl p-3 border border-white/5">
                            <p className="text-xs text-gray-400 mb-1">{label}</p>
                            <p className={`text-sm font-semibold font-mono ${color}`}>
                                {value === null || value === undefined ? '—' :
                                 typeof value === 'number' ? value.toFixed(4) : value}
                            </p>
                        </div>
                    ))}
                </div>
                <div className="mt-3 px-3 py-2 rounded-lg bg-white/[0.03] border border-white/5">
                    <p className="text-xs text-gray-400">Distribution Shape: <span className="text-gray-200">{skewLabel}</span></p>
                </div>
            </div>
        </div>
    )
}

function CategoricalCharts({ colName, colData }) {
    if (!colData.top_5_values) return null

    const chartData = Object.entries(colData.top_5_values).map(([name, value]) => ({
        name: name.length > 20 ? name.slice(0, 18) + '…' : name,
        fullName: name,
        value,
    }))

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-card p-5">
                <h3 className="font-semibold text-white mb-1">{colName} – Top Categories</h3>
                <p className="text-xs text-gray-500 mb-4">Count of top 5 values</p>
                <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={chartData} layout="vertical" barCategoryGap="25%">
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                        <XAxis type="number" tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis dataKey="name" type="category" width={100} tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                        <Bar dataKey="value" radius={[0, 6, 6, 0]} name="Count">
                            {chartData.map((_, i) => <Cell key={i} fill={CHART_COLOURS[i % CHART_COLOURS.length]} />)}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>

            <div className="glass-card p-5">
                <h3 className="font-semibold text-white mb-1">{colName} – Overview</h3>
                <p className="text-xs text-gray-500 mb-4">Categorical column details</p>
                <div className="grid grid-cols-2 gap-4 mb-4">
                    {[
                        { label: 'Unique Values', value: colData.unique_count?.toLocaleString() ?? '—', color: 'text-brand-400' },
                        { label: 'Missing', value: `${colData.missing_percentage.toFixed(1)}%`, color: colData.missing_percentage > 0 ? 'text-amber-400' : 'text-emerald-400' },
                    ].map(({ label, value, color }) => (
                        <div key={label} className="bg-white/[0.03] rounded-xl p-3 border border-white/5">
                            <p className="text-xs text-gray-400 mb-1">{label}</p>
                            <p className={`text-xl font-bold font-mono ${color}`}>{value}</p>
                        </div>
                    ))}
                </div>
                <div className="space-y-2">
                    <p className="text-xs font-medium text-gray-400 uppercase tracking-widest">Top Values</p>
                    {Object.entries(colData.top_5_values).map(([val, count], i) => (
                        <div key={val} className="flex items-center gap-3">
                            <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: CHART_COLOURS[i] }} />
                            <span className="text-sm text-gray-300 flex-1 truncate" title={val}>{val}</span>
                            <span className="text-xs font-mono text-gray-500">{count.toLocaleString()}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

export default function Charts({ data }) {
    const [selectedCol, setSelectedCol] = useState(data.column_names[0] ?? '')

    const colData = data.columns[selectedCol]
    const isNumeric = colData?.mean !== undefined && colData?.mean !== null

    return (
        <div className="flex flex-col gap-8 animate-slide-up">
            <div className="glass-card p-5">
                <h2 className="text-lg font-bold text-white mb-3">Column Visualisation</h2>
                <div className="flex flex-wrap gap-2">
                    {data.column_names.map((col) => {
                        const isNum = data.columns[col]?.mean !== undefined && data.columns[col]?.mean !== null
                        return (
                            <button
                                key={col}
                                onClick={() => setSelectedCol(col)}
                                className={`
                  px-3 py-1.5 rounded-xl text-sm font-medium border transition-all duration-150
                  ${selectedCol === col
                                        ? 'bg-brand-500 border-brand-400 text-white shadow-lg shadow-brand-500/20'
                                        : 'bg-white/5 border-white/10 text-gray-400 hover:text-white hover:border-white/20'
                                    }
                `}
                            >
                                {col}
                                <span className={`ml-1.5 text-xs ${selectedCol === col ? 'opacity-80' : 'opacity-50'}`}>
                                    {isNum ? '#' : 'Aa'}
                                </span>
                            </button>
                        )
                    })}
                </div>
            </div>

            {colData ? (
                isNumeric
                    ? <NumericCharts colName={selectedCol} colData={colData} />
                    : <CategoricalCharts colName={selectedCol} colData={colData} />
            ) : (
                <p className="text-gray-500 text-sm">Select a column to visualize.</p>
            )}
        </div>
    )
}
