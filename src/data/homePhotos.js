// ============================================================
// HOME PAGE PHOTOS
// Bundled with the site. To change one, drop a new .jpg in
// src/assets/photos/ and point the import at it. Each photo is
// used on one page only.
// ============================================================
import cuttingVines from '../assets/photos/cutting-vines.jpg';
import digging from '../assets/photos/digging.jpg';
import alongFence from '../assets/photos/along-fence.jpg';
import stringTrimmer from '../assets/photos/string-trimmer.jpg';
import trimmingHedge from '../assets/photos/trimming-hedge.jpg';
import clearingSidewalk from '../assets/photos/clearing-sidewalk.jpg';

// The row under "Serve Day, September 19". Shape and offset are purely
// visual (aspect ratio, how far down the photo sits, focal point).
export const photoRow = [
  { src: cuttingVines, alt: 'Two volunteers cutting vines back from a tree', ar: '4/5', off: 0, pos: '16% 50%', speed: -0.05 },
  { src: digging, alt: 'A volunteer kneeling on the grass, working in a hole beside a driveway', ar: '1/1', off: 56, pos: '58% 50%', speed: 0.06 },
  { src: alongFence, alt: 'A volunteer trimming along a wooden fence', ar: '4/5', off: 12, pos: '68% 50%', speed: -0.08 },
  { src: stringTrimmer, alt: 'A volunteer cutting tall grass with a string trimmer', ar: '1/1', off: 72, pos: '62% 50%', speed: 0.05 },
  { src: trimmingHedge, alt: 'A volunteer trimming a tall hedge', ar: '4/5', off: 24, pos: '24% 50%', speed: -0.04 },
];

// Behind the Serve Day block.
export const serveDayPhoto = clearingSidewalk;
