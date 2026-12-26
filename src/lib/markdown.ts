/**
 * Küçük, bağımlılıksız ve güvenli markdown alt kümesi.
 * Panelden yazılan metinler için yeterli; HTML kaçışı her zaman uygulanır.
 */

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function inline(value: string): string {
  let out = escapeHtml(value);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[\s(])\*([^*]+)\*/g, '$1<em>$2</em>');
  out = out.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" rel="noopener noreferrer" target="_blank">$1</a>',
  );
  out = out.replace(/\n/g, '<br />');
  return out;
}

export function renderMarkdown(source: string | null | undefined): string {
  if (!source) return '';
  const blocks = source.replace(/\r\n/g, '\n').trim().split(/\n{2,}/);
  const html: string[] = [];

  for (const block of blocks) {
    const lines = block.split('\n');
    const first = lines[0];

    if (/^###\s+/.test(first)) {
      html.push(`<h3>${inline(first.replace(/^###\s+/, ''))}</h3>`);
      if (lines.length > 1) html.push(`<p>${inline(lines.slice(1).join('\n'))}</p>`);
      continue;
    }
    if (/^##\s+/.test(first)) {
      html.push(`<h2>${inline(first.replace(/^##\s+/, ''))}</h2>`);
      if (lines.length > 1) html.push(`<p>${inline(lines.slice(1).join('\n'))}</p>`);
      continue;
    }
    if (/^>\s+/.test(first)) {
      const quote = lines.map((line) => line.replace(/^>\s?/, '')).join(' ');
      html.push(`<blockquote><p>${inline(quote)}</p></blockquote>`);
      continue;
    }
    if (/^[-*]\s+/.test(first)) {
      const items = lines
        .filter((line) => /^[-*]\s+/.test(line))
        .map((line) => `<li>${inline(line.replace(/^[-*]\s+/, ''))}</li>`)
        .join('');
      html.push(`<ul>${items}</ul>`);
      continue;
    }
    html.push(`<p>${inline(lines.join('\n'))}</p>`);
  }

  return html.join('\n');
}

export function plainText(source: string | null | undefined, limit = 320): string {
  if (!source) return '';
  const text = source
    .replace(/[#>*_`[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > limit ? `${text.slice(0, limit - 1).trimEnd()}…` : text;
}
