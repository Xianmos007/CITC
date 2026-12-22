import { TN } from './logic.js';

// Words, dates and links for the Serve Day screens.
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const asDate = (d) => new Date(`${d}T12:00:00`);
export const longDay = (d) => asDate(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
export const fullDay = (d) => asDate(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
export function daysUntil(d, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  return Math.round((asDate(d) - today) / 864e5);
}

export function ago(iso) {
  if (!iso) return 'not yet';
  const min = Math.round((Date.now() - new Date(iso)) / 60000);
  if (min < 2) return 'just now';
  if (min < 60) return `${min} minutes ago`;
  const d = new Date(iso);
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  if (d.toDateString() === new Date().toDateString()) return `today at ${time}`;
  return `${d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })} at ${time}`;
}

const place = (addr) => (/titusville|,\s*fl\b|\b3\d{4}\b|mims|cocoa|merritt/i.test(addr) ? addr : `${addr}, Titusville, FL`);
export const fullAddress = (addr) => (addr.trim() ? place(addr.trim()) : '');
export const mapLink = (addr) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place(addr))}`;
export const mapFrame = (addr) => `https://www.google.com/maps?q=${encodeURIComponent(place(addr))}&z=16&output=embed`;
export const telLink = (phone) => `tel:${phone.replace(/[^\d+]/g, '')}`;

/** Tools as a short line: "ladder, rake × 2" */
export const toolLine = (tools) => Object.entries(tools).filter(([, q]) => q).map(([t, q]) => (TN[t] || t).toLowerCase() + (q > 1 ? ` × ${q}` : '')).join(', ');

/** Open a screen of the app: go('properties/123') */
export const go = (hash) => { window.location.hash = hash; };
