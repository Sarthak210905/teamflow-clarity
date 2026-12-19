import { useState } from 'react';
import { AlertTriangle, FileText, Folder, Plus, ShieldCheck } from 'lucide-react';
import { DocStatusBadge } from '../components/StatusBadge';
import { useTeamFlow } from '../context/TeamFlowContext';
import type {
  ConceptualFolder,
  DocumentStatus,
  SafetyCheckStatus,
} from '../types/teamflow';

const FOLDERS: ConceptualFolder[] = ['raw', 'text', 'clean', 'annotated', 'logs'];
const DOC_STATUSES: DocumentStatus[] = [
  'Collected',
  'Extracted',
  'Ready for Cleaning',
  'Cleaned',
  'De-identified',
  'Annotated',
  'Approved',
];

export function DocumentsPage() {
  const { state, currentUser, actions } = useTeamFlow();
  const [folderFilter, setFolderFilter] = useState<ConceptualFolder | 'All'>('All');
  const [showForm, setShowForm] = useState(false);

  const [docCode, setDocCode] = useState('');
  const [title, setTitle] = useState('');
  const [sourceOrg, setSourceOrg] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [pubDate, setPubDate] = useState('');
  const [docType, setDocType] = useState('Incident Report');
  const [extractedSection, setExtractedSection] = useState('');
  const [wordCount, setWordCount] = useState(0);
  const [isSynthetic, setIsSynthetic] = useState(false);
  const [reuseNote, setReuseNote] = useState('');
  const [folder, setFolder] = useState<ConceptualFolder>('raw');
  const [error, setError] = useState('');

  if (!currentUser) return null;

  const profileMap = new Map(state.profiles.map((p) => [p.id, p]));

  // Synthetic text must NEVER count toward the 15,000-word real corpus target
  const realDocs = state.documentRecords.filter((d) => !d.is_synthetic);
  const realWordTotal = realDocs.reduce((sum, d) => sum + d.word_count, 0);
  const approvedRealWords = realDocs
    .filter((d) => d.status === 'Approved')
    .reduce((sum, d) => sum + d.word_count, 0);
  const corpusPct = Math.min(100, Math.round((approvedRealWords / 15000) * 100));

  const criticalSafetyDocs = state.documentRecords.filter(
    (d) => d.safety_check_status === 'Critical Error'
  );

  const visibleDocs = state.documentRecords.filter(
    (d) => folderFilter === 'All' || d.folder === folderFilter
  );

  async function handleAddDoc(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!docCode.trim() || !title.trim() || !sourceOrg.trim()) {
      setError('Document ID (SOURCE-YEAR-NUMBER), Title, and Source Organization are required.');
      return;
    }
    try {
      await actions.createDocument({
        doc_code: docCode.trim().toUpperCase(),
        title: title.trim(),
        source_org: sourceOrg.trim(),
        source_url: sourceUrl.trim(),
        publication_date: pubDate || null,
        document_type: docType,
        extracted_section: extractedSection.trim(),
        word_count: Number(wordCount) || 0,
        is_synthetic: isSynthetic,
        reuse_permission_note: reuseNote.trim(),
        collected_by: currentUser!.id,
        checked_by: null,
        status: 'Collected',
        folder,
        safety_check_status: 'Pending',
        safety_notes: '',
      });
      setDocCode('');
      setTitle('');
      setSourceOrg('');
      setSourceUrl('');
      setWordCount(0);
      setIsSynthetic(false);
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log document.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Dataset &amp; Safety Management
          </h1>
          <p className="text-sm text-slate-500">
            15,000-word real corpus tracker (`SOURCE-YEAR-NUMBER`) and technical safety
            validation log.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
        >
          <Plus className="h-3.5 w-3.5" />
          Log Document
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Real Candidate Words Logged</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
            {realWordTotal.toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Target: ~20,000 candidate / 15,000 approved (synthetic excluded)
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Approved Real Corpus</span>
            <span className="font-semibold text-slate-900">{corpusPct}%</span>
          </div>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-700">
            {approvedRealWords.toLocaleString()} / 15,000
          </p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-600"
              style={{ width: `${corpusPct}%` }}
            />
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Safety-Critical Error Flags</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-rose-700">
            {criticalSafetyDocs.length}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Numbers, units, chemical/equipment IDs, negations require human review.
          </p>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleAddDoc}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 className="text-sm font-semibold text-slate-900">
            Log New Safety Document
          </h2>
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={docCode}
              onChange={(e) => setDocCode(e.target.value)}
              placeholder="Document ID (e.g. CSB-2025-001)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Exact Title"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={sourceOrg}
              onChange={(e) => setSourceOrg(e.target.value)}
              placeholder="Source Organisation (e.g. US CSB)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="Original Source URL"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="date"
              value={pubDate}
              onChange={(e) => setPubDate(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              placeholder="Document Type"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={extractedSection}
              onChange={(e) => setExtractedSection(e.target.value)}
              placeholder="Extracted Section"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="number"
              min={0}
              value={wordCount}
              onChange={(e) => setWordCount(Number(e.target.value))}
              placeholder="Word Count"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <select
              value={folder}
              onChange={(e) => setFolder(e.target.value as ConceptualFolder)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              {FOLDERS.map((f) => (
                <option key={f} value={f}>
                  Folder: {f}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={reuseNote}
              onChange={(e) => setReuseNote(e.target.value)}
              placeholder="Reuse permission note (must never upload confidential partner docs publicly)"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={isSynthetic}
                onChange={(e) => setIsSynthetic(e.target.checked)}
              />
              Synthetic test text (excluded from 15k corpus)
            </label>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              Save Document
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFolderFilter('All')}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
            folderFilter === 'All'
              ? 'border-blue-600 bg-blue-50 text-blue-700'
              : 'border-slate-200 bg-white text-slate-600'
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          All ({state.documentRecords.length})
        </button>
        {FOLDERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFolderFilter(f)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
              folderFilter === f
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            <Folder className="h-3.5 w-3.5" />
            {f}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 font-medium text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Doc ID</th>
                <th className="px-4 py-3">Title &amp; Source</th>
                <th className="px-4 py-3">Folder</th>
                <th className="px-4 py-3">Words</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Safety Check</th>
                <th className="px-4 py-3">Collected By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleDocs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No document records in this folder yet.
                  </td>
                </tr>
              ) : (
                visibleDocs.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                      {d.doc_code}
                      {d.is_synthetic && (
                        <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 font-sans text-[10px] text-slate-600">
                          Synthetic
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{d.title}</p>
                      <p className="text-[11px] text-slate-500">{d.source_org}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600">{d.folder}</td>
                    <td className="px-4 py-3 tabular-nums text-slate-700">
                      {d.word_count.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={d.status}
                        onChange={(e) =>
                          void actions.updateDocument(d.id, {
                            status: e.target.value as DocumentStatus,
                            checked_by: currentUser.id,
                          })
                        }
                        className="rounded border border-slate-200 px-2 py-1 text-xs"
                      >
                        {DOC_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <div className="mt-1">
                        <DocStatusBadge status={d.status} />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={d.safety_check_status}
                        onChange={(e) =>
                          void actions.updateDocument(d.id, {
                            safety_check_status: e.target.value as SafetyCheckStatus,
                          })
                        }
                        className="rounded border border-slate-200 px-2 py-1 text-xs"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Verified">Verified</option>
                        <option value="Critical Error">Critical Error</option>
                      </select>
                      <div className="mt-1 flex items-center gap-1 text-[11px]">
                        {d.safety_check_status === 'Critical Error' ? (
                          <span className="inline-flex items-center gap-1 font-medium text-rose-700">
                            <AlertTriangle className="h-3 w-3" /> Human Review Required
                          </span>
                        ) : d.safety_check_status === 'Verified' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <ShieldCheck className="h-3 w-3" /> Preserved
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {d.collected_by
                        ? profileMap.get(d.collected_by)?.full_name ?? '—'
                        : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
