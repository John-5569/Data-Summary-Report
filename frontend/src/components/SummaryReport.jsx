import { useState } from 'react'

/**
 * SummaryReport.jsx
 *
 * AI-powered 10-section analysis report.
 * Calls the FastAPI backend /ai-report/ proxy endpoint (which adds the API key server-side).
 *
 * Sections:
 * 1. Dataset Overview           6. Outlier & Anomaly Analysis
 * 2. Data Quality Metrics       7. Correlation & Dependency
 * 3. Missing Data Analysis      8. Risk & Stability Analysis
 * 4. Statistical Summary        9. Business Insight Extraction
 * 5. Distribution Insights     10. Final Recommendations
 */

const BACKEND_URL = 'http://localhost:8000'

const SECTIONS = [
  { id: 1,  title: 'Dataset Overview',           icon: '🗂️', color: 'from-blue-500/20 to-blue-600/10',    accent: 'text-blue-400',    border: 'border-blue-500/20' },
  { id: 2,  title: 'Data Quality Metrics',        icon: '✅', color: 'from-emerald-500/20 to-emerald-600/10', accent: 'text-emerald-400', border: 'border-emerald-500/20' },
  { id: 3,  title: 'Missing Data Analysis',       icon: '🔍', color: 'from-amber-500/20 to-amber-600/10',   accent: 'text-amber-400',   border: 'border-amber-500/20' },
  { id: 4,  title: 'Statistical Summary',         icon: '📐', color: 'from-purple-500/20 to-purple-600/10', accent: 'text-purple-400',  border: 'border-purple-500/20' },
  { id: 5,  title: 'Distribution Insights',       icon: '📊', color: 'from-cyan-500/20 to-cyan-600/10',     accent: 'text-cyan-400',    border: 'border-cyan-500/20' },
  { id: 6,  title: 'Outlier & Anomaly Analysis',  icon: '⚠️', color: 'from-orange-500/20 to-orange-600/10', accent: 'text-orange-400',  border: 'border-orange-500/20' },
  { id: 7,  title: 'Correlation & Dependency',    icon: '🔗', color: 'from-indigo-500/20 to-indigo-600/10', accent: 'text-indigo-400',  border: 'border-indigo-500/20' },
  { id: 8,  title: 'Risk & Stability Analysis',   icon: '🛡️', color: 'from-red-500/20 to-red-600/10',       accent: 'text-red-400',     border: 'border-red-500/20' },
  { id: 9,  title: 'Business Insight Extraction', icon: '💡', color: 'from-yellow-500/20 to-yellow-600/10', accent: 'text-yellow-400',  border: 'border-yellow-500/20' },
  { id: 10, title: 'Final Recommendations',       icon: '🎯', color: 'from-pink-500/20 to-pink-600/10',     accent: 'text-pink-400',    border: 'border-pink-500/20' },
]

// ─── Data builder ────────────────────────────────────────────────────────────

function buildDataSummaryForAI(data) {
  const numericCols  = Object.entries(data.columns).filter(([, v]) => v.mean !== null && v.mean !== undefined)
  const categoricalCols = Object.entries(data.columns).filter(([, v]) => v.mean === null || v.mean === undefined)

  const numericStats = numericCols.map(([col, s]) => ({
    column: col,
    mean: s.mean?.toFixed(3), median: s.median?.toFixed(3),
    min: s.min?.toFixed(3),   max: s.max?.toFixed(3), std: s.std?.toFixed(3),
    q1: s.q1?.toFixed(3),     q3: s.q3?.toFixed(3),
    skewness: s.skewness?.toFixed(3), kurtosis: s.kurtosis?.toFixed(3),
    outlier_count: s.outlier_count, outlier_pct: s.outlier_percentage,
    missing_pct: s.missing_percentage, cv: s.cv,
  }))

  const catStats = categoricalCols.map(([col, s]) => ({
    column: col, unique_count: s.unique_count,
    missing_pct: s.missing_percentage, top_values: s.top_5_values,
  }))

  const topCorrs = []
  if (data.correlation_matrix) {
    const cols = Object.keys(data.correlation_matrix)
    for (let i = 0; i < cols.length; i++)
      for (let j = i + 1; j < cols.length; j++) {
        const v = data.correlation_matrix[cols[i]][cols[j]]
        if (v !== null) topCorrs.push({ a: cols[i], b: cols[j], r: v })
      }
    topCorrs.sort((a, b) => Math.abs(b.r) - Math.abs(a.r))
  }

  return {
    dataset: {
      rows: data.total_rows, columns: data.total_columns, file_type: data.file_type,
      numeric_columns: data.numeric_columns_count, categorical_columns: data.categorical_columns_count,
      total_missing_cells: data.total_missing_cells, total_missing_pct: data.total_missing_percentage,
      duplicate_rows: data.duplicate_rows, duplicate_pct: data.duplicate_percentage,
      complete_rows: data.complete_rows, complete_rows_pct: data.complete_rows_percentage,
    },
    numeric_columns: numericStats,
    categorical_columns: catStats,
    top_correlations: topCorrs.slice(0, 10),
    column_names: data.column_names,
  }
}

// ─── Section prompts ──────────────────────────────────────────────────────────

function buildPromptForSection(sectionId, dataJson) {
  // Keep dataset JSON compact to save tokens
  const compact = JSON.stringify(dataJson)

  const instructions = {
    1:  "Write a Dataset Overview (2-3 paragraphs, no bullet points): dataset type, size, column breakdown, file format, first impression.",
    2:  "Write a Data Quality Metrics section (2-3 paragraphs, no bullet points): quality score, completeness rate, duplicates, data type consistency.",
    3:  "Write a Missing Data Analysis (2-3 paragraphs, no bullet points): which columns, how much missing, patterns, causes, handling strategies.",
    4:  "Write a Statistical Summary (2-3 paragraphs, no bullet points): key numeric stats, spread, central tendency, variability patterns.",
    5:  "Write Distribution Insights (2-3 paragraphs, no bullet points): interpret skewness/kurtosis values, distribution shapes, categorical distributions.",
    6:  "Write an Outlier & Anomaly Analysis (2-3 paragraphs, no bullet points): which columns have outliers, severity, causes, how to handle them.",
    7:  "Write a Correlation & Dependency section (2-3 paragraphs, no bullet points): strongest correlations, practical meaning, multicollinearity risks.",
    8:  "Write a Risk & Stability Analysis (2-3 paragraphs, no bullet points): reliability risks, high-CV unstable columns, potential bias issues.",
    9:  "Write a Business Insight Extraction (2-3 paragraphs, no bullet points): business context, interesting patterns, actionable opportunities.",
    10: "Write Final Recommendations (2-3 paragraphs, no bullet points): top 5 actionable steps for cleaning, modeling, analysis. End with a conclusion.",
  }

  return `You are a senior data analyst. Based on this dataset stats JSON, write the section below. No bullet points — flowing prose only. Be specific with numbers and column names.

Stats: ${compact}

Task: ${instructions[sectionId]}`
}

// ─── Section card UI ──────────────────────────────────────────────────────────

function SectionCard({ section, content, loading, error, onRetry }) {
  const [expanded, setExpanded] = useState(true)

  return (
    <div className={`glass-card overflow-hidden border ${section.border} animate-slide-up`}>
      {/* Header */}
      <button
        onClick={() => setExpanded(e => !e)}
        className={`w-full flex items-center gap-4 p-5 bg-gradient-to-r ${section.color} hover:opacity-90 transition-opacity`}
      >
        <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-xl flex-shrink-0">
          {section.icon}
        </div>
        <div className="flex-1 text-left">
          <p className="text-xs font-medium text-white/50 uppercase tracking-widest">Section {section.id}</p>
          <h3 className={`text-base font-bold ${section.accent}`}>{section.title}</h3>
        </div>
        {/* Status badge */}
        <div className="flex items-center gap-2 mr-2">
          {loading && <span className="w-2 h-2 rounded-full bg-brand-400 animate-pulse" />}
          {content && !loading && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
          {error && !loading && <span className="w-2 h-2 rounded-full bg-red-400" />}
        </div>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className={`w-4 h-4 text-white/40 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Body */}
      {expanded && (
        <div className="p-6">
          {loading && (
            <div className="flex items-center gap-3 text-gray-400">
              <div className="w-4 h-4 rounded-full border-2 border-gray-600 border-t-gray-300 animate-spin flex-shrink-0" />
              <span className="text-sm">Generating analysis…</span>
            </div>
          )}

          {error && !loading && (
            <div className="flex flex-col gap-3">
              <div className="text-red-400 text-sm bg-red-500/10 rounded-xl p-4 border border-red-500/20">
                <p className="font-medium mb-1">Failed to generate this section</p>
                <p className="text-red-400/70 font-mono text-xs break-all">{error}</p>
              </div>
              <button
                onClick={() => onRetry(section.id)}
                className="self-start flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border border-white/10 bg-white/5 text-gray-300 hover:text-white hover:border-brand-500/50 transition-all"
              >
                🔄 Retry this section
              </button>
            </div>
          )}

          {content && !loading && (
            <div className="text-gray-300 text-sm leading-relaxed space-y-3">
              {content.split('\n\n').filter(Boolean).map((para, i) => (
                <p key={i}>{para.replace(/^\*\*.*?\*\*\s*/, '')}</p>
              ))}
            </div>
          )}

          {!loading && !error && !content && (
            <div className="text-gray-600 text-sm italic">Waiting to generate…</div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function SummaryReport({ data }) {
  const [sectionContents, setSectionContents] = useState({})
  const [sectionLoading, setSectionLoading]   = useState({})
  const [sectionErrors, setSectionErrors]     = useState({})
  const [started, setStarted]                 = useState(false)
  const [apiKeyMissing, setApiKeyMissing]     = useState(false)
  const [currentSection, setCurrentSection]   = useState(null)

  // Call backend proxy endpoint
  const callAI = async (sectionId, summaryData) => {
    const prompt = buildPromptForSection(sectionId, summaryData)

    setSectionLoading(prev => ({ ...prev, [sectionId]: true }))
    setSectionErrors(prev => { const n = { ...prev }; delete n[sectionId]; return n })

    try {
      const response = await fetch(`${BACKEND_URL}/ai-report/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 1000,
          messages: [{ role: 'user', content: prompt }],
        }),
      })

      if (!response.ok) {
        const err = await response.json().catch(() => ({ detail: response.statusText }))
        const detail = err?.detail || 'Unknown error'
        // Surface API key config error specially
        if (response.status === 503 && detail.includes('GROQ_API_KEY')) {
          setApiKeyMissing(true)
          throw new Error('GROQ_API_KEY not configured on backend. See setup instructions below.')
        }
        throw new Error(detail)
      }

      const result = await response.json()
      const text = result.content?.map(c => c.text || '').join('') || ''
      setSectionContents(prev => ({ ...prev, [sectionId]: text }))
    } catch (err) {
      setSectionErrors(prev => ({ ...prev, [sectionId]: err.message || 'Failed to generate' }))
    } finally {
      setSectionLoading(prev => ({ ...prev, [sectionId]: false }))
    }
  }

  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

  const generateAllSections = async () => {
    setStarted(true)
    setApiKeyMissing(false)
    const summaryData = buildDataSummaryForAI(data)

    // Send ONE section at a time with a delay between each
    // This prevents hitting Groq's tokens-per-minute rate limit
    for (let id = 1; id <= 10; id++) {
      setCurrentSection(id)
      await callAI(id, summaryData)
      if (id < 10) await sleep(3500)  // 3.5s gap between sections
    }
    setCurrentSection(null)
  }

  const retrySection = (sectionId) => {
    const summaryData = buildDataSummaryForAI(data)
    callAI(sectionId, summaryData)
  }

  const completedCount = Object.keys(sectionContents).length
  const errorCount     = Object.keys(sectionErrors).length

  return (
    <div className="flex flex-col gap-6">
      {/* ── Header card ── */}
      <div className="glass-card p-6 flex flex-col sm:flex-row sm:items-start gap-4 justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">AI-Powered Summary Report</h2>
          <p className="text-sm text-gray-400 mt-1">
            10-section deep analysis generated by Claude AI based on your dataset statistics.
          </p>
          {started && (
            <div className="flex items-center gap-3 mt-3">
              <div className="flex gap-1">
                {SECTIONS.map(s => (
                  <div
                    key={s.id}
                    className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                      sectionContents[s.id] ? 'bg-emerald-400 scale-100' :
                      sectionErrors[s.id]   ? 'bg-red-400' :
                      sectionLoading[s.id]  ? 'bg-brand-400 animate-pulse scale-125' :
                      'bg-white/10'
                    }`}
                    title={s.title}
                  />
                ))}
              </div>
              <span className="text-xs text-gray-500">
                {completedCount}/{SECTIONS.length} complete
                {errorCount > 0 && <span className="text-red-400 ml-2">· {errorCount} failed</span>}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 flex-shrink-0">
          {!started ? (
            <button
              onClick={generateAllSections}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-brand-500 to-purple-600 text-white font-semibold text-sm hover:opacity-90 transition-all shadow-lg shadow-brand-500/20"
            >
              <span>✨</span> Generate Full Report
            </button>
          ) : (
            <button
              onClick={generateAllSections}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-white/10 bg-white/5 text-gray-300 hover:text-white transition-all"
            >
              🔄 Regenerate All
            </button>
          )}
        </div>
      </div>

      {/* ── API key missing warning ── */}
      {apiKeyMissing && (
        <div className="glass-card p-5 border border-amber-500/30 bg-amber-500/5">
          <h3 className="text-amber-400 font-semibold mb-2">⚙️ Backend Setup Required</h3>
          <p className="text-gray-300 text-sm mb-3">
            The AI report requires a <span className="font-mono text-amber-300">GROQ_API_KEY</span> environment variable set on your FastAPI backend server.
          </p>
          <div className="bg-black/40 rounded-xl p-4 font-mono text-xs text-green-300 space-y-1">
            <p className="text-gray-500"># Windows PowerShell</p>
            <p>{'$env:GROQ_API_KEY = "gsk_your-key-here"'}</p>
            <p>python main.py</p>
            <br />
            <p className="text-gray-500"># Mac / Linux</p>
            <p>export GROQ_API_KEY=gsk_your-key-here</p>
            <p>python main.py</p>
          </div>
          <p className="text-gray-500 text-xs mt-3">
            Get your FREE API key at <span className="text-brand-400">console.groq.com</span> → API Keys → Create API Key (no credit card needed)
          </p>
        </div>
      )}

      {/* ── Section cards ── */}
      {SECTIONS.map(section => (
        <SectionCard
          key={section.id}
          section={section}
          content={sectionContents[section.id]}
          loading={sectionLoading[section.id] || false}
          error={sectionErrors[section.id]}
          onRetry={retrySection}
        />
      ))}
    </div>
  )
}
