import React, { useState, useMemo } from 'react';
import {
  FileText,
  ShieldAlert,
  Search,
  Sparkles,
  Upload,
  CheckCircle2,
  AlertTriangle,
  BarChart3,
  Sliders,
  Layers,
  Server,
  ChevronRight,
  ExternalLink
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const SAMPLE_DOCS = {
  deloitte_msa: {
    id: 'deloitte_msa_2026',
    title: 'Deloitte Enterprise Master Services Agreement (2026).pdf',
    totalPages: 4,
    tablesCount: 2,
    pages: [
      {
        page: 1,
        section: '1. Scope of Services & Governance',
        text: 'This Master Services Agreement ("MSA") is entered into effective January 15, 2026 between Deloitte Touche Tohmatsu India LLP ("Provider") and Client Enterprise Holdings Ltd. ("Client"). Provider shall deliver cloud transformation, regulatory risk advisory, and AI compliance auditing across Tier-1 jurisdictions.',
        table: null
      },
      {
        page: 2,
        section: '4. Limitation of Liability & Indemnification',
        text: '4.1 Aggregate Liability Cap. Except for gross negligence or willful misconduct, Provider aggregate liability arising out of this Agreement shall not exceed 100% of the total fees paid in the preceding twelve (12) months. 4.2 Unilateral Auto-Renewal: Unless Client delivers written notice of non-renewal at least ninety (90) days prior to the Initial Term expiration, this Agreement automatically renews for successive twenty-four (24) month terms with an automatic 8.5% annual rate escalation.',
        table: {
          headers: ['Risk Category', 'Contractual Cap', 'Carve-Out Status'],
          rows: [
            ['General Service Breach', '12 Months Fees Paid', 'Capped'],
            ['Data Privacy / DPDP Breach', '2x Annual Contract Value', 'Super-Cap'],
            ['IP Infringement Indemnity', 'Unlimited', 'Uncapped']
          ]
        }
      },
      {
        page: 3,
        section: '7. Data Residency & Sub-Processor Controls',
        text: 'All Personal Data governed under India Digital Personal Data Protection (DPDP) Act 2023 and EU GDPR must remain hosted within Mumbai (ap-south-1) or Frankfurt (eu-central-1) sovereign cloud regions. Provider may onboard third-party AI inference sub-processors upon 15 days notice; Client failure to object within 10 business days constitutes deemed consent.',
        table: null
      },
      {
        page: 4,
        section: '9. SLA Credits & Termination',
        text: 'Mission-critical compliance endpoints carry a 99.95% monthly uptime SLA. Chronic SLA failure (below 99.0% for two consecutive months) entitles Client to terminate for cause without early termination penalty.',
        table: {
          headers: ['Monthly Uptime', 'Service Credit %', 'Escalation Tier'],
          rows: [
            ['99.50% - 99.94%', '10% Monthly Fee', 'Tier 2 VP'],
            ['99.00% - 99.49%', '25% Monthly Fee', 'Tier 1 Partner'],
            ['Below 99.00%', '50% + Termination Right', 'Executive Steering']
          ]
        }
      }
    ]
  },
  aditya_birla_esg: {
    id: 'aditya_birla_q3_2026',
    title: 'Aditya Birla Group Q3 FY26 Financial & SEBI BRSR Report.pdf',
    totalPages: 3,
    tablesCount: 2,
    pages: [
      {
        page: 1,
        section: 'Consolidated Financial Highlights — Q3 FY26',
        text: 'Consolidated revenue from operations grew 11.4% YoY to INR 38,420 Crore driven by viscose, cement, and financial services verticals. Net Debt-to-EBITDA stood at 1.82x, comfortably below the internal board covenant ceiling of 2.50x.',
        table: {
          headers: ['Segment', 'Q3 Revenue (INR Cr)', 'EBITDA Margin', 'YoY Growth'],
          rows: [
            ['Cement & Building Materials', '18,950', '19.4%', '+12.8%'],
            ['Metals & Specialty Chemicals', '11,210', '16.1%', '+8.2%'],
            ['Financial Services (ABCL)', '8,260', '22.7%', '+14.5%']
          ]
        }
      },
      {
        page: 2,
        section: 'SEBI BRSR Core ESG & Scope 3 Supply Chain Audit',
        text: 'Scope 1 and Scope 2 greenhouse gas intensity declined by 7.6% against the FY23 baseline. However, third-party assurance for Scope 3 upstream logistics emissions remains pending for 18% of regional Tier-2 suppliers, creating a potential SEBI BRSR Core disclosure gap prior to the annual filing deadline.',
        table: {
          headers: ['ESG Metric', 'FY26 Target', 'Q3 Actual', 'Assurance Status'],
          rows: [
            ['Scope 1+2 Intensity Reduction', '-8.0%', '-7.6%', 'Verified (EY)'],
            ['Renewable Power Share', '32.0%', '30.5%', 'Verified (EY)'],
            ['Scope 3 Supplier Coverage', '100.0%', '82.0%', 'Pending Audit']
          ]
        }
      },
      {
        page: 3,
        section: 'Related-Party Transactions & Contingent Liabilities',
        text: 'Contingent liabilities under disputed indirect tax and environmental cess assessments total INR 614 Crore across three state jurisdictions. Audit Committee pre-approval is recorded for all material related-party transactions exceeding INR 1,000 Crore.',
        table: null
      }
    ]
  }
};

const PRESET_QUERIES = {
  deloitte_msa: [
    'Flag high-risk auto-renewal clauses, liability caps, and sub-processor consent terms.',
    'What are the SLA service credit tiers and termination thresholds?'
  ],
  aditya_birla_esg: [
    'Identify any SEBI BRSR ESG compliance gaps and summarize Q3 segment EBITDA margins.',
    'What is the current Net Debt-to-EBITDA ratio vs. board covenant limits?'
  ]
};

export default function App() {
  const [selectedDocKey, setSelectedDocKey] = useState('deloitte_msa');
  const [activePage, setActivePage] = useState(1);
  const [highlightedQuote, setHighlightedQuote] = useState('');
  const [query, setQuery] = useState(PRESET_QUERIES.deloitte_msa[0]);
  const [semanticWeight, setSemanticWeight] = useState(0.65);
  const [useBackendApi, setUseBackendApi] = useState(false);
  const [uploadedDocId, setUploadedDocId] = useState(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('audit');
  const [auditHistory, setAuditHistory] = useState([]);
  const [auditResult, setAuditResult] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  const currentDoc = SAMPLE_DOCS[selectedDocKey];

  const handleSelectDoc = (key) => {
    setSelectedDocKey(key);
    setActivePage(1);
    setHighlightedQuote('');
    setAuditResult(null);
    setQuery(PRESET_QUERIES[key][0]);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!useBackendApi) {
      setUploadedFileName(file.name);
      setStatusMsg(`Selected "${file.name}". Enable "Live FastAPI Backend" toggle to index binary PDFs in Qdrant.`);
      return;
    }

    setIsLoading(true);
    setStatusMsg('Uploading and extracting multi-modal tables via FastAPI + PyMuPDF...');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`${API_BASE_URL}/api/v1/documents/upload`, {
        method: 'POST',
        body: formData
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setUploadedDocId(data.doc_id);
      setUploadedFileName(data.doc_title);
      setStatusMsg(
        `Indexed "${data.doc_title}" (${data.total_pages} pages, ${data.total_chunks} chunks, ${data.tables_extracted} tables) -> doc_id: ${data.doc_id}`
      );
    } catch (err) {
      setStatusMsg(`Backend upload failed (${err.message}). Falling back to built-in sample documents.`);
    } finally {
      setIsLoading(false);
    }
  };

  const runSimulatedAudit = () => {
    if (selectedDocKey === 'deloitte_msa') {
      return {
        answer:
          'The Deloitte MSA contains two primary contractual risk areas requiring legal redlines prior to execution. First, Section 4.2 imposes an automatic 24-month renewal term unless written notice is delivered at least 90 days before expiration, paired with an automatic 8.5% annual rate escalation [Page 2]. Second, Section 7 allows onboarding of third-party AI sub-processors with only 15 days notice and treats silence after 10 business days as deemed consent [Page 3]. General liability is capped at 12 months of fees paid, while DPDP/GDPR data breaches carry a 2x ACV super-cap [Page 2].',
        citations: [
          {
            page: 2,
            section: '4.2 Unilateral Auto-Renewal',
            quote: 'automatically renews for successive twenty-four (24) month terms with an automatic 8.5% annual rate escalation.',
            entailment_score: 0.98
          },
          {
            page: 3,
            section: '7. Data Residency & Sub-Processor Controls',
            quote: 'Client failure to object within 10 business days constitutes deemed consent.',
            entailment_score: 0.96
          },
          {
            page: 2,
            section: '4.1 Aggregate Liability Cap',
            quote: 'aggregate liability arising out of this Agreement shall not exceed 100% of the total fees paid in the preceding twelve (12) months.',
            entailment_score: 0.99
          }
        ],
        risk_flags: [
          {
            severity: 'HIGH',
            title: 'Auto-Renewal Trap + 8.5% Escalator',
            page: 2,
            clause_excerpt: 'successive twenty-four (24) month terms with an automatic 8.5% annual rate escalation',
            remediation: 'Amend renewal to 12-month mutual opt-in and cap annual CPI adjustment at 3.5%.'
          },
          {
            severity: 'MEDIUM',
            title: 'Deemed Consent for AI Sub-Processors',
            page: 3,
            clause_excerpt: 'Client failure to object within 10 business days constitutes deemed consent.',
            remediation: 'Require prior written approval for any sub-processor handling DPDP/GDPR personal data.'
          }
        ],
        telemetry: {
          prompt_tokens: 1420,
          completion_tokens: 318,
          total_tokens: 1738,
          estimated_cost_usd: 0.000404,
          retrieval_latency_ms: 28.4,
          generation_latency_ms: 612.0,
          grounding_confidence: 0.976
        }
      };
    }

    return {
      answer:
        'Aditya Birla Group reported Q3 FY26 consolidated revenue of INR 38,420 Crore (+11.4% YoY) with Net Debt-to-EBITDA at 1.82x against a 2.50x board covenant ceiling [Page 1]. Financial Services (ABCL) led segment EBITDA margins at 22.7%, followed by Cement & Building Materials at 19.4% [Page 1]. On ESG compliance, Scope 3 upstream supplier assurance covers 82.0% of Tier-2 logistics vendors, leaving an 18% assurance gap ahead of the SEBI BRSR Core deadline [Page 2], alongside INR 614 Crore in disputed tax/environmental contingent liabilities [Page 3].',
      citations: [
        {
          page: 1,
          section: 'Consolidated Financial Highlights',
          quote: 'Net Debt-to-EBITDA stood at 1.82x, comfortably below the internal board covenant ceiling of 2.50x.',
          entailment_score: 0.99
        },
        {
          page: 2,
          section: 'SEBI BRSR Core ESG Audit',
          quote: 'third-party assurance for Scope 3 upstream logistics emissions remains pending for 18% of regional Tier-2 suppliers',
          entailment_score: 0.97
        }
      ],
      risk_flags: [
        {
          severity: 'HIGH',
          title: 'SEBI BRSR Core Scope 3 Assurance Gap (18%)',
          page: 2,
          clause_excerpt: 'pending for 18% of regional Tier-2 suppliers, creating a potential SEBI BRSR Core disclosure gap',
          remediation: 'Accelerate EY limited-assurance verification for top 50 Tier-2 logistics suppliers prior to Q4 close.'
        },
        {
          severity: 'LOW',
          title: 'Indirect Tax & Cess Contingent Liabilities',
          page: 3,
          clause_excerpt: 'disputed indirect tax and environmental cess assessments total INR 614 Crore',
          remediation: 'Maintain quarterly legal provisioning review in Audit Committee disclosures.'
        }
      ],
      telemetry: {
        prompt_tokens: 1290,
        completion_tokens: 294,
        total_tokens: 1584,
        estimated_cost_usd: 0.00037,
        retrieval_latency_ms: 24.1,
        generation_latency_ms: 580.5,
        grounding_confidence: 0.98
      }
    };
  };

  const handleRunAudit = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setIsLoading(true);
    setStatusMsg('');

    try {
      let result;
      if (useBackendApi && uploadedDocId) {
        const res = await fetch(`${API_BASE_URL}/api/v1/audit/query`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            doc_id: uploadedDocId,
            query,
            semantic_weight: semanticWeight,
            top_k: 6,
            use_reranker: true
          })
        });
        if (!res.ok) throw new Error(await res.text());
        result = await res.json();
      } else {
        await new Promise((r) => setTimeout(r, 450));
        result = runSimulatedAudit();
      }

      setAuditResult(result);
      setAuditHistory((prev) => [{ query, ...result.telemetry, timestamp: new Date().toLocaleTimeString() }, ...prev]);
      if (result.citations?.[0]) {
        setActivePage(result.citations[0].page);
        setHighlightedQuote(result.citations[0].quote);
      }
    } catch (err) {
      setStatusMsg(`Audit error: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const jumpToCitation = (page, quote) => {
    setActivePage(page);
    setHighlightedQuote(quote);
  };

  const pageContent = useMemo(() => {
    return currentDoc.pages.find((p) => p.page === activePage) || currentDoc.pages[0];
  }, [currentDoc, activePage]);

  const totalTelemetry = useMemo(() => {
    return auditHistory.reduce(
      (acc, item) => ({
        queries: acc.queries + 1,
        tokens: acc.tokens + item.total_tokens,
        cost: acc.cost + item.estimated_cost_usd
      }),
      { queries: 0, tokens: 0, cost: 0 }
    );
  }, [auditHistory]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-indigo-600/20 border border-indigo-500/40 text-indigo-400">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-semibold text-base tracking-tight text-white">
              LedgerLight — Enterprise Compliance & Contract Auditor
            </h1>
            <p className="text-xs text-slate-400">
              Multi-Modal Table RAG • Qdrant Hybrid RRF • NLI Citation Grounding
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setUseBackendApi(!useBackendApi)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
              useBackendApi
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            {useBackendApi ? `FastAPI Connected (${API_BASE_URL})` : 'Demo Mode (Client Sandbox)'}
          </button>

          <label className="cursor-pointer flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white transition">
            <Upload className="w-3.5 h-3.5" />
            Upload PDF
            <input type="file" accept=".pdf" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      </header>

      {statusMsg && (
        <div className="bg-indigo-950/70 border-b border-indigo-800/60 px-6 py-2 text-xs text-indigo-200 flex items-center justify-between">
          <span>{statusMsg}</span>
          <button onClick={() => setStatusMsg('')} className="text-indigo-400 hover:text-white">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Split Workspace */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-0">
        {/* Left Pane: Document & Table Viewer */}
        <section className="lg:col-span-5 border-r border-slate-800 flex flex-col bg-slate-900/40">
          <div className="p-4 border-b border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Active Corpus
              </span>
              {uploadedFileName && (
                <span className="text-xs text-emerald-400 truncate max-w-[200px]">
                  Uploaded: {uploadedFileName}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleSelectDoc('deloitte_msa')}
                className={`p-2.5 rounded-lg border text-left transition ${
                  selectedDocKey === 'deloitte_msa'
                    ? 'bg-indigo-600/20 border-indigo-500 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-semibold truncate">Deloitte MSA 2026</div>
                <div className="text-[11px] text-slate-400 mt-0.5">4 Pages • 2 Tables</div>
              </button>
              <button
                onClick={() => handleSelectDoc('aditya_birla_esg')}
                className={`p-2.5 rounded-lg border text-left transition ${
                  selectedDocKey === 'aditya_birla_esg'
                    ? 'bg-indigo-600/20 border-indigo-500 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-semibold truncate">Aditya Birla Q3 BRSR</div>
                <div className="text-[11px] text-slate-400 mt-0.5">3 Pages • 2 Tables</div>
              </button>
            </div>

            {/* Page Navigation Pills */}
            <div className="flex items-center gap-1.5 pt-1">
              <span className="text-xs text-slate-500 mr-1">Pages:</span>
              {currentDoc.pages.map((p) => (
                <button
                  key={p.page}
                  onClick={() => setActivePage(p.page)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition ${
                    activePage === p.page
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  P.{p.page}
                </button>
              ))}
            </div>
          </div>

          {/* Rendered Page + Extracted Table */}
          <div className="p-5 space-y-4 overflow-y-auto flex-1">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-indigo-300">{pageContent.section}</h2>
              <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                Page {pageContent.page} of {currentDoc.totalPages}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-sm leading-relaxed text-slate-200">
              {pageContent.text}
            </div>

            {highlightedQuote && (
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/40 text-xs text-amber-200">
                <div className="font-semibold text-amber-300 mb-1">Verified Citation Match (Page {activePage}):</div>
                “{highlightedQuote}”
              </div>
            )}

            {pageContent.table && (
              <div className="rounded-xl border border-slate-800 overflow-hidden bg-slate-900/80">
                <div className="px-3 py-2 bg-slate-800/80 border-b border-slate-700 flex items-center gap-2 text-xs font-medium text-slate-300">
                  <Layers className="w-3.5 h-3.5 text-indigo-400" />
                  Extracted Multi-Modal Table (Page {pageContent.page})
                </div>
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                    <tr>
                      {pageContent.table.headers.map((h, i) => (
                        <th key={i} className="px-3 py-2 font-medium">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {pageContent.table.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-800/40">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-3 py-2 text-slate-200">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* Right Pane: Hybrid Search Controls, AI Auditor & FinOps Telemetry */}
        <section className="lg:col-span-7 flex flex-col bg-slate-950">
          {/* Hybrid Search & Query Bar */}
          <div className="p-5 border-b border-slate-800 space-y-4 bg-slate-900/30">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                <Sliders className="w-4 h-4 text-indigo-400" />
                <span>Hybrid RRF Weight:</span>
                <span className="text-indigo-300 font-semibold">
                  {Math.round(semanticWeight * 100)}% Dense Semantic
                </span>
                <span className="text-slate-500">/</span>
                <span className="text-emerald-300 font-semibold">
                  {Math.round((1 - semanticWeight) * 100)}% BM25 Keyword
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={semanticWeight}
                onChange={(e) => setSemanticWeight(parseFloat(e.target.value))}
                className="w-44 accent-indigo-500"
              />
            </div>

            <form onSubmit={handleRunAudit} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ask a compliance, financial covenant, or contract risk question..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-medium text-white flex items-center gap-2 transition"
              >
                <Sparkles className="w-4 h-4" />
                {isLoading ? 'Auditing...' : 'Run Audit'}
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {PRESET_QUERIES[selectedDocKey].map((pq, idx) => (
                <button
                  key={idx}
                  onClick={() => setQuery(pq)}
                  className="text-xs px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-400 hover:text-indigo-300 hover:border-indigo-500/40 transition"
                >
                  {pq}
                </button>
              ))}
            </div>
          </div>

          {/* Sub-Tabs */}
          <div className="flex border-b border-slate-800 px-5 gap-6 text-xs font-medium">
            <button
              onClick={() => setActiveTab('audit')}
              className={`py-3 border-b-2 transition ${
                activeTab === 'audit'
                  ? 'border-indigo-500 text-indigo-300'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              Compliance Findings & Citations
            </button>
            <button
              onClick={() => setActiveTab('finops')}
              className={`py-3 border-b-2 transition flex items-center gap-1.5 ${
                activeTab === 'finops'
                  ? 'border-indigo-500 text-indigo-300'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              FinOps & Token Telemetry ({auditHistory.length})
            </button>
          </div>

          {/* Tab Body */}
          <div className="p-5 flex-1 overflow-y-auto space-y-5">
            {activeTab === 'audit' ? (
              auditResult ? (
                <>
                  {/* Grounded Answer */}
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                        Verified Audit Synthesis
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        <CheckCircle2 className="w-3 h-3" />
                        NLI Grounding: {(auditResult.telemetry.grounding_confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-200">{auditResult.answer}</p>
                  </div>

                  {/* Automated Risk Flags */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Automated Risk Flags ({auditResult.risk_flags.length})
                    </h3>
                    {auditResult.risk_flags.map((flag, i) => (
                      <div
                        key={i}
                        onClick={() => jumpToCitation(flag.page, flag.clause_excerpt)}
                        className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 cursor-pointer transition space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                flag.severity === 'HIGH'
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                  : flag.severity === 'MEDIUM'
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                  : 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                              }`}
                            >
                              {flag.severity}
                            </span>
                            <span className="text-sm font-medium text-white">{flag.title}</span>
                          </div>
                          <span className="text-xs text-indigo-400 flex items-center gap-1">
                            Page {flag.page} <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">
                          <span className="text-slate-300 font-medium">Remediation:</span> {flag.remediation}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Clickable Page Citations */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Page-Exact Evidence Citations
                    </h3>
                    {auditResult.citations.map((cit, idx) => (
                      <button
                        key={idx}
                        onClick={() => jumpToCitation(cit.page, cit.quote)}
                        className="w-full text-left p-3 rounded-lg bg-slate-900/70 border border-slate-800 hover:border-indigo-500/50 transition flex items-start justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-medium text-indigo-300">
                            [Page {cit.page}] {cit.section}
                          </div>
                          <div className="text-xs text-slate-400 mt-1">“{cit.quote}”</div>
                        </div>
                        <span className="text-[11px] text-emerald-400 whitespace-nowrap">
                          Entailment {(cit.entailment_score * 100).toFixed(0)}%
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="h-64 rounded-xl border border-dashed border-slate-800 flex flex-col items-center justify-center text-center p-6">
                  <FileText className="w-8 h-8 text-slate-600 mb-2" />
                  <p className="text-sm text-slate-300 font-medium">Ready to Audit Document</p>
                  <p className="text-xs text-slate-500 max-w-md mt-1">
                    Click “Run Audit” to execute Hybrid Search (Dense + BM25 RRF), extract cited page excerpts, and flag legal or ESG compliance risks.
                  </p>
                </div>
              )
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-xs text-slate-400">Total Queries</div>
                    <div className="text-lg font-semibold text-white mt-1">{totalTelemetry.queries}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-xs text-slate-400">Total Tokens</div>
                    <div className="text-lg font-semibold text-indigo-300 mt-1">
                      {totalTelemetry.tokens.toLocaleString()}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-xs text-slate-400">Cumulative Cost</div>
                    <div className="text-lg font-semibold text-emerald-300 mt-1">
                      ${totalTelemetry.cost.toFixed(6)}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="px-3 py-2">Time</th>
                        <th className="px-3 py-2">Tokens</th>
                        <th className="px-3 py-2">Retrieval</th>
                        <th className="px-3 py-2">Cost (USD)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {auditHistory.map((h, idx) => (
                        <tr key={idx} className="bg-slate-950">
                          <td className="px-3 py-2 text-slate-300">{h.timestamp}</td>
                          <td className="px-3 py-2 text-slate-300">{h.total_tokens}</td>
                          <td className="px-3 py-2 text-indigo-300">{h.retrieval_latency_ms} ms</td>
                          <td className="px-3 py-2 text-emerald-300">${h.estimated_cost_usd.toFixed(6)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
