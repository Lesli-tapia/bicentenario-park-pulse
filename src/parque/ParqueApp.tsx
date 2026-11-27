import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { events } from "./events";
import { Icon } from "./Icon";
import { eventImageUrl } from "./media";
import { ParqueShell } from "./ParqueShell";
import { QrCode } from "./QrCode";
import { RouteMap } from "./RouteMap";
import { DEMO_STEPS, RECOMMEND_TAGS, VisitEngine, type Action } from "./visit-engine";

const EngineContext = createContext<VisitEngine | null>(null);

function Act({
  action,
  className,
  children,
}: {
  action: Action;
  className?: string;
  children: ReactNode;
}) {
  const engine = useContext(EngineContext);
  return (
    <button className={className} onClick={() => engine?.act(action)}>
      {children}
    </button>
  );
}

const noopSubscribe = () => () => {};
const zero = () => 0;

export function ParqueApp() {
  // The visit lives in the visitor's browser, so the engine starts after the page loads.
  const [engine, setEngine] = useState<VisitEngine | null>(null);
  useEffect(() => {
    const created = new VisitEngine();
    setEngine(created);
    return () => created.destroy();
  }, []);
  useSyncExternalStore(engine?.subscribe ?? noopSubscribe, engine?.getVersion ?? zero, zero);

  const screen = engine?.screen ?? "";
  const playing = engine?.audio.active ?? false;

  return (
    <ParqueShell
      after={
        engine && screen ? (
          <>
            {screen !== "ruta" && (
              <button
                id="assist"
                className={playing ? "assist playing" : "assist"}
                aria-label={playing ? "Detener audio" : "Escuchar información"}
                aria-pressed={playing}
                onClick={() => engine.assistance()}
              >
                {playing ? <span className="stop-icon" /> : <Icon kind="voice" />}
              </button>
            )}
            {engine.demo && (
              <aside id="demo">
                <details>
                  <summary>Controles de demostración</summary>
                  {DEMO_STEPS.map((label, i) => (
                    <button key={label} onClick={() => engine.demoStep(i)}>
                      {label}
                    </button>
                  ))}
                </details>
              </aside>
            )}
          </>
        ) : null
      }
    >
      <main id="app" key={screen}>
        {engine && screen ? (
          <EngineContext.Provider value={engine}>
            <Screen engine={engine} />
            <p id="audio-text" className="audio-text" role="status">
              {engine.audioText}
            </p>
          </EngineContext.Provider>
        ) : null}
      </main>
    </ParqueShell>
  );
}

function Screen({ engine }: { engine: VisitEngine }) {
  const { event, state } = engine;
  switch (engine.screen) {
    case "evento": {
      const average = engine.average();
      const stars = Math.round(average);
      return (
        <>
          <img
            className="hero"
            src={eventImageUrl(event.id)}
            alt={event.name}
            width={982}
            height={798}
            fetchPriority="high"
          />
          <div className="rating" aria-label="Valoración del evento">
            {"★".repeat(stars)}
            {"☆".repeat(5 - stars)}
          </div>
          <p className="status">Valoración local: {average.toFixed(1)} de 5</p>
          <h1>{event.name}</h1>
          <div className="category">{event.category}</div>
          <p className="description">{event.description}</p>
          <div className="chips">
            {event.tags.map((tag) => (
              <span className="chip" key={tag}>
                {tag}
              </span>
            ))}
          </div>
          <p id="crowd" className="status" aria-live="polite">
            {engine.crowdText()}
          </p>
          <p className="status">
            A pie: {event.walk} min · {event.place} · {event.accessibility} · {event.time}
          </p>
          <h2>¡ESCOGE TU RUTA!</h2>
          <RouteMap event={event} origin={engine.origin} />
          <div className="actions">
            <Act action="walk" className="teal">
              <Icon kind="walk" /> CAMINAR AL LUGAR
            </Act>
            <Act action="ride" className="primary">
              <Icon kind="bus" /> SOLICITAR TRANSPORTE
            </Act>
          </div>
        </>
      );
    }
    case "transporte":
      return (
        <>
          <h1>TU TRANSPORTE</h1>
          <i>{event.name}</i>
          {state.request ? (
            <QrCode text={JSON.stringify(state.request)} label="Código QR de transporte" />
          ) : (
            <div className="qr" id="qr" aria-label="Código QR de transporte">
              Solicita el transporte desde el evento.
            </div>
          )}
          <p className="center">
            Muestra este QR cuando
            <br />
            llegue tu transporte
          </p>
          <div className="center">
            <span className="chip">Tiempo estimado: {event.wait} min</span>
            <p className="transport" aria-label="Transporte">
              <Icon kind="bus" />
            </p>
            <Act action="home">VOLVER AL EVENTO</Act>
          </div>
        </>
      );
    case "ruta":
      return (
        <>
          <h1>{event.name}</h1>
          <p>
            Sigue el camino en la pantalla para llegar a tu destino o presiona el botón inferior
            para escuchar la ruta guiada.
          </p>
          <div className="chips">
            <span className="chip">Ruta: {event.walk} min</span>
            <span className="chip">Sin escaleras</span>
          </div>
          <RouteMap large event={event} origin={engine.origin} />
          <Act action="voice" className="teal">
            <Icon kind="voice" />
            {engine.audio.routeEnabled ? " DETENER INDICACIONES" : " INDICACIONES POR VOZ"}
          </Act>
          <div id="instructions">
            {engine.showInstructions && (
              <ol>
                {engine.instructions.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ol>
            )}
          </div>
          <Act action="home" className="skip">
            VOLVER AL EVENTO
          </Act>
        </>
      );
    case "verificado":
      return (
        <div className="center spaced confirmation">
          <div className="check">✓</div>
          <h1>TU TRANSPORTE HA SIDO VERIFICADO CON ÉXITO</h1>
          <p>Todo está listo para continuar hacia tu destino.</p>
        </div>
      );
    case "llegada":
      return (
        <div className="center spaced confirmation">
          <div className="check">
            <Icon kind="pin" />
          </div>
          <h1>¡HAS LLEGADO A TU DESTINO!</h1>
          <p>Disfruta de {event.name}.</p>
        </div>
      );
    case "valoracion":
      return (
        <div className="center spaced">
          <div className="stars" role="group" aria-label="Valora de una a cinco estrellas">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                aria-label={`${n} estrellas`}
                aria-pressed={state.rating === n}
                onClick={() => engine.setRating(n)}
              >
                {n <= state.rating ? "★" : "☆"}
              </button>
            ))}
          </div>
          <h1>
            ¡GRACIAS POR
            <br />
            PARTICIPAR!
          </h1>
          <p>¿Recomiendas este evento?</p>
          <p id="error" className="error" role="status">
            {engine.error}
          </p>
          <div className="actions">
            <Act action="yes" className="teal">
              SÍ, LO RECOMIENDO
            </Act>
            <Act action="no" className="primary">
              NO, ESTA VEZ
            </Act>
          </div>
          <Act action="skip-rating" className="skip">
            Omitir
          </Act>
        </div>
      );
    case "etiquetas":
      return (
        <div className="center spaced">
          <h1>
            ¿POR QUÉ LO
            <br />
            RECOMIENDAS?
          </h1>
          <p>Elige las opciones que más te gusten</p>
          <div className="tags">
            {RECOMMEND_TAGS.map((tag) => {
              const chosen = state.tags.includes(tag);
              return (
                <button key={tag} aria-pressed={chosen} onClick={() => engine.toggleTag(tag)}>
                  {chosen ? "✓ " : ""}
                  {tag}
                </button>
              );
            })}
          </div>
          <div className="actions">
            <Act action="tags" className="primary">
              CONTINUAR
            </Act>
          </div>
          <Act action="skip-tags" className="skip">
            Omitir
          </Act>
        </div>
      );
    case "gracias":
      return (
        <div className="center spaced">
          <div className="check">✓</div>
          <h1>¡GRACIAS!</h1>
          <p>{state.review ? "Tu opinión nos ayudará a mejorar" : "Gracias por tu atención"}</p>
          <div className="actions">
            <Act action="more" className="primary">
              ¿QUIERES CONOCER MÁS?
            </Act>
          </div>
          <Act action="finish" className="skip">
            Omitir
          </Act>
          <p id="finished" role="status">
            {engine.finishedText}
          </p>
        </div>
      );
    case "recomendaciones":
      return (
        <>
          <h1>
            ¿QUIERES SEGUIR
            <br />
            EXPLORANDO?
          </h1>
          <p>Creemos que estos lugares podrían interesarte</p>
          {events
            .filter((e) => e.id !== event.id)
            .map((e) => (
              <article
                className="card"
                role="button"
                tabIndex={0}
                key={e.id}
                aria-label={`Visitar ${e.name}`}
                onClick={() => engine.selectEvent(e.id)}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter" || ev.key === " ") {
                    ev.preventDefault();
                    engine.selectEvent(e.id);
                  }
                }}
              >
                <div className="event-photo">
                  <img
                    src={eventImageUrl(e.id)}
                    alt={e.name}
                    loading="lazy"
                    width={982}
                    height={798}
                    style={{ objectPosition: e.position }}
                  />
                </div>
                <div className="event-info">
                  <h2>{e.name}</h2>
                  <p>
                    <Icon kind="pin" /> {e.place}
                  </p>
                  <p>
                    <Icon kind="clock" /> {e.time}
                  </p>
                  <p>
                    <Icon kind="person" /> Afluencia {e.crowd.toLowerCase()}
                  </p>
                </div>
              </article>
            ))}
          <p className="status">Agenda ficticia para esta demostración.</p>
        </>
      );
    default:
      return null;
  }
}
