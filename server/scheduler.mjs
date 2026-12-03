export default {
  async scheduled(_event, env, ctx) {
    if (!env.SITE_URL || !env.JOB_SECRET) throw new Error('Scheduler configuration missing');
    ctx.waitUntil((async () => {
      const response = await fetch(new URL('/api/internal/tick', env.SITE_URL), { method: 'POST', headers: { Authorization: 'Bearer ' + env.JOB_SECRET }, signal: AbortSignal.timeout(110000) });
      if (!response.ok) throw new Error('SOFIZAR_JOBS_HTTP_' + response.status);
    })());
  },
};
