// Only the site owner can receive a notification. A visitor can set the reply
// address, never an envelope recipient, the From header, or the subject line.
const owner = 'alvin.ncre@gmail.com';
const formspree = 'https://formspree.io/f/xaejpjaw';
const collection = '三角区房产咨询 · 工具收藏';
const titles = new Map([
  [collection, '工具收藏'],
  ['选镇小结 · 留资', '选镇'],
  ['投资房回报率模拟器 · 留资', '投资房回报率'],
  ['先租还是买 · 留资', '先租还是买'],
  ['以买代租四年对照 · 留资', '以买代租'],
  ['落地 90 天 · 留资', '落地 90 天'],
  ['三角区房产咨询 · 落地现金自测', '落地现金自测'],
  ['邮编行情图 · 行情小结请求', '邮编行情'],
  ['Cary 买房 · 算真月成本', 'Cary 买房'],
  ['Apex 买房 · 算真月成本', 'Apex 买房'],
  ['二手房房检 · 先聊聊', '二手房验房'],
  ['商业店铺 NNN · 租金咨询', '商铺租赁']
]);
function titleFor(subject) {
  return titles.get(subject) || (subject.startsWith('安家剧本留资') ? '安家剧本' : '网站留言');
}
function replyAddress(fields) {
  const email = fields.email || fields['联系方式'] || '';
  if (fields['联系方式'] && fields['联系方式'] !== email) return;
  if (/^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)) return email;
}
export function formatRecord(fields, now) {
  const rows = [now, '咨询　' + fields.subject];
  const labels = {email:'邮箱', message:'内容', '订阅每月更新':'月度更新意向'};
  for (const k of ['称呼','联系方式','email','补充说明','房子情况','店面情况','邮编',
                    '行情快照','message','精炼摘要','订阅每月更新']) {
    if (!fields[k] || (k === 'email' && fields[k] === fields['联系方式'])) continue;
    rows.push((labels[k] || k) + '　' + fields[k]);
  }
  return rows.join('\n\n');
}
function relayFields(fields, receipt, title) {
  const relay = {subject: 'Website inquiry - ' + receipt, receipt};
  const email = replyAddress(fields);
  if (email && email !== owner) relay.email = email;
  else relay.contact = fields['联系方式'] || fields.email;
  if (fields['称呼']) relay.name = fields['称呼'];
  if (fields['订阅每月更新']) relay.monthly = fields['订阅每月更新'];

  // The full preview was already stored. Keep every collection alert brief
  // while retaining the person's own note and the question they prioritized.
  const summary = fields['精炼摘要'] || fields.message || '';
  const parts = [];
  if (fields.subject === collection) {
    const [question] = summary.split('\n\n');
    const items = summary.split('\n\n').filter(s => s.startsWith('【'));
    const count = items.length;
    const names = count <= 3 ? items.map(s => s.slice(1, s.indexOf('】'))).join('、') : '';
    parts.push(fields['补充说明'], question.slice(0,180), names && '收藏：' + names.slice(0,150),
      '完整收藏' + (count ? '（' + count + ' 项）' : '') + '已保存在网站后台。请在 Cloudflare 的 ALVIN_INBOX 按咨询编号查阅，保留 30 天。');
  } else {
    parts.push(fields['补充说明'], fields['房子情况'], fields['店面情况'],
      fields['行情快照'], fields.message, fields['精炼摘要']);
  }
  relay.message = parts.filter(Boolean).join('\n\n');
  return relay;
}
async function sendDirect(binding, sender, fields, subject, text) {
  let timer;
  try {
    const replyTo = replyAddress(fields);
    const result = await Promise.race([
      binding.send({from:sender, to:owner, subject, text, ...(replyTo ? {replyTo} : {})}),
      new Promise((_, reject) => {timer = setTimeout(() => reject(new Error('timeout')), 12000);})
    ]);
    if (!result?.messageId) throw new Error('unconfirmed');
  } finally {
    clearTimeout(timer);
  }
}
async function sendRelay(body, origin, request) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await request(formspree, {
      method:'POST', redirect:'error', signal:controller.signal,
      headers:{'Content-Type':'application/json', Accept:'application/json', Referer:origin+'/'},
      body:JSON.stringify(body)
    });
    if (!response.ok || response.redirected) return false;
    const status = await response.json();
    return status?.ok === true && !status.error && !status.errors?.length && status.spam !== true;
  } finally {
    clearTimeout(timer);
  }
}
export async function notifyOwner(env, fields, receipt, record, origin, request = fetch, canHandOff = () => false) {
  const title = titleFor(fields.subject);
  if (env.OWNER_EMAIL) {
    try {
      await sendDirect(env.OWNER_EMAIL, env.INQUIRY_FROM || 'inquiries@alvinguonc.com',
        fields, '网站咨询 · ' + title + ' · ' + receipt, '咨询编号　' + receipt + '\n\n' + record);
      return 'cloudflare-accepted';
    } catch (error) {
      // Never log provider messages, which may contain contact details.
      const code = /^E_[A-Z_]{2,50}$/.test(error?.code) ? error.code : 'unconfirmed';
      console.warn('inquiry direct mail', receipt, code);
    }
  }
  // Use the originating web form when it is still waiting for our response.
  // A slow failure after the receipt goes out stays with this background job.
  if (canHandOff()) return 'browser-relay';
  try {
    if (await sendRelay(relayFields(fields, receipt, title), origin, request)) return 'relay-accepted';
  } catch { /* Storage remains authoritative even when the provider is unavailable. */ }
  console.warn('inquiry stored, notification unconfirmed', receipt);
  return 'stored-only';
}
