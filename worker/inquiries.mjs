import { formatRecord, notifyOwner } from './notify.mjs';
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
      (fields.email && fields['联系方式'] && fields.email !== fields['联系方式']) ||
      /[\r\n]/.test(contact + fields.subject + (fields.email || '')) ||
      !(fields.message || fields['精炼摘要'] || fields['行情快照'])) return;
  return fields;
}
async function fileInquiry(request, env, ctx) {
  const fields = await readFields(request).catch(() => null);
  if (!fields) return reply(400);
  const now = new Date().toISOString();
  const receipt = now.slice(0, 10).replaceAll('-', '') + '-' +
    crypto.randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase();
  const record = formatRecord(fields, now);
  await env.ALVIN_INBOX.put(receipt, record, { expirationTtl: ttl });

  // Tabs open before this deploy already send their own notice. Only the new
  // client hands it off to us, so one submission has one notification owner.
  if (request.headers.get('X-Inquiry-Notify') === 'server-v1') {
    const notify = notifyOwner(env, fields, receipt, record, new URL(request.url).origin);
    try {
      ctx.waitUntil(notify);
    } catch {
      // A runtime without waitUntil must not turn a completed write into 503
      // and cause the browser to forward a second copy of this inquiry.
      await notify.catch(() => {});
    }
  }
  return reply(201, receipt);
}
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname !== path) {
      if (url.pathname.startsWith(path + '/')) return reply(404);
      return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found', {status:404});
    }
    if (url.search || !origins.has(url.origin)) return reply(404);
    if (request.method !== 'POST') return reply(405);
    if (request.headers.get('Origin') !== url.origin) return reply(403);
    if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return reply(415);
    try {
      const rate = await env.INQUIRY_RATE.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' });
      if (!rate.success) return reply(429);
      return await fileInquiry(request, env, ctx);
    } catch {
      return reply(503);
    }
  }
};
