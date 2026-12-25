import type { APIRoute } from 'astro';
import { extractGuideId } from '../../lib/steam/validator';
import { fetchSteamGuideHtml } from '../../lib/steam/fetcher';
import { parseSteamGuide } from '../../lib/steam/parser';

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;

function isRateLimited(ip: string): boolean {
  const now = Date.now();

  if (rateLimitMap.size > 500) {
    for (const [key, value] of rateLimitMap.entries()) {
      if (now > value.resetAt) rateLimitMap.delete(key);
    }
  }

  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }

  entry.count += 1;
  return entry.count > MAX_REQUESTS;
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const origin = request.headers.get('origin');
    const host = request.headers.get('host');

    if (origin && host && !origin.includes(host)) {
      return new Response(JSON.stringify({ error: 'Origen no permitido' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const clientIp =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      'unknown';

    if (isRateLimited(clientIp)) {
      return new Response(
        JSON.stringify({ error: 'Demasiadas solicitudes. Espera un minuto.' }),
        {
          status: 429,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    const body = await request.json().catch(() => null);
    const rawUrl = typeof body?.url === 'string' ? body.url : '';
    const id = extractGuideId(rawUrl);

    if (!id) {
      return new Response(
        JSON.stringify({ error: 'URL de guía de Steam no válida' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Verifica que la guía exista y sea pública antes de redirigir
    const html = await fetchSteamGuideHtml(id);
    const guide = parseSteamGuide(id, html);

    return new Response(
      JSON.stringify({
        id: guide.id,
        title: guide.title,
        game: guide.game,
        author: guide.author,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Error al procesar la guía';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
