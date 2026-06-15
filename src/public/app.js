const form      = document.getElementById('gen-form');
const btnGen    = document.getElementById('btn-generate');
const btnText   = btnGen.querySelector('.btn-text');
const btnLoader = btnGen.querySelector('.btn-loader');
const emptyState   = document.getElementById('empty-state');
const resultContent = document.getElementById('result-content');
const resultBody = document.getElementById('result-body');
const resultMeta = document.getElementById('result-meta');
const btnCopy   = document.getElementById('btn-copy');
const btnDl     = document.getElementById('btn-download');

// Period toggle
document.querySelectorAll('.period-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('period').value = btn.dataset.value;
  });
});

// Markdown → HTML (простой парсер)
function mdToHtml(md) {
  return md
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/^---$/gm, '<hr/>')
    .replace(/^\| (.+) \|$/gm, (match, row) => {
      const isHeader = row.includes('---');
      if (isHeader) return '';
      const cells = row.split(' | ');
      const tag = 'td';
      return '<tr>' + cells.map(c => `<${tag}>${c.trim()}</${tag}>`).join('') + '</tr>';
    })
    .replace(/((<tr>.*<\/tr>\n?)+)/gs, (match) => {
      const rows = match.trim().split('\n');
      const [head, ...body] = rows;
      const headRow = head.replace(/<td>/g, '<th>').replace(/<\/td>/g, '</th>');
      return `<table><thead>${headRow}</thead><tbody>${body.join('')}</tbody></table>`;
    })
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/gs, match => `<ul>${match}</ul>`)
    .replace(/^(?!<[hult]).+$/gm, line => line.trim() ? `<p>${line}</p>` : '')
    .replace(/\n{2,}/g, '\n');
}

let rawMarkdown = '';
let currentFilename = '';

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const data = {
    niche:    document.getElementById('niche').value.trim(),
    audience: document.getElementById('audience').value.trim(),
    product:  document.getElementById('product').value.trim(),
    goal:     document.getElementById('goal').value.trim(),
    period:   document.getElementById('period').value,
  };

  // UI → loading
  btnGen.disabled = true;
  btnText.hidden = true;
  btnLoader.hidden = false;
  emptyState.hidden = true;
  resultContent.hidden = false;
  resultBody.innerHTML = '<span class="cursor"></span>';
  rawMarkdown = '';
  currentFilename = '';

  // Meta tags
  resultMeta.innerHTML = [data.niche, data.product, data.period]
    .map(v => `<span class="tag">${v}</span>`).join('');

  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    const reader = res.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const lines = decoder.decode(value).split('\n');
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        try {
          const payload = JSON.parse(line.slice(6));
          if (payload.text) {
            rawMarkdown += payload.text;
            resultBody.innerHTML = mdToHtml(rawMarkdown) + '<span class="cursor"></span>';
            resultBody.scrollTop = resultBody.scrollHeight;
          }
          if (payload.done) {
            currentFilename = payload.filename || 'content-plan.md';
            resultBody.innerHTML = mdToHtml(rawMarkdown);
          }
          if (payload.error) {
            resultBody.innerHTML = `<p style="color:red">${payload.error}</p>`;
          }
        } catch {}
      }
    }
  } catch {
    resultBody.innerHTML = '<p style="color:red">Ошибка соединения. Проверьте сервер.</p>';
  } finally {
    btnGen.disabled = false;
    btnText.hidden = false;
    btnLoader.hidden = true;
  }
});

// Copy
btnCopy.addEventListener('click', () => {
  navigator.clipboard.writeText(rawMarkdown).then(() => {
    btnCopy.classList.add('copied');
    btnCopy.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> Скопировано`;
    setTimeout(() => {
      btnCopy.classList.remove('copied');
      btnCopy.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg> Копировать`;
    }, 2000);
  });
});

// Download
btnDl.addEventListener('click', () => {
  const blob = new Blob([rawMarkdown], { type: 'text/markdown' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url;
  a.download = currentFilename || 'content-plan.md';
  a.click();
  URL.revokeObjectURL(url);
});
