import { useState } from 'react'
import FileUpload from '../components/FileUpload'
import SummaryCards from '../components/SummaryCards'
import ColumnTable from '../components/ColumnTable'
import Charts from '../components/Charts'
import SummaryReport from '../components/SummaryReport'

function Header({ hasData, onReset }) {
    return (
        <header className="sticky top-0 z-40 bg-surface-900/80 backdrop-blur-lg border-b border-white/5">
            <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-purple-600 flex items-center justify-center text-lg leading-none">
                        📊
                    </div>
                    <span className="font-bold text-white tracking-tight">Data Analyzer</span>
                    <span className="hidden sm:block text-xs text-gray-500 font-medium px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
                        v2.0
                    </span>
                </div>
                {hasData && (
                    <button
                        onClick={onReset}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-white/10 bg-white/5 text-gray-300 hover:text-white hover:border-brand-500/50 transition-all duration-200"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5-5 5 5M12 5v12" />
                        </svg>
                        New File
                    </button>
                )}
            </div>
        </header>
    )
}

function Section({ title, subtitle, children }) {
    return (
        <section>
            {(title || subtitle) && (
                <div className="mb-4">
                    {title && <h2 className="text-xl font-bold text-white">{title}</h2>}
                    {subtitle && <p className="text-sm text-gray-400 mt-0.5">{subtitle}</p>}
                </div>
            )}
            {children}
        </section>
    )
}

function Hero() {
    return (
        <div className="text-center mb-12 animate-fade-in">
            <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
                <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-brand-600/10 blur-[120px]" />
                <div className="absolute top-2/3 left-1/4 w-[400px] h-[400px] rounded-full bg-purple-600/8 blur-[100px]" />
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-medium mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse-slow" />
                Powered by FastAPI + Pandas + Claude AI
            </div>
            <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight mb-4">
                <span className="gradient-text">Data</span>{' '}
                <span className="text-white">Analyzer</span>
            </h1>
            <p className="text-gray-400 text-lg max-w-xl mx-auto leading-relaxed">
                Upload any CSV, JSON, or Excel file and instantly get a rich statistical analysis with
                AI-powered insights across 10 analytical dimensions.
            </p>
        </div>
    )
}

// Tab navigation for results
const TABS = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'charts', label: 'Visualisations', icon: '📈' },
    { id: 'columns', label: 'Column Details', icon: '🗂️' },
    { id: 'report', label: 'AI Report', icon: '✨' },
]

export default function Dashboard() {
    const [data, setData] = useState(null)
    const [activeTab, setActiveTab] = useState('overview')

    const handleSuccess = (analysisData) => {
        setData(analysisData)
        setActiveTab('overview')
        setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 100)
    }

    const handleReset = () => setData(null)

    return (
        <div className="min-h-screen flex flex-col">
            <Header hasData={!!data} onReset={handleReset} />

            <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-10 flex flex-col gap-10">

                {!data && (
                    <>
                        <Hero />
                        <FileUpload onSuccess={handleSuccess} onReset={handleReset} />
                        <div className="flex flex-wrap justify-center gap-3 mt-4 animate-fade-in">
                            {[
                                '📄 CSV Support',
                                '🔧 JSON Support',
                                '📊 Excel Support',
                                '✨ AI-Powered Report',
                                '📐 Outlier Detection',
                                '🔢 Distribution Analysis',
                                '🗂️ Up to 200k rows',
                            ].map((f) => (
                                <span
                                    key={f}
                                    className="px-4 py-2 rounded-full bg-surface-800 border border-white/8 text-sm text-gray-400"
                                >
                                    {f}
                                </span>
                            ))}
                        </div>
                    </>
                )}

                {data && (
                    <div className="flex flex-col gap-6">
                        {/* Success banner */}
                        <div className="glass-card p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between animate-fade-in">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-lg bg-emerald-500/15 flex items-center justify-center text-emerald-400">✓</div>
                                <div>
                                    <p className="text-sm font-semibold text-white">Analysis complete</p>
                                    <p className="text-xs text-gray-400">
                                        {data.total_rows.toLocaleString()} rows × {data.total_columns} columns
                                        {data.file_type && <span className="ml-2 px-1.5 py-0.5 rounded text-xs bg-white/5 border border-white/10 font-mono uppercase">{data.file_type}</span>}
                                    </p>
                                </div>
                            </div>
                            <FileUpload onSuccess={handleSuccess} onReset={handleReset} compact />
                        </div>

                        {/* Tab navigation */}
                        <div className="flex gap-1 p-1 bg-white/5 rounded-2xl border border-white/8 overflow-x-auto">
                            {TABS.map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 whitespace-nowrap flex-1 justify-center
                                        ${activeTab === tab.id
                                            ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/20'
                                            : 'text-gray-400 hover:text-white hover:bg-white/5'
                                        }`}
                                >
                                    <span>{tab.icon}</span>
                                    <span>{tab.label}</span>
                                </button>
                            ))}
                        </div>

                        {/* Tab content */}
                        {activeTab === 'overview' && (
                            <Section title="Dataset Overview" subtitle="Key metrics and data quality summary">
                                <SummaryCards data={data} />
                            </Section>
                        )}

                        {activeTab === 'charts' && (
                            <Section
                                title="Visualisations"
                                subtitle="Select a column to explore its distribution. Extended statistics including outliers, skewness, and kurtosis."
                            >
                                <Charts data={data} />
                            </Section>
                        )}

                        {activeTab === 'columns' && (
                            <Section title="Column Details" subtitle="Full per-column statistics. Click column headers to sort.">
                                <ColumnTable data={data} />
                            </Section>
                        )}

                        {activeTab === 'report' && (
                            <Section title="AI-Powered Summary Report" subtitle="Deep analysis across 10 dimensions, generated by Claude AI">
                                <SummaryReport data={data} />
                            </Section>
                        )}
                    </div>
                )}
            </main>

            <footer className="border-t border-white/5 py-6 text-center text-xs text-gray-600">
                Data Analyzer v2.0 — FastAPI · Pandas · React · Recharts · Tailwind CSS · Claude AI
            </footer>
        </div>
    )
}
