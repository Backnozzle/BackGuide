import TurndownService from 'turndown';
import type { GuideSection } from '../types/guide';

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
});

turndown.addRule('cleanSteamLinkFilter', {
  filter: (node) => node.nodeName === 'A' && Boolean(node.getAttribute('href')),
  replacement: (content, node) => {
    const el = node as HTMLElement;
    let href = el.getAttribute('href') ?? '';
    if (href.includes('linkfilter/?u=')) {
      try {
        const parsed = new URL(href);
        const target = parsed.searchParams.get('u');
        if (target) href = decodeURIComponent(target);
      } catch {
        return `[${content}](${href})`;
      }
    }
    return content ? `[${content}](${href})` : href;
  },
});

turndown.addRule('gfmTable', {
  filter: 'table',
  replacement: (_content, node) => {
    const el = node as HTMLElement;
    const trs = Array.from(el.querySelectorAll('tr'));
    if (trs.length === 0) return '';

    const rows = trs
      .map((tr) =>
        Array.from(tr.querySelectorAll('th, td')).map((cell) => {
          const cellMd = turndown.turndown(cell.innerHTML || '').trim();
          return cellMd
            .replace(/\r?\n+/g, '<br>')
            .replace(/(<br>\s*){2,}/g, '<br>')
            .replace(/\|/g, '\\|')
            .trim();
        })
      )
      .filter((row) => row.length > 0);

    if (rows.length === 0) return '';

    const colCount = Math.max(...rows.map((r) => r.length));
    const normalizeRow = (r: string[]) => {
      const padded = [...r];
      while (padded.length < colCount) padded.push('');
      return `| ${padded.join(' | ')} |`;
    };

    const header = normalizeRow(rows[0]);
    const separator = `| ${Array(colCount).fill('---').join(' | ')} |`;
    const body = rows.slice(1).map(normalizeRow);

    return `\n\n${[header, separator, ...body].join('\n')}\n\n`;
  },
});

export function htmlToMarkdown(html: string): string {
  return turndown.turndown(html).trim();
}

export function buildFullMarkdown(params: {
  title: string;
  author: string;
  game: string;
  sourceUrl: string;
  sections: GuideSection[];
}): string {
  const header = [
    `# ${params.title}`,
    '',
    params.game ? `**Juego:** ${params.game}  ` : '',
    `**Autor:** ${params.author}  `,
    `**Fuente:** ${params.sourceUrl}`,
    '',
    '---',
    '',
  ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''));

  const body = params.sections.map((section) => {
    const heading = section.title ? `## ${section.title}\n\n` : '';
    return `${heading}${section.markdown}\n`;
  });

  return [...header, ...body].join('\n').trim();
}
