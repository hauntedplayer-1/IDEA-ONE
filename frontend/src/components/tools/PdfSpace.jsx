import { Select } from './ui';
import SmoothTextarea from './SmoothTextarea';
import Checkbox from './Checkbox';
import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { aiApi, documentApi } from '../../lib/api';
import { useApi } from '../../hooks/useApi';
import Icon from '../layout/Icon';
import { Btn, Card, Field } from './ui';

const MAX_FILE_MB = 15;
const FILE_TYPES = {
  'application/pdf': 'PDF',
  'image/png': 'PNG',
  'image/jpeg': 'JPEG',
  'image/webp': 'WebP',
  'image/gif': 'GIF',
};

const QUICK_ACTIONS = [
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'mind-map', label: 'Mind map' },
  { id: 'roadmap', label: 'Study roadmap' },
  { id: 'summary', label: 'Summary' },
  { id: 'exam_prep', label: 'Exam prep' },
];

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ mimeType: file.type, data: reader.result.split(',')[1] });
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function DocumentPanel({ documentFile, error, onLoad, onClear, uploads, onReopen, onRemoveUpload }) {
  const [dragging, setDragging] = useState(false);
  const input = useRef(null);
  const choose = () => input.current?.click();

  return (
    <Card className="pdf-panel">
      <header className="pdf-panel-heading">
        <span className="metric-icon tone-coffee"><Icon name="file" size={19} /></span>
        <div><h2>Document</h2><p>Read at your own pace</p></div>
      </header>
      <input type="file" ref={input} hidden accept={Object.keys(FILE_TYPES).join(',')}
        onChange={(event) => {
          const file = event.target.files[0];
          if (file) onLoad(file);
          event.target.value = '';
        }} />
      {documentFile ? (
        <div className="document-loaded">
          <div className="document-caption">
            <div className="min-w-0">
              <strong>{documentFile.file.name}</strong>
              <p>{FILE_TYPES[documentFile.file.type]} · {formatBytes(documentFile.file.size)}
                {documentFile.data ? ' · Ready to attach' : !error && ' · Preparing attachment…'}</p>
            </div>
            <Btn variant="ghost" onClick={() => { onClear(); requestAnimationFrame(() => input.current?.nextElementSibling?.querySelector('button')?.focus()); }}>Remove</Btn>
          </div>
          <div className="document-preview">
            {documentFile.file.type === 'application/pdf'
              ? <iframe src={documentFile.url} title={`Preview of ${documentFile.file.name}`} />
              : <img src={documentFile.url} alt={documentFile.file.name} />}
          </div>
        </div>
      ) : (
        <div className={`document-drop ${dragging ? 'is-dragging' : ''}`}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer.files[0];
            if (file) onLoad(file);
          }}>
          <span className="empty-icon"><Icon name="file" size={25} /></span>
          <h3>{dragging ? 'Drop to open' : 'Bring something to read'}</h3>
          <p>Open a textbook, lecture handout, or image to study alongside ARIA.</p>
          <Btn onClick={choose}><Icon name="plus" size={16} /> Choose file</Btn>
          <small>PDF, PNG, JPEG, WebP, GIF · up to {MAX_FILE_MB} MB</small>
        </div>
      )}
      {uploads?.length > 0 && <details className="document-library"><summary>Recent uploads · available for 24 hours</summary>{uploads.map(upload => <div key={upload.id}><span>{upload.name} · {upload.pageCount} page(s)</span><Btn variant="ghost" onClick={() => onReopen(upload)}>Open</Btn><Btn variant="ghost" onClick={() => onRemoveUpload(upload.id)}>Delete</Btn></div>)}</details>}
      {error && <p className="error-text pdf-error" role="alert">{error}</p>}
    </Card>
  );
}

function ChatMessage({ message, onOpen }) {
  return (
    <div className={`chat-message chat-${message.role}`}>
      <p className="eyebrow">{message.role === 'user' ? 'You' : 'Aria'}</p>
      <div className="markdown">
        {message.role === 'user' ? <p className="whitespace-pre-wrap">{message.text}</p> : <ReactMarkdown>{message.text}</ReactMarkdown>}
      </div>
      {message.hasFile && <p className="metric-detail mt-2">Document attached</p>}
      {message.artifact && <button type="button" className="btn btn-ghost mt-2" onClick={() => onOpen(message.artifact.kind, message.artifact.id)}>{message.artifact.label}</button>}
    </div>
  );
}

function ChatPanel({ documentFile, apiReady, attachedId, setAttachedId, onNavigate }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const log = useRef(null);
  const messageId = useRef(0);
  const requestPending = useRef(false);
  const retryRequest = useRef(null);
  const cancel = useRef(null);
  const [progress, setProgress] = useState('');
  const {data: jobs, refetch: refreshJobs} = useApi(aiApi.jobs);
  useEffect(() => () => cancel.current?.abort(), []);
  const [cardMode, setCardMode] = useState('formula');
  const [sourceMode, setSourceMode] = useState('document');
  const [pageSelection, setPageSelection] = useState(null);
  const pageRange = pageSelection && documentFile && pageSelection.id === documentFile.id ? pageSelection.range : '';
  const setPageRange = (range) => setPageSelection({id:documentFile?.id,range});
  const [canRetry, setCanRetry] = useState(false);

  useEffect(() => {
    if (messages.length && log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, loading]);

  const send = async (action, retry = null) => {
    const text = retry?.text || (action ? action.label : input.trim());
    if (!text || !apiReady || requestPending.current) return;
    requestPending.current = true;
    cancel.current = new AbortController();
    const fileData = retry ? retry.fileData : attachedId === documentFile?.id && documentFile?.data ? {...documentFile.data, pages:pageRange} : null;
    const generationFile = retry ? retry.generationFile : sourceMode === 'document' && documentFile?.data ? {...documentFile.data,pages:pageRange} : null;
    const requestId = retry?.requestId || crypto.randomUUID();
    const history = retry?.history || messages.map(({ role, text }) => ({ role, text }));
    retryRequest.current = { action, text, fileData, generationFile, history, requestId, cardMode:retry?.cardMode || cardMode };
    setCanRetry(false);
    const user = { id: ++messageId.current, role: 'user', text, hasFile: Boolean(fileData) };
    if (!retry) setMessages((current) => [...current, user]);
    setError('');
    if (!action) setInput('');
    setLoading(true);
    if (fileData) setAttachedId(null);

    try {
      const context = history.map((message) => message.text).join('\n') || 'the loaded document';
      const options={onProgress:setProgress,signal:cancel.current.signal};
      let plan=retry?.plan || null;
      let response;
      if(!plan && ['flashcards','mind-map'].includes(action?.id)) {
        plan={kind:action.id==='flashcards'?'flashcard-deck':'mind-map',prompt:text+'\nContext: '+context,source:generationFile?'document':'topic',cardMode:retry?.cardMode || cardMode};
      }
      if(!plan && !action) {
        response=await aiApi.chat(text,history,fileData,{generationSource:generationFile,cardMode:retry?.cardMode || cardMode,signal:cancel.current.signal});
        if(response.data.action)plan=response.data.action;
      }
      if(plan) {
        retryRequest.current.plan=plan;
        response=await aiApi.generateArtifact(plan.kind,plan.prompt,plan.source==='document'?generationFile:null,requestId,{...options,cardMode:plan.cardMode});
      } else if(action) response=await aiApi.quickAction(action.id,context,fileData,options);
      const item=plan ? response.data.data : null;
      const reply=item
        ? {id:++messageId.current,role:'model',text:'Created “'+item.title+'”.',artifact:{kind:item.kind,id:item._id,label:item.kind==='mind-map'?'Open mind map':'Open flashcards'}}
        : {id:++messageId.current,role:'model',text:response.data.reply};
      setMessages((current) => [...current, reply]); refreshJobs();
    } catch (err) {
      setError(err.message); setCanRetry(true);
    } finally {
      requestPending.current = false;
      setLoading(false); setProgress(''); refreshJobs();
    }
  };

  const follow = async (job, retryPartial = false) => {
    if(requestPending.current) return;
    requestPending.current=true; setLoading(true); setError(''); setCanRetry(false); cancel.current=new AbortController();
    try {
      const response=await aiApi.followJob(job.id,job.status==='failed' || retryPartial,{onProgress:setProgress,signal:cancel.current.signal});
      const item=response.data.data;
      setMessages(current=>[...current,{id:++messageId.current,role:'model',text:'Created “'+item.title+'”.',artifact:{kind:item.kind,id:item._id,label:item.kind==='mind-map'?'Open mind map':'Open flashcards'}}]);
    } catch(err) {setError(err.message);}
    finally {requestPending.current=false;setLoading(false);setProgress('');refreshJobs();}
  };
  return (
    <Card className="pdf-panel chat-panel">
      <header className="pdf-panel-heading">
        <span className="metric-icon tone-sage"><Icon name="spark" size={19} /></span>
        <div className="min-w-0 flex-1"><h2>Aria</h2><p>Study coach</p></div>
        <span className={`pill ${apiReady ? 'tone-sage' : 'tone-terra'}`}>{apiReady ? 'Ready' : 'Unavailable'}</span>
      </header>
      <div className="chat-log" ref={log} role="log" aria-label="Conversation with Aria">
        {!messages.length && (
          <div className="chat-intro">
            <span className="empty-icon"><Icon name="spark" size={24} /></span>
            <h3>Study with a little help</h3>
            <p>{apiReady ? 'Ask a question, or pick a shortcut to make notes, flashcards, or a study plan.' :
              'Aria needs a Gemini API key on the server. You can still open and read files here.'}</p>
          </div>
        )}
        {messages.map((message) => <ChatMessage key={message.id} message={message} onOpen={(kind, id) => onNavigate(kind === 'mind-map' ? 'mind-maps' : 'flashcards', id)} />)}
        {loading && <p className="status-label" role="status">{progress || 'Aria is working on a reply…'}</p>}
      </div>
      <form className="chat-composer" onSubmit={(event) => { event.preventDefault(); send(); }}>
        {documentFile?.data && <label className="attachment-control">Generate from <Select aria-label="Generation source" value={sourceMode} onChange={event => setSourceMode(event.target.value)}><option value="document">Current document</option><option value="topic">Topic only</option></Select></label>}
        {documentFile?.data?.mimeType === 'application/pdf' && <label className="attachment-control">PDF pages<input aria-label="PDF pages" placeholder="e.g. 1-36, 42 (max 60)" value={pageRange} onChange={event => setPageRange(event.target.value)} /><span>{documentFile.data.pageCount} total · generation: up to 60 pages; chat: up to 12</span></label>}
        <details className="document-library" onToggle={event=>{if(event.currentTarget.open)refreshJobs();}}><summary>Recent generations</summary>{jobs?.map(job=><div key={job.id}><span>{job.kind==='mind-map'?'Mind map':'Flashcards'} · {job.status}{job.progress?.message ? ' · '+job.progress.message : ''}</span><Btn variant="ghost" disabled={loading} onClick={()=>follow(job)}>{job.status==='failed'?'Retry':job.status==='succeeded'?'Open result':'Follow progress'}</Btn>{job.partial && <Btn variant="ghost" disabled={loading} onClick={()=>follow(job,true)}>Retry incomplete</Btn>}{job.status==='failed' && <p className="error-text">{job.message}</p>}</div>)}</details>
        <label className="attachment-control">Flashcard style<Select aria-label="Flashcard style" value={cardMode} onChange={event=>setCardMode(event.target.value)}><option value="formula">Formula cards</option><option value="concept">Concept cards</option></Select></label>
        <div className="chat-shortcuts" aria-label="Study shortcuts">
          {QUICK_ACTIONS.map((action) => (
            <Btn key={action.id} variant="ghost" disabled={loading || !apiReady} onClick={() => send(action)}>{action.label}</Btn>
          ))}
        </div>
        {documentFile?.data && (
          <label className="attachment-control">
            <Checkbox checked={attachedId === documentFile.id}
              onChange={(event) => setAttachedId(event.target.checked ? documentFile.id : null)} />
            Attach document to next message
          </label>
        )}
        <Field label="Message to Aria">
          <SmoothTextarea rows={2} value={input} onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                send();
              }
            }} disabled={!apiReady || loading} />
        </Field>
        {error && <p className="error-text" role="alert">{error}</p>}
        {canRetry && <Btn variant="ghost" disabled={loading} onClick={() => { const retry = retryRequest.current; if (retry) send(retry.action, retry); }}>Retry request</Btn>}
        <Btn type="submit" className="chat-send" disabled={!apiReady || loading || !input.trim()}>
          Send message <Icon name="arrow" size={16} />
        </Btn>
      </form>
    </Card>
  );
}

export default function PdfSpace({ onNavigate }) {
  const [documentFile, setDocumentFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [apiReady, setApiReady] = useState(false);
  const [attachedId, setAttachedId] = useState(null);
  const {data: uploads, refetch: refreshUploads} = useApi(documentApi.list);
  const generation = useRef(0);
  const url = documentFile?.url;

  useEffect(() => {
    let active = true;
    aiApi.status().then((response) => {
      if (active) setApiReady(response.data?.configured === true);
    }).catch(() => { if (active) setApiReady(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const load = async (file) => {
    if (!FILE_TYPES[file.type]) {
      setFileError('Choose a PDF, PNG, JPEG, WebP, or GIF file.');
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setFileError(`Choose a file smaller than ${MAX_FILE_MB} MB.`);
      return;
    }

    const id = ++generation.current;
    setFileError('');
    setDocumentFile({ id, file, url: URL.createObjectURL(file), data: null });
    setAttachedId(null);

    try {
      const encoded = await readFile(file);
      const response = await documentApi.upload(file.name, encoded);
      const meta = response.data.data;
      const data = {documentId:meta.id,mimeType:meta.mimeType,pageCount:meta.pageCount};
      if (generation.current !== id) { documentApi.remove(meta.id).catch(() => {}); return; }
      refreshUploads();
      setDocumentFile((current) => ({ ...current, data }));
      setAttachedId(id);
    } catch (err) {
      if (generation.current === id) setFileError(err.message || 'The file could not be prepared for Aria.');
    }
  };

  const clear = () => {
    generation.current += 1;
    setDocumentFile(null);
    setAttachedId(null);
    setFileError('');
  };

  const reopen = async (upload) => {
    const id = ++generation.current; setFileError('');
    try {
      const response = await documentApi.open(upload.id);
      if (generation.current !== id) return;
      const file = new File([response.data],upload.name,{type:upload.mimeType});
      setDocumentFile({id,file,url:URL.createObjectURL(file),data:{documentId:upload.id,mimeType:upload.mimeType,pageCount:upload.pageCount}}); setAttachedId(id);
    } catch(err) { setFileError(err.message); }
  };
  const removeUpload = async (id) => {
    try { await documentApi.remove(id); if(documentFile?.data?.documentId === id) clear(); refreshUploads(); }
    catch(err) { setFileError(err.message); }
  };

  return (
    <div className="pdf-grid">
      <DocumentPanel documentFile={documentFile} error={fileError} onLoad={load} onClear={clear} uploads={uploads} onReopen={reopen} onRemoveUpload={removeUpload} />
      <ChatPanel documentFile={documentFile} apiReady={apiReady} attachedId={attachedId} setAttachedId={setAttachedId} onNavigate={onNavigate} />
    </div>
  );
}
