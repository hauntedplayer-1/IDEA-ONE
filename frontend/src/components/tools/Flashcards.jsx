import { useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { artifactApi } from '../../lib/api';

export default function Flashcards() {
  const [selected, setSelected] = useState('');
  const [index, setIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const { data: decks, loading, error, refetch } = useApi(() => artifactApi.list('flashcard-deck'));
  const deck = decks?.find((item) => item._id === selected) || decks?.[0];
  const cards = deck?.content.cards || [];
  const card = cards[index];
  const create = async () => {
    const title = window.prompt('Name your flashcard deck');
    if (!title?.trim()) return;
    await artifactApi.create({ kind: 'flashcard-deck', title: title.trim(), content: { cards: [{ id: crypto.randomUUID(), front: 'Question', back: 'Answer', formula: '' }] } });
    refetch();
  };
  const update = async (nextCards) => {
    await artifactApi.update(deck._id, { title: deck.title, content: { ...deck.content, cards: nextCards }, revision: deck.revision });
    refetch();
  };
  if (loading && !decks) return <p>Loading flashcards…</p>;
  return <section className="tool-stack">
    <div className="tool-toolbar"><select value={deck?._id || ''} onChange={(event) => { setSelected(event.target.value); setIndex(0); }}><option value="">Choose a deck</option>{decks?.map((item) => <option key={item._id} value={item._id}>{item.title}</option>)}</select><button className="btn btn-primary" onClick={create}>New deck</button>{deck && <button className="btn btn-ghost" onClick={() => update([...cards, { id: crypto.randomUUID(), front: '', back: '', formula: '' }])}>Add card</button>}</div>
    {error && <p className="error-text" role="alert">{error}</p>}
    {card ? <div className="flashcard-wrap">
      <article className="flashcard" onClick={() => setShowAnswer((value) => !value)} role="button" tabIndex={0} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') setShowAnswer((value) => !value); }}>
        <label>{showAnswer ? 'Answer' : 'Question'}</label>
        <textarea value={showAnswer ? card.back : card.front} onClick={(event) => event.stopPropagation()} onChange={(event) => update(cards.map((item, cardIndex) => cardIndex === index ? { ...item, [showAnswer ? 'back' : 'front']: event.target.value } : item))} />
        {card.formula && <div className="formula-card">{card.formula}</div>}
        <small>Click to flip</small>
      </article>
      <div className="flashcard-controls"><button className="btn btn-ghost" disabled={index === 0} onClick={() => { setIndex(index - 1); setShowAnswer(false); }}>Previous</button><span>{index + 1} / {cards.length}</span><button className="btn btn-ghost" disabled={index >= cards.length - 1} onClick={() => { setIndex(index + 1); setShowAnswer(false); }}>Next</button></div>
    </div> : <p>Create a deck, or ask Aria to make flashcards from a PDF.</p>}
  </section>;
}
