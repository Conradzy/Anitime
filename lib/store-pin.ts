export function storePinImage(crop: string) {
  const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 128;
  const c = canvas.getContext('2d')!;
  // Reference style: solid forest-green tile, lime border and line artwork.
  c.fillStyle = '#174B28';
  c.strokeStyle = '#A7C641'; c.lineWidth = 7;
  c.beginPath(); c.roundRect(7, 7, 114, 114, 34); c.fill(); c.stroke();
  const storefront = new Path2D('M33 53L40 34H88L95 53Z M38 55V91H90V55 M51 36L48 53 M65 36V53 M78 36L82 53 M49 90V69H63V90');
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.lineWidth = 4; c.stroke(storefront);
  // Small monochrome crop emblem in the shop window keeps the palette uniform.
  const crops: Record<string, string> = {
    Banana: 'M73 65Q69 82 84 83Q89 80 87 76Q77 80 76 65 M73 65L76 65',
    Copra: 'M72 72Q78 63 86 72L86 79Q79 88 72 79Z M75 72Q79 76 83 72',
    Corn: 'M76 68Q80 62 84 68L84 80Q80 87 76 80Z M80 69V80 M73 74L76 82 M87 74L84 82',
    Pineapple: 'M75 73Q80 68 85 73L85 81Q80 87 75 81Z M80 70L75 64 M80 70V63 M80 70L85 64',
  };
  c.lineWidth = 2.5; c.stroke(new Path2D(crops[crop] || crops.Copra));
  return canvas.toDataURL();
}
