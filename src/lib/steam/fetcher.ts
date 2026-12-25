import { buildSteamGuideUrl } from './validator';

export async function fetchSteamGuideHtml(id: string): Promise<string> {
  const url = buildSteamGuideUrl(id);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'es-CL,es;q=0.9,en;q=0.8',
      },
    });

    if (!response.ok) {
      throw new Error(`Steam respondio con estado ${response.status}`);
    }

    const html = await response.text();
    if (html.includes('agecheck') && !html.includes('workshopItemTitle')) {
      throw new Error('La guia tiene restriccion de edad o es privada');
    }

    return html;
  } finally {
    clearTimeout(timeout);
  }
}
