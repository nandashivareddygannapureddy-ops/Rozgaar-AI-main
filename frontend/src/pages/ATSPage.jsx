// src/pages/ATSPage.jsx
import { useState, useEffect }         from 'react'
import { useNavigate }      from 'react-router'
import { useAuth }          from '../context/AuthContext'
import toast                from 'react-hot-toast'
import SourceToggle         from '../components/ats/SourceToggle'
import ScorePanel           from '../components/ats/ScorePanel'
import SuggestionsPanel     from '../components/ats/SuggestionsPanel'

const MOCK_RESULT = {
  atsScore: 78,
  jobRole:  'Software Engineer',
  breakdown: [
    { label: 'Keyword match',        value: 82 },
    { label: 'Section completeness', value: 90 },
    { label: 'Formatting score',     value: 65 },
  ],
  keywords: {
    present: ['React', 'Node.js', 'TypeScript', 'REST API'],
    missing: ['Docker', 'Kubernetes', 'CI/CD'],
  },
  jdMatch: {
    score:   74,
    present: ['React', 'Node.js', 'REST API', 'TypeScript'],
    missing: ['Docker', 'Kubernetes', 'GraphQL'],
  },
  suggestions: [
    {
      id: 1, section: 'Experience', type: 'Improve', priority: 'High',
      before: 'Worked on various backend features',
      after:  'Engineered 4 REST API features using Node.js, reducing response time by 35%',
    },
    {
      id: 2, section: 'Skills', type: 'Add', priority: 'Medium',
      before: null,
      after:  'Add Docker, Kubernetes, CI/CD to your skills section',
    },
    {
      id: 3, section: 'Summary', type: 'Improve', priority: 'Low',
      before: 'Experienced developer looking for opportunities',
      after:  'Full-stack engineer with 3 years building scalable web apps using React and Node.js',
    },
  ],
}

const ROLES = [
  'Software Engineer',    'Frontend Developer',
  'Backend Developer',    'Data Analyst',
  'Data Scientist',       'Product Manager',
  'UX Designer',          'DevOps Engineer',
  'Full Stack Developer', 'Others',
]

// centered toast helper — reusable across all actions
function authToast(message, icon = '🔒') {
  toast(message, {
    icon,
    position: 'top-center',
    duration: 1500,
    style: {
      fontFamily:   'var(--font-body)',
      fontSize:     'var(--text-sm)',
      borderRadius: 'var(--radius-md)',
      border:       '1px solid var(--color-primary-muted)',
      color:        'var(--color-primary-dark)',
      background:   'var(--color-primary-subtle)',
      padding:      'var(--space-3) var(--space-5)',
    },
  })
}

function uploadToast() {
  toast.error('Upload your resume first', {
    icon: '📄',
    position: 'top-center',
    duration: 2000,
    style: {
      fontFamily:   'var(--font-body)',
      fontSize:     'var(--text-sm)',
      borderRadius: 'var(--radius-md)',
      border:       '1px solid var(--color-border)',
      color:        'var(--color-text-primary)',
      background:   'var(--color-bg-surface)',
      padding:      'var(--space-3) var(--space-5)',
    },
  })
}

export default function ATSPage() {
  const { token, user } = useAuth()
  const navigate  = useNavigate()

  const [source,     setSource]     = useState('upload')
  const [file,       setFile]       = useState(null)
  const [fileName,   setFileName]   = useState(null)
  const [role,       setRole]       = useState('')
  const [customRole, setCustomRole] = useState('')
  const [jdText,     setJdText]     = useState('')
  const [linkedInUrl,setLinkedInUrl]= useState('')
  const [loading,    setLoading]    = useState(false)
  const [result,     setResult]     = useState(null)

  // Resume Editor State
  const [editorTab,  setEditorTab]  = useState('builder')
  const [pdfUrl,     setPdfUrl]     = useState(null)
  const [builderData,setBuilderData] = useState({
    name:       'Your Name',
    title:      'Software Engineer',
    email:      'email@example.com',
    phone:      '(123) 456-7890',
    summary:    'Experienced professional with a track record of success...',
    experience: '- Developed web applications using React and Node.js\n- Improved performance by 20%',
  })

  // Sync user info
  useEffect(() => {
    if (user) {
      setBuilderData(prev => ({
        ...prev,
        name: prev.name === 'Your Name' ? user.name || 'Your Name' : prev.name,
        email: prev.email === 'email@example.com' ? user.email || 'email@example.com' : prev.email
      }))
    }
  }, [user])

  // Revoke object URL on cleanup
  useEffect(() => {
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl)
      }
    }
  }, [pdfUrl])

  const activeRole = role === 'Others' ? customRole : role

  // redirect immediately — no delay
  function redirectToLogin() {
    navigate('/login', { replace: true })
  }

  function requireAuth() {
    if (!token) {
      authToast('Log in to use this feature')
      redirectToLogin()
      return false
    }
    return true
  }

  // ── Upload zone handlers ──────────────────────────────
  function handleDrop(e) {
    e.preventDefault()
    if (!requireAuth()) return
    const f = e.dataTransfer.files[0]
    if (f) processFile(f)
  }

  function handleDragOver(e) {
    e.preventDefault()
  }

  function handleDropzoneClick() {
    if (!requireAuth()) return
    document.getElementById('resume-file-input').click()
  }

  function handleFileInputChange(e) {
    const f = e.target.files[0]
    if (f) processFile(f)
  }

  function processFile(f) {
    const allowed = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]
    if (!allowed.includes(f.type)) {
      toast.error('Only PDF or DOC/DOCX files allowed', {
        position: 'top-center',
        style: {
          fontFamily:   'var(--font-body)',
          fontSize:     'var(--text-sm)',
          borderRadius: 'var(--radius-md)',
          background:   'var(--color-bg-surface)',
          color:        'var(--color-text-primary)',
          border:       '1px solid var(--color-border)',
        },
      })
      return
    }
    setFile(f)
    setFileName(f.name)

    if (f.type === 'application/pdf') {
      const url = URL.createObjectURL(f)
      setPdfUrl(url)
    } else {
      setPdfUrl(null)
    }
  }

  // ── LinkedIn import handlers ──────────────────────────
  function handleLinkedInUrlChange(val) {
    setLinkedInUrl(val)
  }

  function handleLinkedInImport() {
    if (!requireAuth()) return
    console.log('linkedin import:', linkedInUrl)
    // swap with linkedInService.import(linkedInUrl) on Day 3
  }

  // ── Role / JD handlers ───────────────────────────────
  function handleRoleChange(val) {
    if (!requireAuth()) return
    setRole(val)
    setCustomRole('')
  }

  function handleCustomRoleChange(val) {
    if (!requireAuth()) return
    setCustomRole(val)
  }

  function handleJdChange(val) {
    if (!requireAuth()) return
    setJdText(val)
  }

  function handleSourceChange(val) {
    if (!requireAuth()) return
    setSource(val)
    setFile(null)
    setFileName(null)
    if (pdfUrl) {
      URL.revokeObjectURL(pdfUrl)
      setPdfUrl(null)
    }
  }

  // ── Download and Print helpers ─────────────────────────
  const handleDownloadText = () => {
    const resumeText = `
${builderData.name.toUpperCase()}
${builderData.title}
${builderData.email} | ${builderData.phone}

PROFESSIONAL SUMMARY
${builderData.summary}

WORK EXPERIENCE
${builderData.experience}
    `.trim();

    const element = document.createElement("a");
    const fileBlob = new Blob([resumeText], {type: 'text/plain'});
    element.href = URL.createObjectURL(fileBlob);
    element.download = `${builderData.name.replace(/\s+/g, '_')}_Resume.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handlePrint = () => {
    window.print();
  };

  // ── Analyze ──────────────────────────────────────────
  async function handleAnalyze() {
    if (!requireAuth()) return

    if (!file && source === 'upload') {
      uploadToast()
      return
    }

    setLoading(true)
    // swap with resumeService.analyze({ file, role: activeRole, jdText }) on Day 4
    await new Promise(r => setTimeout(r, 1500))
    const mockRes = { ...MOCK_RESULT, jobRole: activeRole || 'General' }
    setResult(mockRes)

    // Pre-populate builderData from analysis
    setBuilderData(prev => ({
      ...prev,
      title: mockRes.jobRole,
      summary: mockRes.suggestions.find(s => s.section === 'Summary')?.after || prev.summary,
      experience: mockRes.suggestions.filter(s => s.section === 'Experience').map(s => `• ${s.after}`).join('\n') || prev.experience
    }))

    setLoading(false)
  }

  return (
    <div className="container" style={{ paddingBlock: 'var(--space-8)' }}>

      {/* ── Page header ── */}
      <div style={{ marginBottom: 'var(--space-6)' }}>
        <h2 style={{ marginBottom: 'var(--space-1)' }}>
          Check your ATS score
        </h2>
        <p className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
          Upload your resume, add a job description, and get instant AI analysis
        </p>
      </div>

      {/* ── Source toggle ── */}
      <div style={{ marginBottom: 'var(--space-5)' }}>
        <SourceToggle active={source} onChange={handleSourceChange} />
      </div>

      {/* ── Upload zone (inline — no FileDropzone import) ── */}
      {source === 'upload' && (
        <div style={{ marginBottom: 'var(--space-5)' }}>
          <div
            className="dropzone"
            onClick={handleDropzoneClick}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
          >
            {/* hidden file input */}
            <input
              id="resume-file-input"
              type="file"
              accept=".pdf,.doc,.docx"
              style={{ display: 'none' }}
              onChange={handleFileInputChange}
            />

            <svg
              width="36" height="36" viewBox="0 0 36 36" fill="none"
              style={{ margin: '0 auto var(--space-3)' }}
            >
              <rect width="36" height="36" rx="10" fill="var(--color-primary-subtle)"/>
              <path d="M18 24v-9M15 18l3-3 3 3"
                stroke="var(--color-primary)" strokeWidth="1.8"
                strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M12 27h12"
                stroke="var(--color-primary)" strokeWidth="1.5"
                strokeLinecap="round" opacity=".4"/>
            </svg>

            {fileName ? (
              <>
                <p style={{
                  fontSize:   'var(--text-sm)',
                  fontWeight: 'var(--weight-medium)',
                  color:      'var(--color-primary)',
                  marginBottom:'var(--space-1)',
                }}>
                  {fileName}
                </p>
                <p className="text-tertiary" style={{ fontSize: 'var(--text-xs)' }}>
                  Click to change file
                </p>
              </>
            ) : (
              <>
                <p style={{
                  fontSize:    'var(--text-sm)',
                  fontWeight:  'var(--weight-medium)',
                  color:       'var(--color-text-primary)',
                  marginBottom:'var(--space-1)',
                }}>
                  Drag &amp; drop your resume here
                </p>
                <p className="text-tertiary" style={{ fontSize: 'var(--text-xs)', marginBottom: 'var(--space-3)' }}>
                  PDF or DOC · max 5MB
                </p>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={e => { e.stopPropagation(); handleDropzoneClick() }}
                >
                  Browse files
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── LinkedIn import (inline — no LinkedInImport import) ── */}
      {source === 'linkedin' && (
        <div style={{ marginBottom: 'var(--space-5)' }}>
          <div style={{
            background:   'var(--color-bg-surface-2)',
            border:       '1px solid var(--color-border)',
            borderRadius: 'var(--radius-xl)',
            padding:      'var(--space-8)',
            textAlign:    'center',
          }}>
            <p style={{
              fontSize:     'var(--text-sm)',
              fontWeight:   'var(--weight-medium)',
              color:        'var(--color-text-primary)',
              marginBottom: 'var(--space-4)',
            }}>
              Paste your LinkedIn profile URL
            </p>

            <div style={{ display: 'flex', gap: 'var(--space-3)', maxWidth: 480, margin: '0 auto' }}>
              <input
                className="input"
                placeholder="https://linkedin.com/in/yourname"
                value={linkedInUrl}
                onChange={e => handleLinkedInUrlChange(e.target.value)}
              />
              <button
                className="btn btn-primary btn-sm"
                onClick={handleLinkedInImport}
              >
                Import
              </button>
            </div>

            <p className="text-tertiary" style={{ fontSize: 'var(--text-xs)', marginTop: 'var(--space-3)' }}>
              Or upload your LinkedIn PDF export below
            </p>

            {/* LinkedIn PDF upload — auth guarded via handleDropzoneClick */}
            <div
              className="dropzone"
              style={{ marginTop: 'var(--space-4)', padding: 'var(--space-5)' }}
              onClick={handleDropzoneClick}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
            >
              <input
                id="resume-file-input"
                type="file"
                accept=".pdf,.doc,.docx"
                style={{ display: 'none' }}
                onChange={handleFileInputChange}
              />
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
                {fileName ? fileName : 'Drop LinkedIn PDF export here'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Role + JD card ── */}
      <div className="card" style={{ marginBottom: 'var(--space-8)' }}>

        {/* Target role row */}
        <div style={{
          display:      'flex',
          alignItems:   'center',
          flexWrap:     'wrap',
          gap:          'var(--space-3)',
          marginBottom: 'var(--space-5)',
        }}>
          <label style={{
            fontSize:   'var(--text-sm)',
            fontWeight: 'var(--weight-medium)',
            color:      'var(--color-text-secondary)',
            whiteSpace: 'nowrap',
          }}>
            Target role
          </label>

          <select
            value={role}
            onChange={e => handleRoleChange(e.target.value)}
            className="input"
            style={{ width: 220, height: 44, cursor: 'pointer' }}
          >
            <option value="">Select a role</option>
            {ROLES.map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>

          {role === 'Others' && (
            <input
              className="input"
              style={{ width: 220 }}
              placeholder="Type your job role..."
              value={customRole}
              onChange={e => handleCustomRoleChange(e.target.value)}
              autoFocus
            />
          )}
        </div>

        {/* Divider */}
        <div style={{
          height:       1,
          background:   'var(--color-border-surface)',
          marginBottom: 'var(--space-5)',
        }} />

        {/* Job description */}
        <div style={{ marginBottom: 'var(--space-5)' }}>
          <label style={{
            display:      'block',
            fontSize:     'var(--text-sm)',
            fontWeight:   'var(--weight-medium)',
            color:        'var(--color-text-secondary)',
            marginBottom: 'var(--space-2)',
          }}>
            Job description
            <span
              className="text-tertiary"
              style={{
                fontSize:   'var(--text-xs)',
                fontWeight: 'var(--weight-regular)',
                marginLeft: 'var(--space-2)',
              }}
            >
              optional — paste the JD to get a match score
            </span>
          </label>

          <textarea
            className="input textarea"
            rows={5}
            placeholder="Paste the full job description here. We'll compare it against your resume and show you exactly which keywords you're missing..."
            value={jdText}
            onChange={e => handleJdChange(e.target.value)}
          />

          {jdText.trim().length > 0 && (
            <p className="text-tertiary" style={{ fontSize: 'var(--text-xs)', marginTop: 'var(--space-2)' }}>
              {jdText.trim().split(/\s+/).length} words · JD match will run automatically
            </p>
          )}
        </div>

        {/* Analyze button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            className="btn btn-primary"
            onClick={handleAnalyze}
            disabled={loading}
          >
            {loading ? 'Analyzing…' : 'Analyze resume'}
          </button>
        </div>
      </div>

      {/* ── Results ── */}
      {(loading || result) && (
        <div style={{
          display:             'grid',
          gridTemplateColumns: '1fr 1fr',
          gap:                 'var(--space-6)',
          alignItems:          'start',
        }}>

          {/* LEFT — score + JD match */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            {loading ? <LoadingSkeleton /> : (
              <>
                <ScorePanel result={result} />

                {jdText.trim().length > 0 && result.jdMatch && (
                  <div className="card">

                    <div style={{
                      display:        'flex',
                      alignItems:     'center',
                      justifyContent: 'space-between',
                      marginBottom:   'var(--space-4)',
                    }}>
                      <p style={{
                        fontSize:   'var(--text-sm)',
                        fontWeight: 'var(--weight-medium)',
                        color:      'var(--color-text-primary)',
                      }}>
                        JD match score
                      </p>
                      <span style={{
                        fontFamily: 'var(--font-display)',
                        fontSize:   'var(--text-xl)',
                        fontWeight: 'var(--weight-bold)',
                        color:      result.jdMatch.score >= 75
                          ? 'var(--color-success)'
                          : result.jdMatch.score >= 50
                          ? 'var(--color-warning)'
                          : 'var(--color-danger)',
                      }}>
                        {result.jdMatch.score}%
                      </span>
                    </div>

                    <div className="progress-track" style={{ marginBottom: 'var(--space-4)' }}>
                      <div
                        className={`progress-fill ${
                          result.jdMatch.score >= 75 ? 'success' :
                          result.jdMatch.score >= 50 ? 'warning' : ''
                        }`}
                        style={{ width: `${result.jdMatch.score}%` }}
                      />
                    </div>

                    <p style={{
                      fontSize:     'var(--text-xs)',
                      fontWeight:   'var(--weight-medium)',
                      color:        'var(--color-text-primary)',
                      marginBottom: 'var(--space-2)',
                    }}>
                      Keywords present
                    </p>
                    <div style={{
                      display:      'flex',
                      flexWrap:     'wrap',
                      gap:          'var(--space-2)',
                      marginBottom: 'var(--space-4)',
                    }}>
                      {result.jdMatch.present.map(k => (
                        <span key={k} className="badge keyword-pill-present">{k}</span>
                      ))}
                    </div>

                    <p style={{
                      fontSize:     'var(--text-xs)',
                      fontWeight:   'var(--weight-medium)',
                      color:        'var(--color-text-primary)',
                      marginBottom: 'var(--space-2)',
                    }}>
                      Missing keywords
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                      {result.jdMatch.missing.map(k => (
                        <span key={k} className="badge keyword-pill-missing">{k}</span>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* RIGHT — suggestions */}
          <div>
            {loading
              ? <LoadingSkeleton />
              : <SuggestionsPanel suggestions={result.suggestions} />
            }
          </div>
        </div>
      )}

      {/* ── Resume Editor Section ── */}
      {result && (
        <div style={{ marginTop: 'var(--space-10)' }}>
          {/* Styles block for clean resume printing */}
          <style>{`
            @media print {
              body * {
                visibility: hidden !important;
              }
              #resume-print-area, #resume-print-area * {
                visibility: visible !important;
              }
              #resume-print-area {
                position: absolute !important;
                left: 0 !important;
                top: 0 !important;
                width: 100% !important;
                margin: 0 !important;
                padding: 20px !important;
                box-shadow: none !important;
                border: none !important;
                background: white !important;
                color: black !important;
              }
            }
          `}</style>

          {/* Header */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 'var(--space-5)',
            borderBottom: '1px solid var(--color-border)',
            paddingBottom: 'var(--space-4)',
            flexWrap: 'wrap',
            gap: 'var(--space-3)'
          }}>
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 'var(--weight-bold)', fontSize: 'var(--text-lg)', color: 'var(--color-text-primary)' }}>
                Resume Editor
              </h3>
              <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginTop: '2px' }}>
                Refine your resume using the AI suggestions above
              </p>
            </div>
            {/* Tabs */}
            <div className="toggle-group" style={{ margin: 0 }}>
              <button
                className={`toggle-btn ${editorTab === 'pdf' ? 'active' : ''}`}
                onClick={() => setEditorTab('pdf')}
              >
                Original PDF
              </button>
              <button
                className={`toggle-btn ${editorTab === 'builder' ? 'active' : ''}`}
                onClick={() => setEditorTab('builder')}
              >
                Visual Builder
              </button>
            </div>
          </div>

          {/* Editor Card */}
          <div className="card" style={{ padding: 'var(--space-6)', minHeight: '600px' }}>
            {editorTab === 'pdf' ? (
              <div style={{ height: '650px', width: '100%' }}>
                {pdfUrl ? (
                  <iframe
                    src={pdfUrl}
                    style={{
                      width: '100%',
                      height: '100%',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-lg)',
                    }}
                    title="Original PDF"
                  />
                ) : (
                  <div style={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--color-text-secondary)',
                    background: 'var(--color-bg-surface-2)',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px dashed var(--color-border)',
                    padding: 'var(--space-8)'
                  }}>
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="1.5" style={{ marginBottom: 'var(--space-3)', opacity: 0.7 }}>
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                    </svg>
                    <p style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-medium)', color: 'var(--color-text-primary)' }}>
                      No PDF file available
                    </p>
                    <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginTop: '2px', textAlign: 'center' }}>
                      PDF preview is only available when a PDF file is uploaded. Try uploading a PDF.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              /* Visual Builder content */
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)' }}>
                {/* Edit details form */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                  <h4 style={{ fontSize: 'var(--text-md)', fontWeight: 'var(--weight-semibold)', color: 'var(--color-text-primary)' }}>
                    Edit Details
                  </h4>
                  
                  <div>
                    <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-medium)', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>Full Name</label>
                    <input
                      className="input"
                      value={builderData.name}
                      onChange={e => setBuilderData({ ...builderData, name: e.target.value })}
                      placeholder="Your Name"
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-medium)', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>Job Title</label>
                    <input
                      className="input"
                      value={builderData.title}
                      onChange={e => setBuilderData({ ...builderData, title: e.target.value })}
                      placeholder="Software Engineer"
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-medium)', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>Email</label>
                      <input
                        className="input"
                        value={builderData.email}
                        onChange={e => setBuilderData({ ...builderData, email: e.target.value })}
                        placeholder="email@example.com"
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-medium)', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>Phone</label>
                      <input
                        className="input"
                        value={builderData.phone}
                        onChange={e => setBuilderData({ ...builderData, phone: e.target.value })}
                        placeholder="(123) 456-7890"
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-medium)', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>Professional Summary</label>
                    <textarea
                      className="input textarea"
                      rows={4}
                      value={builderData.summary}
                      onChange={e => setBuilderData({ ...builderData, summary: e.target.value })}
                      placeholder="Professional Summary"
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-medium)', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>Work Experience</label>
                    <textarea
                      className="input textarea"
                      rows={6}
                      value={builderData.experience}
                      onChange={e => setBuilderData({ ...builderData, experience: e.target.value })}
                      placeholder="Work Experience"
                    />
                  </div>

                  <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-2)' }}>
                    <button
                      className="btn btn-primary"
                      style={{ flex: 1 }}
                      onClick={handleDownloadText}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '6px' }}>
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                      Download Resume
                    </button>
                    
                    <button
                      className="btn btn-secondary"
                      onClick={handlePrint}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '6px' }}>
                        <polyline points="6 9 6 2 18 2 18 9" />
                        <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                        <rect x="6" y="14" width="12" height="8" />
                      </svg>
                      Print to PDF
                    </button>
                  </div>
                </div>

                {/* Preview column */}
                <div style={{
                  background: 'var(--color-bg-surface-2)',
                  padding: 'var(--space-4)',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--color-border)',
                  overflowY: 'auto',
                  maxHeight: '620px'
                }}>
                  <div id="resume-print-area" style={{
                    background: '#ffffff',
                    color: '#1a1a2e',
                    padding: 'var(--space-8)',
                    borderRadius: 'var(--radius-sm)',
                    boxShadow: 'var(--shadow-sm)',
                    minHeight: '600px',
                    fontFamily: 'serif',
                    textAlign: 'left'
                  }}>
                    <h1 style={{
                      fontFamily: 'serif',
                      fontSize: 'var(--text-xl)',
                      fontWeight: 'bold',
                      borderBottom: '2px solid #1a1a2e',
                      paddingBottom: 'var(--space-2)',
                      marginBottom: 'var(--space-3)',
                      textAlign: 'center',
                      textTransform: 'uppercase',
                      color: '#1a1a2e'
                    }}>
                      {builderData.name || 'YOUR NAME'}
                    </h1>
                    <div style={{
                      fontSize: '11px',
                      display: 'flex',
                      justifyContent: 'center',
                      gap: 'var(--space-4)',
                      marginBottom: 'var(--space-5)',
                      color: '#5a5a7a'
                    }}>
                      <span>{builderData.email || 'email@example.com'}</span>
                      {builderData.email && builderData.phone && <span>|</span>}
                      <span>{builderData.phone || '(123) 456-7890'}</span>
                    </div>

                    {builderData.title && (
                      <div style={{ marginBottom: 'var(--space-4)', textAlign: 'center' }}>
                        <h3 style={{
                          fontFamily: 'serif',
                          fontSize: 'var(--text-sm)',
                          fontWeight: 'bold',
                          color: '#5a5a7a',
                          textTransform: 'uppercase',
                          letterSpacing: '1px'
                        }}>
                          {builderData.title}
                        </h3>
                      </div>
                    )}

                    {builderData.summary && (
                      <div style={{ marginBottom: 'var(--space-5)' }}>
                        <h4 style={{
                          fontFamily: 'serif',
                          fontSize: 'var(--text-xs)',
                          fontWeight: 'bold',
                          textTransform: 'uppercase',
                          borderBottom: '1px solid #c4c1ff',
                          paddingBottom: '2px',
                          marginBottom: 'var(--space-2)'
                        }}>
                          Professional Summary
                        </h4>
                        <p style={{ fontSize: '11px', lineHeight: '1.6', color: '#1a1a2e' }}>
                          {builderData.summary}
                        </p>
                      </div>
                    )}

                    {builderData.experience && (
                      <div style={{ marginBottom: 'var(--space-5)' }}>
                        <h4 style={{
                          fontFamily: 'serif',
                          fontSize: 'var(--text-xs)',
                          fontWeight: 'bold',
                          textTransform: 'uppercase',
                          borderBottom: '1px solid #c4c1ff',
                          paddingBottom: '2px',
                          marginBottom: 'var(--space-2)'
                        }}>
                          Work Experience
                        </h4>
                        <p style={{
                          fontSize: '11px',
                          lineHeight: '1.6',
                          color: '#1a1a2e',
                          whiteSpace: 'pre-wrap'
                        }}>
                          {builderData.experience}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
      {[200, 140, 100].map(h => (
        <div key={h} style={{
          height:         h,
          borderRadius:   'var(--radius-lg)',
          background:     'linear-gradient(90deg, var(--color-accent-light) 25%, var(--color-primary-subtle) 50%, var(--color-accent-light) 75%)',
          backgroundSize: '200% 100%',
          animation:      'shimmer 1.4s infinite',
        }} />
      ))}
    </div>
  )
}