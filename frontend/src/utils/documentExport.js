// 초안용 Markdown 범위는 제목, 소제목, 목록과 일반 문단이다.
const section = /^(제목|회의명|회의 일자|일시|참석자|진행 업무|주요 성과|성과|문제점|다음 계획|향후 계획|논의 내용|결정 사항|후속 작업|대상|일정|안내 내용|요청 사항|문의처)\s*[:：]\s*(.*)$/u;

// 원문에 들어온 HTML과 링크를 실행 가능한 Markdown으로 내보내지 않는다.
const literal = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/([\\`*_{}[\]()#+.!|~-])/g, '\\$1');

export function toMarkdown(title, draft) {
  const lines = draft.trim().split(/\r\n?|\n/).map(line => line.trim());
  if (lines[0]?.replace(/^#{1,6}\s+/, '').replaceAll('**', '') === title) lines.shift();
  const blocks = ['# ' + literal(title)];
  let inList = false;
  for (const line of lines) {
    if (!line) {
      inList = false;
      continue;
    }
    const bullet = line.match(/^[-*•+]\s+(.+)$/);
    if (bullet) {
      const item = '- ' + literal(bullet[1]);
      if (inList) blocks[blocks.length - 1] += '\n' + item;
      else blocks.push(item);
      inList = true;
      continue;
    }
    inList = false;
    const heading = line.match(/^#{1,6}\s+(.+)$/);
    const field = line.replace(/^\*\*([^*]+)\*\*/, '$1').match(section);
    if (heading) blocks.push('## ' + literal(heading[1]));
    else if (field) blocks.push('## ' + field[1] + (field[2] ? '\n\n' + literal(field[2]) : ''));
    else blocks.push(literal(line));
  }
  return blocks.join('\n\n') + '\n';
}

export function downloadDraft(title, draft, extension) {
  const md = extension === 'md';
  const blob = new Blob(md ? [toMarkdown(title, draft)] : ['\uFEFF', draft],
    { type: (md ? 'text/markdown' : 'text/plain') + ';charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = title + '_초안.' + extension;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

const printStyles = `
  @page { size: A4; margin: 18mm 19mm; }
  body { font: 11pt/1.65 "Malgun Gothic", "Noto Sans CJK KR", sans-serif;
    color: #202337; margin: 0; word-break: keep-all; overflow-wrap: anywhere; }
  main { max-width: 172mm; margin: auto; }
  header { color: #5140a5; font-size: 10pt; font-weight: bold; letter-spacing: .08em; }
  h1 { font-size: 23pt; margin: 1mm 0 5mm; border-bottom: 2px solid #5140a5; padding-bottom: 3mm; }
  h2 { font-size: 13pt; color: #423788; margin: 5mm 0 1mm; }
  header, h1, h2 { break-after: avoid; }
  ul { padding-left: 6mm; margin: 0; }
  p, li { margin: 0 0 1mm; orphans: 2; widows: 2; }
  nav { margin-bottom: 8mm; font-size: 10pt; }
  button { background: #5140a5; color: white; border: none; padding: 10px 16px; border-radius: 8px; }
  @media screen { body { padding: 6vw; } }
  @media print { nav { display: none; } }
`;

// 생성한 Markdown의 제한된 문법만 읽는다. 초안은 모두 텍스트 노드로 삽입한다.
export function printMarkdown(title, draft) {
  const popup = window.open('', '_blank');
  if (!popup) return false;
  popup.opener = null;
  const doc = popup.document;
  doc.documentElement.lang = 'ko';
  doc.title = title + '_초안';
  function append(parent, tag, text = '') {
    const node = doc.createElement(tag);
    node.textContent = text;
    parent.appendChild(node);
    return node;
  }
  append(doc.head, 'style', printStyles);
  const main = append(doc.body, 'main');
  const nav = append(main, 'nav');
  append(nav, 'button', '다시 인쇄').onclick = () => popup.print();
  nav.append('  인쇄 대상에서 PDF로 저장을 선택하세요.');
  append(main, 'header', 'WorkHelper');
  let list;
  for (const line of toMarkdown(title, draft).split('\n')) {
    if (!line) { list = null; continue; }
    const prefix = line.match(/^(## |# |- )/)?.[0] || '';
    const text = line.slice(prefix.length).replace(/\\(.)/g, '$1')
      .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
    if (prefix === '- ') {
      list ??= append(main, 'ul');
      append(list, 'li', text);
    } else append(main, prefix === '# ' ? 'h1' : prefix === '## ' ? 'h2' : 'p', text);
  }
  popup.focus();
  popup.print();
  return true;
}
