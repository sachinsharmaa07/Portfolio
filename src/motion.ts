// The camera and HTML controls share one projected coordinate system.
// Lens shift pans a cropped viewport without uncovering the back of a prop.
export const pose = { progress: 0, scale: 1, z: 1200, shift: 0 };
export function frame(progress: number, pan = 0) {
  const w = innerWidth,
    h = innerHeight;
  const start = Math.max(w / 1666, Math.min(h / 891, w / 615));
  const end = Math.max(w / 481, h / 266);
  const scale = start * Math.pow(end / start, progress);
  const z = 1200 * (0.94 + (0.06 * start) / scale);
  const bound = Math.max(0, 830 * start - w / 2);
  const shift = Math.min(bound, Math.max(-bound, pan)) * (1 - progress);
  Object.assign(pose, { progress, scale, z, shift });
  const el = document.getElementById("projection");
  if (el)
    el.style.transform =
      "translate(" + (-834 + shift) + "px,-447px) scale(" + scale + ")";
  return shift;
}
