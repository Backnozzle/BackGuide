const STEAM_GUIDE_HOST = 'steamcommunity.com';
const STEAM_GUIDE_PATH = '/sharedfiles/filedetails/';

export function extractGuideId(input: string): string | null {
  try {
    const parsed = new URL(input.trim());
    if (parsed.hostname !== STEAM_GUIDE_HOST && parsed.hostname !== `www.${STEAM_GUIDE_HOST}`) {
      return null;
    }
    if (!parsed.pathname.startsWith(STEAM_GUIDE_PATH)) {
      return null;
    }
    const id = parsed.searchParams.get('id');
    if (!id || !/^\d+$/.test(id)) {
      return null;
    }
    return id;
  } catch {
    return null;
  }
}

export function buildSteamGuideUrl(id: string): string {
  return `https://steamcommunity.com/sharedfiles/filedetails/?id=${id}`;
}
