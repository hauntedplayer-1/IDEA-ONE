import { useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { artifactApi } from '../../lib/api';
import useArtifactWriter from '../../hooks/useArtifactWriter';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export default function Flashcards() {
  const writeArtifact = useArtifactWriter();
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState('');
  const [index, setIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [draft, setDraft] = useState(null);
  const [saveError, setSaveError] = useState('');
  const { data: decks, loading, error, refetch } = useApi(() => artifactApi.list('flashcard-deck'));
  const deck = decks?.find((item) => item._id === selected) || decks?.[0];
  const draftCards = draft && deck && draft.id === deck._id ? draft.cards : deck?.content?.cards || [];
  const setDraftCards = (next) => setDraft({ id: deck?._id, cards: typeof next === 'function' ? next(draftCards) : next });
  const card = draftCards[index];


  const create = async () => {
    const title = window.prompt('Name your flashcard deck');
    if (!title?.trim()) return;
    try {
      const response = await artifactApi.create({ kind: 'flashcard-deck', title: title.trim(), content: { cards: [{ id: crypto.randomUUID(), front: 'Question', back: 'Answer', formula: '' }] } });
      setIndex(0); setShowAnswer(false); setEditing(true);
      setSelected(response.data.data._id);
      await refetch();
    } catch (err) { setSaveError(err.message); }
  };

  const update = async (nextCards) => {
    if (!deck) return;
    setSaveError('');
    try {
      await writeArtifact(deck, { content: { ...deck.content, cards: nextCards } });
      await refetch();
    } catch (err) { setSaveError(err.message); }
  };

  const editField = (field, value) => setDraftCards((current) => current.map((item, cardIndex) => cardIndex === index ? { ...item, [field]: value } : item));
  const saveCard = () => update(draftCards);

  if (loading && !decks) return <p>Loading flashcards…</p>;
  return <section className="tool-stack">
    <div className="tool-toolbar">
      <select aria-label="Choose a flashcard deck" value={deck?._id || ''} onChange={(event) => { setSelected(event.target.value); setIndex(0); setShowAnswer(false); }}>
        <option value="">Choose a deck</option>{decks?.map((item) => <option key={item._id} value={item._id}>{item.title}</option>)}
      </select>
      <button className="btn btn-primary" onClick={create}>New deck</button><button className="btn btn-ghost" onClick={() => setEditing(!editing)}>{editing ? 'Study deck' : 'Edit deck'}</button>
      {deck && <><button className="btn btn-ghost" onClick={async () => { const title = window.prompt('Rename deck', deck.title); if (title?.trim()) { try { await writeArtifact(deck, { title, content: { cards: draftCards } }); await refetch(); } catch (err) { setSaveError(err.message); } } }}>Rename</button>
      <button className="btn btn-ghost" onClick={async () => { if (window.confirm('Delete this deck?')) { try { await artifactApi.remove(deck._id); setSelected(''); setIndex(0); await refetch(); } catch (err) { setSaveError(err.message); } } }}>Delete deck</button></>}
      {deck && editing && <button className="btn btn-ghost" onClick={() => {
        const cards = [...draftCards, { id: crypto.randomUUID(), front: '', back: '', formula: '' }];
        setDraftCards(cards); setIndex(cards.length - 1); setShowAnswer(false); update(cards);
      }}>Add card</button>}
    </div>
    {(error || saveError) && <p className="error-text" role="alert">{error || saveError}</p>}
    {deck && editing && <button className="btn btn-ghost" onClick={saveCard}>Save deck</button>}
    {deck?.content?.sourceCoverage && <p className="metric-detail">Source coverage: {deck.content.sourceCoverage}</p>}
    {card ? <div className="flashcard-wrap">
      <article className="flashcard" onClick={() => setShowAnswer((value) => !value)} role="button" tabIndex={0} onKeyDown={(event) => { if (event.target !== event.currentTarget) return; if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setShowAnswer((value) => !value); } if (event.key === 'ArrowRight') { setIndex(Math.min(index + 1, draftCards.length - 1)); setShowAnswer(false); } if (event.key === 'ArrowLeft') { setIndex(Math.max(0, index - 1)); setShowAnswer(false); } }}>
        <label>{showAnswer ? 'Answer' : 'Question'}</label>
        {editing ? <textarea aria-label={showAnswer ? 'Edit answer' : 'Edit question'} value={showAnswer ? card.back : card.front} onClick={(event) => event.stopPropagation()}
          onChange={(event) => editField(showAnswer ? 'back' : 'front', event.target.value)} onBlur={saveCard} /> : <p>{showAnswer ? card.back : card.front}</p>}
        {showAnswer && editing && <textarea className="formula-card" aria-label="Formula or equation" placeholder="Formula or equation (optional)" value={card.formula || ''}
          onClick={(event) => event.stopPropagation()} onChange={(event) => editField('formula', event.target.value)} onBlur={saveCard} />}
        {showAnswer && !editing && card.formula && <div className="formula-card" dangerouslySetInnerHTML={{ __html: katex.renderToString(card.formula.replace(/^\$+|\$+$/g, ''), { throwOnError: false, trust: false, maxExpand: 100, displayMode: true }) }} />}
        {showAnswer && card.page && <small>Source page {card.page} · Check against your PDF</small>}
        <small>Click to flip</small>
      </article>
      <div className="flashcard-controls"><button className="btn btn-ghost" disabled={index === 0} onClick={() => { setIndex(index - 1); setShowAnswer(false); }}>Previous</button>
        <span>{index + 1} / {draftCards.length}</span>{editing && <button className="btn btn-ghost" onClick={() => { const cards = draftCards.filter((_, i) => i !== index); setDraftCards(cards); setIndex(Math.max(0, index - 1)); update(cards); }}>Delete card</button>}
        <button className="btn btn-ghost" disabled={index >= draftCards.length - 1} onClick={() => { setIndex(index + 1); setShowAnswer(false); }}>Next</button></div>
    </div> : <p>Create a deck, or ask Aria to make flashcards from a PDF.</p>}
  </section>;
}
