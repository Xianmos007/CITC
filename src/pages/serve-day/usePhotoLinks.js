import { useEffect, useRef, useState } from 'react';

/** Links to private photos, fetched as needed and kept while they work. */
export function usePhotoLinks(backend, paths) {
  const [links, setLinks] = useState({});
  const asked = useRef(new Set());
  const want = paths.join('|');
  useEffect(() => {
    const need = want.split('|').filter((p) => p && !asked.current.has(p));
    if (!need.length) return;
    need.forEach((p) => asked.current.add(p));
    backend.photoLinks(need).then(
      (got) => setLinks((old) => ({ ...old, ...got })),
      () => need.forEach((p) => asked.current.delete(p))
    );
  }, [backend, want]);
  return links;
}
