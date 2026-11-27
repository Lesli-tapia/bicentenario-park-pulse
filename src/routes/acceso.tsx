import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { accessLink } from "@/parque/access-link";
import { QrCode } from "@/parque/QrCode";

const title = "QR de acceso · Parque Bicentenario";
const description = "Genera el código QR con el que los visitantes abren la guía del evento.";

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
  const [address, setAddress] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const generate = () => {
    const next = accessLink(address);
    setLink(next);
    setMessage(next ?? "Introduce una dirección de red válida, distinta de localhost.");
  };

  return (
    <div className="pb">
      <main>
        <h1>QR de acceso al evento</h1>
        <label>
          Dirección de la aplicación en la red privada
          <input
            id="url"
            type="url"
            placeholder="http://192.168.1.10:8080"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </label>
        <button id="generate" onClick={generate}>
          Generar QR
        </button>
        <p id="message" role="status">
          {message}
        </p>
        {link && <QrCode text={link} label="Código QR de acceso" />}
      </main>
    </div>
  );
}
