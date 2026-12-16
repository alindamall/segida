/* ============================================================
   /api/insta — 인스타그램 최근 게시물 (현장 스냅 페이지용)
   - Netlify 환경 변수 INSTAGRAM_TOKEN(인스타 장기 토큰)으로 최근 게시물을 읽어 JSON으로 반환
   - 토큰이 없거나 만료되면 posts: [] → 사이트에서는 스냅 영역이 조용히 숨겨짐
   - Netlify CDN에 1시간 캐시 → 함수 실행은 시간당 1번 수준 (크레딧 거의 안 씀)
   ============================================================ */
const API = 'https://graph.instagram.com/v21.0';
const LIMIT = 60;
const FIELDS = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp';

const json = (body, cache) => new Response(JSON.stringify(body), {
  headers: {
    'content-type': 'application/json; charset=utf-8',
    ...(cache
      ? { 'cache-control': 'public, max-age=300', 'netlify-cdn-cache-control': 'public, durable, s-maxage=3600, stale-while-revalidate=86400' }
      : { 'cache-control': 'public, max-age=60', 'netlify-cdn-cache-control': 'public, s-maxage=300' }),
  },
});

export default async () => {
  const token = (process.env.INSTAGRAM_TOKEN || '').trim();
  if (!token) return json({ posts: [], error: 'INSTAGRAM_TOKEN 미설정' }, false);
  try {
    const q = (path, params) => fetch(`${API}/${path}?${new URLSearchParams({ ...params, access_token: token })}`).then(r => r.json());
    const [me, media] = await Promise.all([
      q('me', { fields: 'username' }),
      q('me/media', { fields: FIELDS, limit: String(LIMIT) }),
    ]);
    if (media.error) throw new Error(media.error.message || 'Instagram API error');
    const posts = (media.data || [])
      .map(m => ({
        id: m.id,
        type: m.media_type,                                   // IMAGE · VIDEO · CAROUSEL_ALBUM
        img: m.media_type === 'VIDEO' ? (m.thumbnail_url || '') : (m.media_url || ''),
        video: m.media_type === 'VIDEO' ? (m.media_url || '') : '',
        caption: m.caption || '',
        link: m.permalink,
        date: m.timestamp,
      }))
      .filter(p => p.img);
    return json({ username: me.username || '', posts, updated: new Date().toISOString() }, true);
  } catch (e) {
    return json({ posts: [], error: String(e.message || e) }, false);
  }
};

export const config = { path: '/api/insta' };
