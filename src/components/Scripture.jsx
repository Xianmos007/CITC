// Sets "Lord" in small capitals, as the ESV prints it in Jeremiah 29:7.
export function Scripture({ text }) {
  return String(text || '')
    .split(/\b(Lord)\b/)
    .map((part, i) => (part === 'Lord' ? <span key={i} className="small-caps">Lord</span> : part));
}
