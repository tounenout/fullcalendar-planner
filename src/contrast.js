// Calcul WCAG de la luminance sRGB.
// Renvoie le noir ou le blanc ayant le meilleur contraste avec ce fond.
export function relativeLuminance(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return 1;

  const linear = [1, 3, 5].map((position) => {
    const channel = parseInt(hex.slice(position, position + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function preferredTextColor(background) {
  const luminance = relativeLuminance(background);
  const contrastWithBlack = (luminance + 0.05) / 0.05;
  const contrastWithWhite = 1.05 / (luminance + 0.05);
  return contrastWithBlack >= contrastWithWhite ? '#000000' : '#ffffff';
}
