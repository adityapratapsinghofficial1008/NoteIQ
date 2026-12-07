import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { UploadCloud, FileText, Sparkles, X } from 'lucide-react';
import FormField from '../components/FormField';
import { Spinner } from '../components/Spinner';
import { testsApi, getErrorMessage } from '../services/api';

const TYPES = [
  { id: 'SCQ', name: 'Single correct', desc: 'One right option out of four.' },
  { id: 'MCQ', name: 'Multiple correct', desc: 'Two or more right options.' },
  { id: 'NAT', name: 'Numerical', desc: 'Answer as a number with tolerance.' },
];
const COUNTS = [5, 10, 15, 20, 25, 30];
const ACCEPT = '.pdf,.ppt,.pptx,.doc,.docx';

function makeIdempotencyKey() {
  if (crypto?.randomUUID) return crypto.randomUUID().replace(/-/g, '').slice(0, 24);
  return `${Date.now()}${Math.random().toString(16).slice(2)}`.slice(0, 24);
}

export default function CreateTest() {
  const navigate = useNavigate();
  const [testName, setTestName] = useState('');
  const [questionCount, setQuestionCount] = useState(10);
  const [questionTypes, setQuestionTypes] = useState(['SCQ', 'MCQ']);
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(makeIdempotencyKey);

  const fileLabel = useMemo(() => file ? `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)` : null, [file]);

  const toggleType = (type) => {
    setQuestionTypes((prev) => prev.includes(type) ? (prev.length === 1 ? prev : prev.filter((t) => t !== type)) : [...prev, type]);
  };

  const pickFile = (selected) => {
    if (!selected) return;
    const ext = selected.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'ppt', 'pptx', 'doc', 'docx'].includes(ext)) {
      toast.error('Upload a PDF, PPT, PPTX, DOC, or DOCX file.');
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      toast.error('File is too large. Maximum size is 10 MB.');
      return;
    }
    setFile(selected);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (testName.trim().length < 3) return toast.error('Test name must be at least 3 characters.');
    if (!file) return toast.error('Please select a document to upload.');
    if (questionTypes.length === 0) return toast.error('Select at least one question type.');

    const formData = new FormData();
    formData.append('document', file);
    formData.append('testName', testName.trim());
    formData.append('questionCount', String(questionCount));
    formData.append('questionTypes', JSON.stringify(questionTypes));
    formData.append('idempotencyKey', idempotencyKey);

    setLoading(true);
    try {
      const { data } = await testsApi.generate(formData);
      toast.success(data.message || 'Test generated.');
      navigate(`/tests/${data.data.test.id}/attempt`);
    } catch (error) {
      setIdempotencyKey(makeIdempotencyKey());
      toast.error(getErrorMessage(error, 'Could not generate the test.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <div className="eyebrow">Create test</div>
        <h1 className="mt-2 font-display text-4xl font-bold text-ink">Turn notes into practice</h1>
        <p className="mt-2 text-sm text-ink-muted">Upload a study document. We’ll generate questions on the backend and keep answer keys hidden until submission.</p>
      </div>

      <form onSubmit={submit} className="card space-y-7 p-6 sm:p-8">
        <FormField label="Test name" htmlFor="testName" hint="Give this test a clear name you’ll recognize later.">
          <input id="testName" className="input" value={testName} onChange={(e) => setTestName(e.target.value)} placeholder="e.g. Photosynthesis Chapter 5" maxLength={120} />
        </FormField>

        <FormField label="Study document" hint="PDF, PPT, PPTX, DOC, or DOCX. Max 10 MB.">
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files?.[0]); }}
            className={`rounded-2xl border-2 border-dashed p-8 text-center transition ${dragging ? 'border-olive-600 bg-olive-50' : 'border-paper-400 bg-paper-100'}`}
          >
            {file ? (
              <div className="flex items-center justify-center gap-3 text-sm">
                <FileText size={20} className="text-olive-700" />
                <span className="font-medium text-ink">{fileLabel}</span>
                <button type="button" onClick={() => setFile(null)} className="rounded-lg p-1 text-ink-muted hover:bg-paper-200 hover:text-danger-600"><X size={16} /></button>
              </div>
            ) : (
              <>
                <UploadCloud size={28} className="mx-auto text-olive-700" />
                <p className="mt-3 text-sm font-semibold text-ink">Drag and drop your file here</p>
                <p className="mt-1 text-xs text-ink-muted">or choose a file from your device</p>
              </>
            )}
            <label className="btn-secondary mt-5 cursor-pointer px-4 py-2.5">
              <input type="file" accept={ACCEPT} className="hidden" onChange={(e) => pickFile(e.target.files?.[0])} />
              {file ? 'Replace file' : 'Choose file'}
            </label>
          </div>
        </FormField>

        <div className="grid gap-6 sm:grid-cols-2">
          <FormField label="Number of questions">
            <div className="grid grid-cols-3 gap-2">
              {COUNTS.map((count) => (
                <button key={count} type="button" onClick={() => setQuestionCount(count)}
                  className={`rounded-xl border-2 px-3 py-2.5 text-sm font-semibold transition ${questionCount === count ? 'border-olive-600 bg-olive-600 text-paper-50' : 'border-paper-400 bg-paper-50 text-ink hover:bg-paper-200'}`}>
                  {count}
                </button>
              ))}
            </div>
          </FormField>

          <FormField label="Question types" hint="Select at least one.">
            <div className="space-y-2">
              {TYPES.map((type) => {
                const active = questionTypes.includes(type.id);
                return (
                  <button key={type.id} type="button" onClick={() => toggleType(type.id)}
                    className={`flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3 text-left transition ${active ? 'border-olive-600 bg-olive-50' : 'border-paper-400 bg-paper-50 hover:bg-paper-100'}`}>
                    <span className={`mt-0.5 grid h-5 w-5 place-items-center rounded-md border-2 text-[10px] font-bold ${active ? 'border-olive-600 bg-olive-600 text-paper-50' : 'border-paper-400 text-transparent'}`}>✓</span>
                    <span>
                      <span className="block text-sm font-semibold text-ink">{type.id} <span className="font-normal text-ink-muted">— {type.name}</span></span>
                      <span className="block text-xs text-ink-muted">{type.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </FormField>
        </div>

        <div className="flex flex-col gap-3 border-t border-paper-300 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-ink-muted">Generation can take a little while depending on document size and AI provider.</p>
          <button type="submit" disabled={loading} className="btn-primary sm:w-auto">
            {loading ? <Spinner size={16} /> : <Sparkles size={16} />} {loading ? 'Generating…' : 'Generate test'}
          </button>
        </div>
      </form>
    </div>
  );
}
