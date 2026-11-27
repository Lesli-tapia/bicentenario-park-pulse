// QR codes for printing: black modules on a white background with a 4-module quiet zone.
const QUIET = 4;

/** The QR pattern for a text, as rows of dark (true) and light (false) modules. */
export async function qrModules(text: string): Promise<boolean[][]> {
  const { default: qrcode } = await import("qrcode-generator");
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  return Array.from({ length: count }, (_, row) =>
    Array.from({ length: count }, (_, col) => qr.isDark(row, col)),
  );
}

/** Vector file: scales to any print size without losing sharpness. */
export function qrSvg(modules: boolean[][], title?: string): string {
  const size = modules.length + QUIET * 2;
  let path = "";
  modules.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) path += `M${x + QUIET} ${y + QUIET}h1v1h-1z`;
    }),
  );
  const label = title ? `<title>${title.replace(/[<>&]/g, "")}</title>` : "";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="1024" height="1024" shape-rendering="crispEdges">` +
    `${label}<rect width="${size}" height="${size}" fill="#ffffff"/><path fill="#000000" d="${path}"/></svg>`
  );
}

/** Pixels per module so the image is at least `minSize` pixels wide, with whole-pixel modules. */
export function qrPngScale(moduleCount: number, minSize = 2048): number {
  return Math.ceil(minSize / (moduleCount + QUIET * 2));
}

/** Image file of at least 2048 px (about 17 cm at 300 dpi). Browser only. */
export function qrPng(modules: boolean[][], minSize = 2048): Promise<Blob> {
  const scale = qrPngScale(modules.length, minSize);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = (modules.length + QUIET * 2) * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("canvas unavailable"));
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#000000";
  modules.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) ctx.fillRect((x + QUIET) * scale, (y + QUIET) * scale, scale, scale);
    }),
  );
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("png failed"))), "image/png"),
  );
}
