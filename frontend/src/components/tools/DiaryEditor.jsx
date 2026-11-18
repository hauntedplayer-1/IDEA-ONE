import usePendingChanges from '../../hooks/usePendingChanges';
import { confirmLeavingEdits } from '../../lib/pendingChanges';
import DateField from './DateField';
import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { useApi } from '../../hooks/useApi';
import { diaryApi } from '../../lib/api';
import { buildDiaryPayload } from '../../lib/payloads';
import Icon from '../layout/Icon';
import { Spinner, ErrorBanner, EmptyState, Field, Input, Textarea, Select, Btn, Card } from './ui';

const MOODS = { '😊': 'Content', '😐': 'Neutral', '😔': 'Low', '🤩': 'Excited', '😤': 'Frustrated', '😴': 'Tired', '🤒': 'Unwell' };
const formatDate = (date) => new Date(`${date.slice(0, 10)}T00:00:00`)
  .toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

function EditorPane({ date, existing, onSaved }) {
  const [form, setForm] = useState(() => ({
    title: existing?.title || '',
    content: existing?.content || '',
    mood: existing?.mood || '😊',
    tags: (existing?.tags || []).join(', '),
  }));
  const [preview, setPreview] = useState(false);
  const [status, setStatus] = useState(existing?.date ? 'Saved' : '');
  const [error, setError] = useState('');
  const saveTimer = useRef(null);
  const revision = useRef(0);
  const queue = useRef(Promise.resolve());
  const mounted=useRef(true);
  usePendingChanges(status==='Changes pending'||status==='Saving…');
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;clearTimeout(saveTimer.current);};},[]);

  const save = (draft, version) => {
    clearTimeout(saveTimer.current);
    setStatus('Saving…');
    setError('');
    queue.current = queue.current.then(async () => {
      if(!mounted.current)return;
      try {
        await diaryApi.saveByDate(date, buildDiaryPayload(draft));
        if (mounted.current && revision.current === version) setStatus('Saved');
        if(mounted.current)onSaved();
      } catch (err) {
        if (mounted.current && revision.current === version) {
          setStatus('Changes pending');
          setError(err.message);
        }
      }
    });
  };

  const change = (field, value) => {
    const next = { ...form, [field]: value };
    const version = ++revision.current;
    setForm(next);
    setStatus('Changes pending');
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => save(next, version), 2000);
  };

  return (
    <Card className="journal-editor">
      <div className="journal-heading">
        <div><p className="eyebrow">Daily entry</p><h2>{formatDate(date)}</h2></div>
        <div className="toolbar-fields">
          <Btn variant="ghost" aria-pressed={preview} onClick={() => setPreview((value) => !value)}>{preview ? 'Edit entry' : 'Preview'}</Btn>
          <Btn onClick={() => save(form, revision.current)} disabled={status === 'Saving…'}><Icon name="check" size={16} /> Save entry</Btn>
        </div>
      </div>

      <div className="journal-fields">
        <Field label="Entry title"><Input value={form.title} onChange={(event) => change('title', event.target.value)} /></Field>
        <Field label="Mood">
          <Select value={form.mood} onChange={(event) => change('mood', event.target.value)}>
            {Object.entries(MOODS).map(([emoji, label]) => <option key={emoji} value={emoji}>{emoji} {label}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Tags (comma separated)"><Input value={form.tags} onChange={(event) => change('tags', event.target.value)} /></Field>
      {preview ? (
        <div className="markdown journal-writing" aria-label="Entry preview">
          <ReactMarkdown>{form.content || '*Your reflection will appear here as you write.*'}</ReactMarkdown>
        </div>
      ) : (
        <Field label="Reflection">
          <Textarea id="diary-writing" className="journal-writing" rows={9} value={form.content} onChange={(event) => change('content', event.target.value)}
            placeholder="What did you learn today? Markdown is welcome." />
        </Field>
      )}
      <div className="journal-footer">
        <span role="status">{status}</span>
        <span>{form.content.trim().split(/\s+/).filter(Boolean).length} words</span>
      </div>
      {error && <p className="error-text" role="alert">{error}</p>}
    </Card>
  );
}

function DailyEntry({ date, onSaved }) {
  const { data, loading, error, refetch } = useApi(() => diaryApi.getByDate(date), [date]);
  if (loading) return <Spinner />;
  if (error) return <ErrorBanner message={error} onRetry={refetch} />;
  return <EditorPane date={date} existing={data} onSaved={onSaved} />;
}

export default function DiaryEditor() {
  const [date, setDate] = useState(() => new Date().toLocaleDateString('sv-SE'));
  const { data: entries, loading, error, refetch } = useApi(diaryApi.getEntries);

  return (
    <div className="journal-grid">
      <Card className="journal-list">
        <h2>Entries</h2>
        <Field label="Entry date">
          <DateField value={date} onChange={async event => { const next=event.target.value; if(next && await confirmLeavingEdits())setDate(next); }} />
        </Field>
        {loading && !entries && <Spinner />}
        {error && <ErrorBanner message={error} onRetry={refetch} />}
        {!loading && !error && !entries?.length && (
          <EmptyState icon="journal" title="A fresh page" subtitle="Start with a sentence about today."
            action={<Btn variant="ghost" onClick={() => {
              const writing = document.getElementById('diary-writing');
              if (writing) writing.focus();
              else setDate(new Date().toLocaleDateString('sv-SE'));
            }}>Start writing</Btn>} />
        )}
        <ul className="entry-list">
          {entries?.map((entry) => {
            const key = entry.date.slice(0, 10);
            return (
              <li key={entry._id}>
                <button type="button" className="entry-item" aria-current={date === key ? 'date' : undefined} onClick={async () => {if(await confirmLeavingEdits())setDate(key);}}>
                  <span aria-label={MOODS[entry.mood]}>{entry.mood}</span>
                  <span><strong>{entry.title || 'Untitled entry'}</strong><small>{formatDate(key)} · {entry.wordCount} words</small></span>
                </button>
              </li>
            );
          })}
        </ul>
      </Card>
      <DailyEntry key={date} date={date} onSaved={refetch} />
    </div>
  );
}
