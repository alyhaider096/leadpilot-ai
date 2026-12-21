export function publicDomain(website: string) {
  const url = new URL(website);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('Invalid website');
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (!host.includes('.') || host === 'localhost' || host.endsWith('.local') || /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host) || host.includes(':')) throw new Error('Public company domain required');
  return host.startsWith('www.') ? host.slice(4) : host;
}
