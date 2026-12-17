// A crop is where the picture sits inside its 16:10 frame (x and y in percent) and how far it is zoomed (1 to 3).
// The admin editor and the public site both use this, so what you see in the editor is what visitors get.
export const cropOf = (crops, id) => ({ x: 50, y: 0, z: 1, ...(crops && crops[id]) });

export const cropStyle = (c) => ({
  objectPosition: `${c.x}% ${c.y}%`,
  transformOrigin: `${c.x}% ${c.y}%`,
  transform: c.z > 1 ? `scale(${c.z})` : undefined,
});
