import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { events } from "./events";
import { Icon } from "./Icon";
import { eventImageUrl, projectImageStyle } from "./media-runtime";
import { ParqueShell } from "./ParqueShell";
import { QrCode } from "./QrCode";
import { RouteMap } from "./RouteMap";
import { DEMO_STEPS, VisitEngine, type Action } from "./visit-engine";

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
function TravelButton({ action }: { action: "walk" | "ride" }) {
  return (
    <Act action={action} className={action === "walk" ? "teal" : "primary"}>
      <Icon kind={action === "walk" ? "walk" : "bus"} />
      <span>{action === "walk" ? "CAMINAR AL LUGAR" : "SOLICITAR TRANSPORTE"}</span>
      <svg
        className="travel-arrow"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 12h14m-6-6 6 6-6 6" />
      </svg>
    </Act>
  );
}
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
      onBack={
        (screen === "ruta" || screen === "transporte") && engine
          ? () => engine.act("home")
          : undefined
      }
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
      <main id="app" className={screen === "ruta" ? "walking-screen" : undefined} key={screen}>
        {engine && screen ? (
          <EngineContext.Provider value={engine}>
            <Screen engine={engine} />
          </EngineContext.Provider>
        ) : null}
      </main>
    </ParqueShell>
  );
}

/** One-line card title that fades out at the edge when the name does not fit. */
function CardTitle({ name }: { name: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [overflowing, setOverflowing] = useState(false);
  useEffect(() => {
    const title = ref.current;
    if (title) setOverflowing(title.scrollWidth > title.clientWidth + 1);
  }, [name]);
  return (
    <h2 ref={ref} title={name} className={overflowing ? "overflowing-title" : undefined}>
      {name}
    </h2>
  );
}

function Screen({ engine }: { engine: VisitEngine }) {
  const { event, state } = engine;
  switch (engine.screen) {
    case "evento": {
      const results = engine.results();
      const stars = Math.round(results.rating ?? 0);
      return (
        <>
          {eventImageUrl(event.id) ? (
            <img
              className={event.walkOnly ? "hero project-hero" : "hero"}
              src={eventImageUrl(event.id)}
              style={projectImageStyle(event.id)}
              alt={event.name}
              width={982}
              height={798}
              fetchPriority="high"
            />
          ) : (
            <div className="hero" aria-hidden="true" />
          )}
          <div id="event-rating" className="rating" aria-label="Valoración del evento">
            {"★".repeat(stars)}
            {"☆".repeat(5 - stars)}
          </div>
          <p id="rating-label" className="status event-rating-note">
            {engine.ratingLabel()}
          </p>
          <h1>{event.name}</h1>
          <div className="category">Evento {event.category.toLowerCase()}</div>
          <p className="description">{event.description}</p>
          <div className="chips main-tags" id="main-tags" key={results.mainTags.join("|")}>
            {results.mainTags.map((tag) => (
              <span className="chip" key={tag}>
                {tag}
              </span>
            ))}
          </div>
          <div className="event-secondary">
            <p id="crowd" className="status" aria-live="polite">
              {engine.crowdText()}
            </p>
            <p className="status">
              A pie: {event.walk} {event.walkOnly ? "pasos" : "min"} · {event.place} ·{" "}
              {event.accessibility} · {event.time}
              {event.provisional ? " · Información y ruta provisionales" : ""}
            </p>
          </div>
          <h2>¡ESCOGE TU RUTA!</h2>
          {event.walkOnly && (
            <p className="status">
              Las indicaciones comienzan en A nuestro ritmo, de espaldas a la entrada del auditorio.
              Regresa a ese punto antes de iniciar. Los pasos son aproximados y dependen de cada
              persona.
            </p>
          )}
          <RouteMap event={event} origin={engine.origin} />
          <div className="actions travel-actions">
            <TravelButton action="walk" />
            {!event.walkOnly && <TravelButton action="ride" />}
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
            <span className="chip">
              {event.walkOnly ? `A pie: ${event.walk} pasos` : `Ruta: ${event.walk} min`}
            </span>
            <span className="chip">{event.accessibility}</span>
          </div>
          {event.walkOnly && (
            <p className="status">
              Inicio: A nuestro ritmo, de espaldas a la entrada. Pasos aproximados. La animación
              muestra las indicaciones; confirma tu llegada cuando estés en el destino.
            </p>
          )}
          <RouteMap large event={event} origin={engine.origin} />
          <div
            className={
              event.walkOnly ? "navigation-controls project-navigation" : "navigation-controls"
            }
          >
            <Act action="voice" className="teal navigation-voice">
              <Icon kind="voice" />
              {engine.audio.routeEnabled
                ? engine.audio.active
                  ? " PAUSAR INDICACIONES"
                  : " REANUDAR INDICACIONES"
                : " INDICACIONES POR VOZ"}
            </Act>
            <div id="instructions" aria-live="polite" aria-atomic="true">
              <p className="navigation-progress-label">
                INDICACIÓN {engine.instructionIndex + 1} DE {engine.instructions.length}
              </p>
              <div className="navigation-instructions">
                {engine.instructions.map((text, index) => (
                  <p
                    key={`${event.id}-${index}-${index === engine.instructionIndex}`}
                    className="navigation-instruction"
                    data-active={index === engine.instructionIndex}
                    aria-hidden={index !== engine.instructionIndex}
                  >
                    {text}
                  </p>
                ))}
              </div>
            </div>
            <div
              className="navigation-progress"
              role="progressbar"
              aria-label="Progreso de las indicaciones"
              aria-valuemin={0}
              aria-valuemax={event.walkOnly ? 100 : engine.instructions.length}
              aria-valuenow={event.walkOnly ? 0 : engine.instructionIndex + 1}
            >
              {engine.instructions.map((_, index) => (
                <span
                  key={index}
                  className="navigation-progress-segment"
                  data-reached={!event.walkOnly && index <= engine.instructionIndex}
                  aria-hidden="true"
                />
              ))}
            </div>
          </div>
          {event.walkOnly && (
            <div className="actions project-arrival-actions">
              <Act action="arrive" className="primary project-arrival">
                HE LLEGADO A MI DESTINO
              </Act>
            </div>
          )}
        </>
      );
    case "verificado":
      return (
        <div className="center spaced confirmation">
          <div className="check original-check">
            <Icon kind="registered" />
          </div>
          <h1>TU TRANSPORTE HA SIDO VERIFICADO CON ÉXITO</h1>
          <p>Todo está listo para continuar hacia tu destino.</p>
        </div>
      );
    case "llegada":
      return (
        <div className="center spaced confirmation">
          <div className="check original-check">
            <Icon kind="arrival" />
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
            {event.recommendationOptions.map((tag) => {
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
          <div className="check original-check">
            <Icon kind="registered" />
          </div>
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
          <p>Descubre otros eventos y proyectos que podrían interesarte</p>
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
                  {eventImageUrl(e.id) ? (
                    <img
                      src={eventImageUrl(e.id)}
                      style={projectImageStyle(e.id)}
                      alt={e.name}
                      loading="lazy"
                      width={982}
                      height={798}
                    />
                  ) : (
                    <div style={{ aspectRatio: "982 / 798" }} aria-hidden="true" />
                  )}
                </div>
                <div className="event-info">
                  <CardTitle name={e.name} />
                  <p>
                    <Icon kind="pin" />
                    <span title={e.place}>{e.place}</span>
                  </p>
                  <p>
                    <Icon kind="clock" />
                    <span title={e.time}>{e.time}</span>
                  </p>
                  <p>
                    <Icon kind="person" />
                    <span title={`Afluencia ${e.crowd.toLowerCase()}`}>
                      Afluencia {e.crowd.toLowerCase()}
                    </span>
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
