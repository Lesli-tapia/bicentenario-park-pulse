import { useEffect, useState } from "react";

/** Draws a QR code in the browser; nothing is sent to a server. */
export function QrCode({ text, label }: { text: string; label?: string }) {
  const [svg, setSvg] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    import("qrcode-generator")
      .then(({ default: qrcode }) => {
        const qr = qrcode(0, "M");
        qr.addData(text);
        qr.make();
        if (current) {
          setSvg(qr.createSvgTag({ cellSize: 4, margin: 4, scalable: true }));
          setFailed(false);
        }
      })
      .catch(() => {
        if (current) setFailed(true);
      });
    return () => {
      current = false;
    };
  }, [text]);

  if (failed)
    return (
      <div className="qr" id="qr" aria-label={label}>
        No se pudo generar el QR.
      </div>
    );
  return (
    <div className="qr" id="qr" aria-label={label} dangerouslySetInnerHTML={{ __html: svg }} />
  );
}
