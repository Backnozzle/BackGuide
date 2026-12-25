import * as cheerio from 'cheerio';
import sanitizeHtml from 'sanitize-html';
import { buildFullMarkdown, htmlToMarkdown } from '../converter/markdown';
import { buildSteamGuideUrl } from './validator';
import type { GuideSection, ParsedGuide } from '../types/guide';

function normalizeSteamTables($: cheerio.CheerioAPI) {
  $('.bb_table').each((_, tableEl) => {
    const $table = $(tableEl);
    const rows: string[] = [];

    $table.find('.bb_table_tr').each((_, rowEl) => {
      const cells: string[] = [];

      $(rowEl)
        .children('.bb_table_th, .bb_table_td')
        .each((_, cellEl) => {
          const $cell = $(cellEl);
          const tag = $cell.hasClass('bb_table_th') ? 'th' : 'td';
          const content = $cell.html()?.trim() || '';
          cells.push(`<${tag}>${content}</${tag}>`);
        });

      if (cells.length > 0) {
        rows.push(`<tr>${cells.join('')}</tr>`);
      }
    });

    if (rows.length > 0) {
      $table.replaceWith(`<table><tbody>${rows.join('')}</tbody></table>`);
    }
  });
}

function cleanHtml(dirty: string): string {
  return sanitizeHtml(dirty, {
    allowedTags: [
      'h1', 'h2', 'h3', 'h4', 'p', 'br', 'hr',
      'strong', 'b', 'em', 'i', 'u', 's', 'blockquote',
      'ul', 'ol', 'li', 'pre', 'code',
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
      'a', 'img', 'div', 'span',
    ],
    allowedAttributes: {
      a: ['href', 'title', 'target', 'rel'],
      img: ['src', 'alt', 'title', 'width', 'height'],
      '*': ['class'],
    },
    allowedSchemes: ['http', 'https'],
  });
}

export function parseSteamGuide(id: string, html: string): ParsedGuide {
  const $ = cheerio.load(html);
  normalizeSteamTables($);

  const title = $('.workshopItemTitle').first().text().trim() || `Guia ${id}`;
  const author =
    $('.friendBlockContent').first().clone().children().remove().end().text().trim() ||
    'Desconocido';
  const game = $('.apphub_AppName').first().text().trim() || '';
  const sourceUrl = buildSteamGuideUrl(id);

  const sections: GuideSection[] = [];
  const subSections = $('.subSection');

  if (subSections.length > 0) {
    subSections.each((_, el) => {
      const secTitle = $(el).find('.subSectionTitle').first().text().trim();
      const rawHtml = $(el).find('.subSectionDesc').first().html()?.trim() || '';
      const secHtml = cleanHtml(rawHtml);

      if (!secTitle && !secHtml) return;
      sections.push({
        title: secTitle,
        html: secHtml,
        markdown: htmlToMarkdown(secHtml),
      });
    });
  } else {
    const rawDescHtml = $('.guideTopDescription').first().html()?.trim() || '';
    const descHtml = cleanHtml(rawDescHtml);

    sections.push({
      title: 'Contenido',
      html: descHtml,
      markdown: htmlToMarkdown(descHtml),
    });
  }

  return {
    id,
    title,
    author,
    game,
    sourceUrl,
    sections,
    markdown: buildFullMarkdown({ title, author, game, sourceUrl, sections }),
  };
}
