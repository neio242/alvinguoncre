// The website can file an inquiry but can never list, read or modify one.
// Authorized staff use the Cloudflare KV dashboard. No PII in keys, URLs or logs.
const path = '/api/inquiries';
const headers = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer'
};
const origins = new Set(['https://alvinguonc.com', 'https://www.alvinguonc.com']);
const ttl = 30 * 86400;
const byteLimit = 64 * 1024;
const limits = {
  subject: 180, email: 254, '联系方式': 254, '称呼': 120,
  message: 20000, '精炼摘要': 20000, '补充说明': 6000, '订阅每月更新': 4,
  '邮编': 10, '行情快照': 4000, '房子情况': 6000, '店面情况': 6000
};
function reply(status, receipt) {
  return Response.json(receipt ? { saved: true, receipt } : { saved: false }, { status, headers });
}
async function readFields(request) {
  if (!request.body || Number(request.headers.get('content-length')) > byteLimit) return;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0, text = '';
  for await (const part of request.body) {
    size += part.byteLength;
    if (size > byteLimit) return;
    text += decoder.decode(part, { stream: true });
  }
  const raw = JSON.parse(text + decoder.decode());
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return;
  const fields = {};
  for (const [k, value] of Object.entries(raw)) {
    if (k === '_gotcha' && value === '') continue;
    if (!Object.hasOwn(limits, k) || typeof value !== 'string' ||
        value.length > limits[k] || /[\0-\x08\x0b\x0c\x0e-\x1f]/.test(value)) return;
    if (value.trim()) fields[k] = value.trim().replace(/\r\n?/g, '\n');
  }
  const contact = fields['联系方式'] || fields.email;
  if (!fields.subject || !contact || contact.length < 2 ||
      /[\r\n]/.test(contact + fields.subject + (fields.email || '')) ||
      !(fields.message || fields['精炼摘要'] || fields['行情快照'])) return;
  return fields;
}
async function fileInquiry(request, env) {
  const fields = await readFields(request).catch(() => null);
  if (!fields) return reply(400);
  const now = new Date().toISOString();
  const receipt = now.slice(0, 10).replaceAll('-', '') + '-' +
    crypto.randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase();
  const labels = { subject: '咨询', email: '邮箱', message: '内容' };
  const lines = Object.entries(fields).map(([k, v]) => (labels[k] || k) + '　' + v);
  // Only acknowledge after the storage API completes. Never trust a client-supplied key.
  await env.ALVIN_INBOX.put(receipt, [now, ...lines].join('\n\n'), { expirationTtl: ttl });
  return reply(201, receipt);
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== path && url.pathname !== path + '/check') {
      if (url.pathname.startsWith(path + '/')) return reply(404);
      return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found', {status:404});
    }
    if (url.search || !origins.has(url.origin)) return reply(404);
    if (url.pathname.endsWith('/check') && request.method === 'GET') {
      return new Response(`<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="robots" content="noindex"><title>咨询存储自检</title><body><button>测试临时存储</button><p>只写入固定测试标记，2 分钟后过期。不发送邮件。</p><script>const b=document.querySelector('button');b.onclick=async()=>{b.disabled=true;try{const res=await fetch(location.pathname,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});const d=await res.json();document.querySelector('p').textContent=d.verified?'临时标记已写入并成功读回。未发信。':'未验证 '+res.status}finally{b.disabled=false}}</script></body></html>`, { headers:{...headers,'Content-Type':'text/html; charset=utf-8', 'Content-Security-Policy':"default-src 'none'; connect-src 'self'; script-src 'unsafe-inline'; frame-ancestors 'none'" } });
    }
    if (request.method !== 'POST') return reply(405);
    if (request.headers.get('Origin') !== url.origin) return reply(403);
    if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return reply(415);
    try {
      const rate = await env.INQUIRY_RATE.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' });
      if (!rate.success) return reply(429);
      if (url.pathname.endsWith('/check')) {
        const marker = 'KV-check-' + crypto.randomUUID();
        await env.ALVIN_INBOX.put(marker,'ok',{expirationTtl:120});
        return Response.json({verified:await env.ALVIN_INBOX.get(marker) === 'ok'}, {headers});
      }
      return await fileInquiry(request, env);
    } catch {
      return reply(503);
    }
  }
};
