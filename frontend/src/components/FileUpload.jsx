import { useCallback, useState } from 'react'
import axios from 'axios'

const BACKEND_URL = 'http://localhost:8000'

const FILE_TYPES = [
  { ext: '.csv', label: 'CSV', icon: '📄' },
  { ext: '.json', label: 'JSON', icon: '🔧' },
  { ext: '.xlsx', label: 'Excel', icon: '📊' },
  { ext: '.xls', label: 'XLS', icon: '📊' },
]
const ACCEPTED_EXTENSIONS = FILE_TYPES.map(f => f.ext)
const ACCEPT_ATTR = ACCEPTED_EXTENSIONS.join(',') + ',text/csv,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel'

function getFileTypeInfo(filename) {
  const ext = '.' + (filename || '').split('.').pop().toLowerCase()
  return FILE_TYPES.find(f => f.ext === ext) || { ext, label: ext.toUpperCase(), icon: '📁' }
}

export default function FileUpload({ onSuccess, onReset, compact }) {
  const [isDragging, setIsDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [fileName, setFileName] = useState(null)
  const [progress, setProgress] = useState(0)

  const uploadFile = useCallback(async (file) => {
    if (!file) return
    const ext = '.' + file.name.split('.').pop().toLowerCase()
    if (!ACCEPTED_EXTENSIONS.includes(ext)) {
      setError(`Unsupported file type "${ext}". Please upload CSV, JSON, XLSX, or XLS.`)
      return
    }

    setError(null)
    setLoading(true)
    setProgress(0)
    setFileName(file.name)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await axios.post(`${BACKEND_URL}/upload-file/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
        onUploadProgress: (e) => {
          if (e.total) setProgress(Math.round((e.loaded / e.total) * 80))
        },
      })
      setProgress(100)
      onSuccess(response.data)
    } catch (err) {
      const detail = err?.response?.data?.detail || err?.message || 'Upload failed. Please try again.'
      setError(typeof detail === 'string' ? detail : JSON.stringify(detail))
      setFileName(null)
    } finally {
      setLoading(false)
    }
  }, [onSuccess])

  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true) }
  const handleDragLeave = () => setIsDragging(false)
  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) uploadFile(file)
  }
  const handleInputChange = (e) => {
    const file = e.target.files[0]
    if (file) uploadFile(file)
    e.target.value = ''
  }
  const handleReset = () => { setError(null); setFileName(null); onReset?.() }

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <input id="csv-input-compact" type="file" accept={ACCEPT_ATTR} className="hidden" onChange={handleInputChange} disabled={loading} />
        <button
          onClick={() => document.getElementById('csv-input-compact').click()}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-white/10 bg-white/5 text-gray-300 hover:text-white hover:border-brand-500/50 transition-all duration-200 disabled:opacity-50"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5-5 5 5M12 5v12" />
          </svg>
          {loading ? 'Uploading…' : 'New File'}
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-6 animate-fade-in">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative w-full max-w-2xl rounded-3xl border-2 border-dashed transition-all duration-300 cursor-pointer
          flex flex-col items-center justify-center gap-4 p-14
          ${isDragging
            ? 'border-brand-400 bg-brand-500/10 scale-[1.02]'
            : 'border-white/20 hover:border-brand-400/60 hover:bg-white/[0.02]'
          }
        `}
        onClick={() => !loading && document.getElementById('csv-input').click()}
        role="button"
        aria-label="Upload data file"
      >
        <input
          id="csv-input"
          type="file"
          accept={ACCEPT_ATTR}
          className="hidden"
          onChange={handleInputChange}
          disabled={loading}
        />

        {loading ? (
          <>
            <div className="w-16 h-16 rounded-full border-4 border-brand-500/20 border-t-brand-400 animate-spin" />
            <p className="text-gray-300 font-medium">Analyzing <span className="text-brand-400">{fileName}</span>…</p>
            <div className="w-full max-w-xs bg-white/5 rounded-full h-1.5 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-brand-500 to-purple-500 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-gray-500 text-sm">This may take a moment for large files</p>
          </>
        ) : (
          <>
            <div className="w-20 h-20 rounded-2xl bg-brand-500/15 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                className="w-10 h-10 text-brand-400" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                <polyline points="16 8 12 4 8 8" />
                <line x1="12" y1="4" x2="12" y2="16" />
              </svg>
            </div>
            <div className="text-center">
              <p className="text-lg font-semibold text-gray-200">
                Drag & drop your data file here
              </p>
              <p className="text-gray-400 text-sm mt-1">
                or <span className="text-brand-400 underline underline-offset-2">browse to upload</span>
              </p>
            </div>

            {/* Supported formats */}
            <div className="flex flex-wrap justify-center gap-2">
              {FILE_TYPES.map(ft => (
                <span key={ft.ext} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-gray-400">
                  <span>{ft.icon}</span>
                  <span className="font-medium text-gray-300">{ft.label}</span>
                </span>
              ))}
              <span className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-gray-400">Up to 50 MB</span>
            </div>
          </>
        )}
      </div>

      {error && (
        <div className="w-full max-w-2xl flex items-start gap-3 bg-red-500/10 border border-red-500/30 rounded-2xl px-5 py-4 animate-fade-in">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <div className="flex-1">
            <p className="text-red-300 font-medium text-sm">Upload Error</p>
            <p className="text-red-400/80 text-sm mt-0.5">{error}</p>
          </div>
          <button onClick={handleReset} className="text-red-400 hover:text-red-300 text-sm underline" aria-label="Dismiss error">
            Dismiss
          </button>
        </div>
      )}
    </div>
  )
}
