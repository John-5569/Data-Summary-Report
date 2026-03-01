/**
 * SummaryCards.jsx - Enhanced KPI cards with data quality metrics
 */

function StatCard({ label, value, icon, accent, sub }) {
  return (
    <div className="stat-card group relative overflow-hidden">
      <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl ${accent}`} />
      <div className="relative z-10 flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-gray-400 uppercase tracking-widest">{label}</p>
          <p className="text-3xl font-bold mt-2 tracking-tight text-white">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>
          {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
        </div>
        <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-white/5 text-2xl flex-shrink-0">
          {icon}
        </div>
      </div>
    </div>
  )
}

export default function SummaryCards({ data }) {
  const numericCount = data.numeric_columns_count ?? Object.values(data.columns).filter(c => c.mean !== null && c.mean !== undefined).length
  const categoricalCount = data.categorical_columns_count ?? (data.total_columns - numericCount)

  const qualityScore = Math.round(
    (data.complete_rows_percentage ?? 100) * 0.5 +
    (100 - (data.duplicate_percentage ?? 0)) * 0.3 +
    (100 - (data.total_missing_percentage ?? 0)) * 0.2
  )

  const fileTypeLabel = {
    csv: '📄 CSV',
    json: '🔧 JSON',
    xlsx: '📊 Excel',
    xls: '📊 Excel',
  }[data.file_type] || '📁 File'

  const cards = [
    {
      label: 'Total Rows',
      value: data.total_rows,
      icon: '📊',
      accent: 'bg-gradient-to-br from-brand-500/10 to-transparent',
      sub: `${fileTypeLabel} format`,
    },
    {
      label: 'Total Columns',
      value: data.total_columns,
      icon: '🗂️',
      accent: 'bg-gradient-to-br from-purple-500/10 to-transparent',
      sub: `${numericCount} numeric · ${categoricalCount} categorical`,
    },
    {
      label: 'Data Quality',
      value: `${qualityScore}%`,
      icon: qualityScore >= 90 ? '✅' : qualityScore >= 70 ? '⚠️' : '❌',
      accent: `bg-gradient-to-br from-${qualityScore >= 90 ? 'emerald' : qualityScore >= 70 ? 'amber' : 'red'}-500/10 to-transparent`,
      sub: `${data.complete_rows_percentage?.toFixed(1) ?? '—'}% complete rows`,
    },
    {
      label: 'Missing Data',
      value: `${data.total_missing_percentage?.toFixed(1) ?? '0'}%`,
      icon: '🔍',
      accent: 'bg-gradient-to-br from-amber-500/10 to-transparent',
      sub: `${data.total_missing_cells?.toLocaleString() ?? '0'} missing cells`,
    },
    {
      label: 'Duplicate Rows',
      value: data.duplicate_rows?.toLocaleString() ?? '0',
      icon: '📋',
      accent: 'bg-gradient-to-br from-red-500/10 to-transparent',
      sub: `${data.duplicate_percentage?.toFixed(1) ?? '0'}% of total rows`,
    },
    {
      label: 'Numeric Columns',
      value: numericCount,
      icon: '🔢',
      accent: 'bg-gradient-to-br from-cyan-500/10 to-transparent',
      sub: 'Statistical analysis',
    },
    {
      label: 'Categorical',
      value: categoricalCount,
      icon: '🏷️',
      accent: 'bg-gradient-to-br from-pink-500/10 to-transparent',
      sub: 'Top-value analysis',
    },
    {
      label: 'Numeric Correlations',
      value: data.correlation_matrix ? Object.keys(data.correlation_matrix).length : 0,
      icon: '🔗',
      accent: 'bg-gradient-to-br from-indigo-500/10 to-transparent',
      sub: 'Correlated columns',
    },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-slide-up">
      {cards.map((card) => (
        <StatCard key={card.label} {...card} />
      ))}
    </div>
  )
}
