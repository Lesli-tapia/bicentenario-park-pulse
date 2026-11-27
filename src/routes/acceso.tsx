import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { accessLink, publicAddress } from "@/parque/access-link";
import { events } from "@/parque/events";
import { qrModules, qrPng, qrSvg } from "@/parque/qr-export";

const title = "QR de acceso a los eventos · Parque Bicentenario";
const description = "Códigos QR con los que los visitantes abren la descripción de cada evento.";

export const Route = createFileRoute("/acceso")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Acceso,
});

function Acceso() {
  // The address is only known in the browser, so the codes appear after the page loads.
  const [address, setAddress] = useState<string | null>(null);
  useEffect(() => setAddress(publicAddress(window.location.origin)), []);

  return (
    <div className="pb">
      <main className="access">
        <h1>QR de acceso a los eventos</h1>
        <p>
          Cada código abre directamente la descripción de su evento.
          {address && (
            <>
              {" "}
              Dirección de la aplicación: <strong id="address">{address}</strong>
            </>
          )}
        </p>
        {address && (
          <div className="access-grid">
            {events.map((event) => (
              <AccessCode key={event.id} address={address} id={event.id} name={event.name} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function save(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function AccessCode({ address, id, name }: { address: string; id: string; name: string }) {
  const link = accessLink(address, id);
  const [modules, setModules] = useState<boolean[][] | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!link) return;
    let current = true;
    qrModules(link)
      .then((next) => current && setModules(next))
      .catch(() => current && setMessage("No se pudo generar el QR."));
    return () => {
      current = false;
    };
  }, [link]);

  if (!link) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setMessage("Enlace copiado.");
    } catch {
      setMessage("No se pudo copiar; selecciona el enlace y cópialo manualmente.");
    }
  };
  const downloadSvg = () => {
    if (modules) save(new Blob([qrSvg(modules, name)], { type: "image/svg+xml" }), `qr-${id}.svg`);
  };
  const downloadPng = async () => {
    if (!modules) return;
    try {
      save(await qrPng(modules), `qr-${id}.png`);
    } catch {
      setMessage("No se pudo crear el PNG.");
    }
  };

  return (
    <section className="access-code" data-event={id} aria-label={name}>
      <h2>{name}</h2>
      <div
        className="qr"
        role="img"
        aria-label={`Código QR de ${name}`}
        dangerouslySetInnerHTML={{ __html: modules ? qrSvg(modules) : "" }}
      />
      <a className="access-link" href={link}>
        {link}
      </a>
      <div className="access-actions">
        <button onClick={copy}>Copiar enlace</button>
        <button onClick={downloadPng} disabled={!modules}>
          Descargar PNG
        </button>
        <button onClick={downloadSvg} disabled={!modules}>
          Descargar SVG
        </button>
      </div>
      <p role="status">{message}</p>
    </section>
  );
}
