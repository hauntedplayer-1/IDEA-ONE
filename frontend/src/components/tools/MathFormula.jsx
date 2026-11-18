import katex from 'katex';
import 'katex/dist/katex.min.css';

export default function MathFormula({ value }) {
  if (!value) return null;
  const source = String(value).trim().replace(/^\$+|\$+$/g, '').replace(/^\\\[|\\\]$/g, '');
  let html = null;
  try {
    html = katex.renderToString(source, { throwOnError: true, trust: false, maxExpand: 100, displayMode: true });
  } catch { /* Invalid notation stays readable below. */ }
  if (html !== null) return <div className="formula-card" dangerouslySetInnerHTML={{ __html: html }} />;
  return <div className="formula-card"><code>{value}</code><small> Formula shown as text. Check its notation in Edit deck.</small></div>;
}
