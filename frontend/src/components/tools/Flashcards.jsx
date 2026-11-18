import { Select } from './ui';
import { confirmAction } from '../../lib/confirmAction';
import Checkbox from './Checkbox';
import { useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { artifactApi } from '../../lib/api';
import usePendingChanges from '../../hooks/usePendingChanges';
import DraftRecovery from './DraftRecovery';
import SourceCoverage from './SourceCoverage';
import ArtifactNameForm from './ArtifactNameForm';
import useArtifactWriter from '../../hooks/useArtifactWriter';
import MathFormula from './MathFormula';

export default function Flashcards({ artifactId } = {}) {
  const writeArtifact = useArtifactWriter();
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState(artifactId || '');
  const [index, setIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [draft, setDraft] = useState(null);
  const [status, setStatus] = useState('');
  const [saveError, setSaveError] = useState('');
  const [naming,setNaming]=useState(null);
  const { data: decks, loading, error, refetch } = useApi(() => artifactApi.list('flashcard-deck'), [], {onSuccess:items=>setSelected(previous=>previous || items?.[0]?._id || '')});
  const deck = decks?.find((item) => item._id === selected) || (draft?.id===selected ? draft.record : null) || (!selected ? decks?.[0] : null);
  const draftCards = draft && deck && draft.id === deck._id ? draft.cards : deck?.content?.cards || [];
  const setDraftCards = (next) => setDraft({ id: deck?._id, record:deck, cards: typeof next === 'function' ? next(draftCards) : next });
  const card = draftCards[index];
  const pending=Boolean(deck) && JSON.stringify(draftCards)!==JSON.stringify(deck.content.cards || []);
  usePendingChanges(pending);


  const create = async () => {
    if(pending && !await confirmAction('Discard unsaved card edits and create a new deck?'))return;
    setNaming('create');
  };

  const update = async (nextCards, retry = false) => {
    if (!deck) return;
    setSaveError(''); setStatus('Saving…');
    try {
      await writeArtifact(deck, { content: { ...deck.content, cards: nextCards } }, { retry });
      await refetch(); setStatus('Saved');
    } catch (err) { setSaveError(err.message); setStatus('Not saved'); }
  };

  const editField = (field, value) => setDraftCards((current) => current.map((item, cardIndex) => cardIndex === index ? { ...item, [field]: value } : item));
  const saveCard = () => update(draftCards, true);

  if (loading && !decks) return <p>Loading flashcards…</p>;
  return <section className="tool-stack">
    {naming && <ArtifactNameForm key={naming} label={naming==='create'?'Name your flashcard deck':'Rename deck'} initialValue={naming==='rename'?deck.title:''} onCancel={()=>setNaming(null)} onSave={async title=>{
      if(naming==='create') {const response=await artifactApi.create({kind:'flashcard-deck',title,content:{cards:[{id:crypto.randomUUID(),front:'Question',back:'Answer',formula:''}]}});setDraft(null);setIndex(0);setShowAnswer(false);setEditing(true);setSelected(response.data.data._id);}
      else await writeArtifact(deck,{title,content:{...deck.content,cards:draftCards}});
      await refetch();setNaming(null);setStatus('Saved');
    }} />}
    <div className="tool-toolbar artifact-toolbar" inert={Boolean(naming)}>
      <Select aria-label="Choose a flashcard deck" value={deck?._id || ''} onChange={async (event) => { const nextId=event.target.value; if(pending && !await confirmAction('Discard unsaved card edits and open another deck?'))return;setDraft(null);setSelected(nextId); setIndex(0); setShowAnswer(false); }}>
        <option value="">Choose a deck</option>{decks?.map((item) => <option key={item._id} value={item._id}>{item.title}</option>)}
      </Select>
      <button className="btn btn-primary" onClick={create}>New deck</button><button className="btn btn-ghost" onClick={() => setEditing(!editing)}>{editing ? 'Study deck' : 'Edit deck'}</button>
      {deck && <><button className="btn btn-ghost" onClick={() => setNaming('rename')}>Rename</button>
      <button className="btn btn-ghost" onClick={async () => { if (await confirmAction('Delete this deck?')) { try { await artifactApi.remove(deck._id); setSelected(''); setIndex(0); await refetch(); } catch (err) { setSaveError(err.message); } } }}>Delete deck</button></>}
      <span role="status" className="metric-detail">{status}</span>
    {deck && editing && <button className="btn btn-ghost" onClick={() => {
        const cards = [...draftCards, { id: crypto.randomUUID(), front: '', back: '', formula: '' }];
        setDraftCards(cards); setIndex(cards.length - 1); setShowAnswer(false); update(cards);
      }}>Add card</button>}
    </div>
    {(error || saveError) && <p className="error-text" role="alert">{error || saveError}</p>}
    {deck && editing && <button className="btn btn-ghost" onClick={saveCard}>Save deck</button>}
    {saveError && <DraftRecovery artifact={deck} content={{...deck?.content,cards:draftCards}} onReload={async()=>{
      const items=await refetch();const saved=items?.find(item=>item._id===deck._id);
      if(!saved){setSaveError('The saved deck could not be loaded. Your edits are still here.');return;}
      try{writeArtifact.reset(saved);setDraftCards(saved.content.cards);setIndex(0);setSaveError('');setStatus('Loaded saved version');}catch(err){setSaveError(err.message);}
    }} />}
    <SourceCoverage content={deck?.content} />
    {card ? <div className="flashcard-wrap" inert={Boolean(naming)}>
      <article className="flashcard" onClick={() => { if (!editing) setShowAnswer((value) => !value); }} role="button" tabIndex={0} onKeyDown={(event) => { if (editing || event.target !== event.currentTarget) return; if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setShowAnswer((value) => !value); } if (event.key === 'ArrowRight') { setIndex(Math.min(index + 1, draftCards.length - 1)); setShowAnswer(false); } if (event.key === 'ArrowLeft') { setIndex(Math.max(0, index - 1)); setShowAnswer(false); } }}>
        <label>{showAnswer ? 'Answer' : 'Question'}</label>
        {editing ? <div className="card-edit-fields" onClick={event => event.stopPropagation()}>
          {[
            ['front', 'Question'], ['back', 'Answer'], ['formula', 'Formula (LaTeX)'], ['symbols', 'Symbols and units'], ['conditions', 'Conditions of use'],
          ].map(([field, label]) => <label key={field}>{label}<textarea aria-label={label} value={card[field] || ''} onChange={event => editField(field, event.target.value)} onBlur={saveCard} /></label>)}
          <label>Source page<input type="number" min="1" value={card.page || ''} onChange={event => editField('page', event.target.value ? Number(event.target.value) : null)} onBlur={saveCard} /></label>
          <label><Checkbox checked={Boolean(card.uncertain)} onChange={event => { const cards = draftCards.map((item, i) => i === index ? { ...item, uncertain: event.target.checked } : item); setDraftCards(cards); update(cards); }} /> Needs source review</label>
          <MathFormula value={card.formula} />
        </div> : <>
          <p>{showAnswer ? card.back : card.front}</p>
          {showAnswer && <><MathFormula value={card.formula} />{card.symbols && <p><strong>Symbols:</strong> {card.symbols}</p>}{card.conditions && <p><strong>Conditions:</strong> {card.conditions}</p>}</>}
          {card.uncertain && <p className="card-review-flag">Check this card against the source before studying.</p>}
        </>}
        {showAnswer && card.page && <small>Source page {card.page} · Check against your PDF</small>}
        {!editing && <small>Click to flip · Arrow keys move between cards</small>}
      </article>
      <div className="flashcard-controls"><button className="btn btn-ghost" disabled={index === 0} onClick={() => { setIndex(index - 1); setShowAnswer(false); }}>Previous</button>
        {editing && <><button className="btn btn-ghost" disabled={index === 0} onClick={() => {
          const cards = [...draftCards]; [cards[index - 1], cards[index]] = [cards[index], cards[index - 1]]; setDraftCards(cards); setIndex(index - 1); update(cards);
        }}>Move earlier</button><button className="btn btn-ghost" disabled={index >= draftCards.length - 1} onClick={() => {
          const cards = [...draftCards]; [cards[index], cards[index + 1]] = [cards[index + 1], cards[index]]; setDraftCards(cards); setIndex(index + 1); update(cards);
        }}>Move later</button></>}
        <span>{index + 1} / {draftCards.length}</span>{editing && <button className="btn btn-ghost" onClick={() => { const cards = draftCards.filter((_, i) => i !== index); setDraftCards(cards); setIndex(Math.max(0, index - 1)); update(cards); }}>Delete card</button>}
        <button className="btn btn-ghost" disabled={index >= draftCards.length - 1} onClick={() => { setIndex(index + 1); setShowAnswer(false); }}>Next</button></div>
    </div> : <p>Create a deck, or ask Aria to make flashcards from a PDF.</p>}
  </section>;
}
