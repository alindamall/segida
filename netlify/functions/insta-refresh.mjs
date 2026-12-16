/* ============================================================
   인스타 토큰 자동 연장 (매주 1회 자동 실행)
   - 인스타 장기 토큰은 60일 동안 안 쓰면 만료됨 → 매주 연장해서 계속 쓰게 함
   - 결과는 Netlify > Logs > Functions > insta-refresh 에서 확인
   ============================================================ */
export default async () => {
  const token = (process.env.INSTAGRAM_TOKEN || '').trim();
  if (!token) { console.log('INSTAGRAM_TOKEN 미설정 — 건너뜀'); return; }
  const r = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`);
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) { console.log('연장 실패:', j.error ? j.error.message : r.status); return; }
  const days = Math.round((j.expires_in || 0) / 86400);
  if (j.access_token !== token) console.log(`⚠️ 새 토큰이 발급됐어요. Netlify 환경 변수 INSTAGRAM_TOKEN을 새 값으로 바꿔 주세요. (유효 ${days}일)`);
  else console.log(`연장 완료 — 앞으로 ${days}일 유효`);
};

export const config = { schedule: '@weekly' };
