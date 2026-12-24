// ============================================================
// PHOTOS ON THE INNER PAGES
// Bundled with the site. Each page header shows three, overlapping.
// `pos` is the focal point if a photo is cropped (x% y%). Each photo
// is used on one page only.
// ============================================================
import beforeWork from '../assets/photos/before-work.jpg';
import carryingChainsaw from '../assets/photos/carrying-chainsaw.jpg';
import cuttingBrush from '../assets/photos/cutting-brush.jpg';
import washingHouse from '../assets/photos/washing-house.jpg';
import closetDoor from '../assets/photos/closet-door.jpg';
import patchingWall from '../assets/photos/patching-wall.jpg';
import baggingLeaves from '../assets/photos/bagging-leaves.jpg';
import pullingWeeds from '../assets/photos/pulling-weeds.jpg';
import gardenBed from '../assets/photos/garden-bed.jpg';
import coilingHose from '../assets/photos/coiling-hose.jpg';

export const pagePhotos = {
  who: [
    { src: beforeWork, alt: 'Volunteers standing together indoors before the work starts', pos: '60% 40%' },
    { src: carryingChainsaw, alt: 'A volunteer carrying a chainsaw across a yard', pos: '16% 45%' },
    { src: cuttingBrush, alt: 'A volunteer cutting brush with loppers', pos: '35% 60%' },
  ],
  partners: [
    { src: closetDoor, alt: 'A volunteer fitting a closet door', pos: '55% 40%' },
    { src: patchingWall, alt: 'A volunteer patching a wall', pos: '35% 40%' },
    { src: baggingLeaves, alt: 'Two volunteers bagging leaves beside a yellow house', pos: '52% 60%' },
  ],
  volunteer: [
    { src: pullingWeeds, alt: 'Volunteers pulling weeds and raking behind a house', pos: '50% 50%' },
    { src: gardenBed, alt: 'Volunteers pulling weeds in an overgrown garden bed', pos: '50% 50%' },
    { src: coilingHose, alt: 'A volunteer coiling a hose in a front yard', pos: '60% 50%' },
  ],
};

// The wide photo partway down "Who we are".
export const whoBand = {
  src: washingHouse,
  alt: 'A volunteer pressure-washing the side of a house',
  caption: 'Serve Day, January 24, 2026',
};
