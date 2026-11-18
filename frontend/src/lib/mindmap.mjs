// Kept identical across deployment roots; checked by shared/mindmap.test.mjs.
// Layout a rooted tree by depth and subtree leaf count. Keep stable IDs/content.
export function layoutTree(nodes) {
  const children = new Map(nodes.map(node => [node.id, []]));
  const root = nodes.find(node => node.parent == null);
  if (!root) return nodes;
  nodes.forEach(node => children.get(node.parent)?.push(node));
  const positions = new Map(); const visited = new Set(); let leaf = 0;
  function place(node, depth) {
    if (visited.has(node.id)) return 60;
    visited.add(node.id);
    const branch = children.get(node.id) || [];
    const ys = branch.map(child => place(child, depth + 1));
    const y = ys.length ? (ys[0] + ys.at(-1)) / 2 : 60 + leaf++ * 170;
    positions.set(node.id, { x: 60 + depth * 340, y });
    return y;
  }
  place(root, 0);
  return nodes.map(node => ({ ...node, ...(positions.get(node.id) || {}) }));
}
export function isDescendant(nodes, id, ancestor) {
  const visited = new Set(); let node = nodes.find(item => item.id === id);
  while (node?.parent && !visited.has(node.id)) {
    if (node.parent === ancestor) return true;
    visited.add(node.id); node = nodes.find(item => item.id === node.parent);
  }
  return false;
}
