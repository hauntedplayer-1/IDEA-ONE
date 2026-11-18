import assert from 'node:assert/strict';
import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';
const server = await createServer({ server: { middlewareMode: true }, plugins: [{
  name: 'tool-render-fixtures', enforce: 'pre',
  transform(source, id) {
    if (id.replaceAll('\\', '/').endsWith('/src/hooks/useApi.js')) return 'export function useApi() { return globalThis.__toolFixture; }';
  },
}] });
try {
  for (const name of ['MindMaps', 'Flashcards', 'Pinboard']) {
    const { default: Tool } = await server.ssrLoadModule('/src/components/tools/' + name + '.jsx');
    for (const data of [null, [], [{ _id: 'saved', title: 'Saved material', revision: 1, content: name === 'Pinboard' ? {text: 'Note', x: 40, y: 40, color: '#f6d66b'} : name === 'MindMaps' ? { nodes: [{ id: 'root', text: 'Topic', parent: null, x: 100, y: 100 }] } : { cards: [{ id: 'card', front: 'Question', back: 'Answer', formula: '' }] } }]]) {
      globalThis.__toolFixture = { data, loading: data === null, error: null, refetch() {} };
      const html = renderToString(React.createElement(Tool));
      assert.ok(html.length > 0);
      if (name !== 'Pinboard' && Array.isArray(data) && !data.length) assert.match(html, /Create a map|Create a deck/);
    }
    console.log(name + ': loading, empty library, saved material passed');
  }
  const { default: Formula } = await server.ssrLoadModule('/src/components/tools/MathFormula.jsx');
  assert.match(renderToString(React.createElement(Formula, { value: String.raw`E=mc^2` })), /katex/);
  assert.match(renderToString(React.createElement(Formula, { value: String.raw`\notARealCommand{x}` })), /Formula shown as text/);
  assert.doesNotMatch(renderToString(React.createElement(Formula, { value: '<script>alert(1)</script>' })), /<script>/);
  console.log('Formula rendering: valid, invalid, and escaped content passed');
} finally { delete globalThis.__toolFixture; await server.close(); }
