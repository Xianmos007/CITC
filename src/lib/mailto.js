// The team's email address and mailto: links to it.

export const teamEmail = 'cristian.m@trinityfla.org';

const encode = (value) => encodeURIComponent(value).replace(/'/g, '%27');

export function mailtoHref(subject, body) {
  const params = [];
  if (subject) params.push(`subject=${encode(subject)}`);
  if (body) params.push(`body=${encode(body)}`);
  return `mailto:${teamEmail}${params.length ? `?${params.join('&')}` : ''}`;
}
