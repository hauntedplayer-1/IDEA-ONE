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
  for (const name of ['MindMaps', 'Flashcards']) {
    const { default: Tool } = await server.ssrLoadModule('/src/components/tools/' + name + '.jsx');
    for (const data of [null, [], [{ _id: 'saved', title: 'Saved material', revision: 1, content: name === 'MindMaps' ? { nodes: [{ id: 'root', text: 'Topic', parent: null, x: 100, y: 100 }] } : { cards: [{ id: 'card', front: 'Question', back: 'Answer', formula: '' }] } }]]) {
      globalThis.__toolFixture = { data, loading: data === null, error: null, refetch() {} };
      const html = renderToString(React.createElement(Tool));
      assert.ok(html.length > 0);
      if (Array.isArray(data) && !data.length) assert.match(html, /Create a map|Create a deck/);
    }
    console.log(name + ': loading, empty library, saved material passed');
  }
} finally { delete globalThis.__toolFixture; await server.close(); }
