function hashColorFromId(id) {
  let hash = 0;

  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }

  const hue = Math.abs(hash) % 360;
  const saturation = 55;
  const lightness = 48;

  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}


export default hashColorFromId;