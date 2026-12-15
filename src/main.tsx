import { createRoot } from "react-dom/client";
import {
  Component,
  lazy,
  Suspense,
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import {
  ArrowUpRight,
  Volume2,
  VolumeX,
  Folder,
  UserRound,
  CodeXml,
  Mail,
  MousePointer2,
  X,
  Plus,
  Layers,
  BookOpen,
} from "lucide-react";
import { controls, StudioTools, SocialLinks, LiveTime } from "./StudioUI";
import Books from "./Books";
import gsap from "gsap";
import { Content, Profile, type Section } from "./content";
import data from "../resume.json";
import { frame } from "./motion";
import "@fontsource-variable/inter/index.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./style.css";
const Room = lazy(() => import("./Room"));
const Desktop = lazy(() => import("./Desktop"));
class Boundary extends Component<{ children: ReactNode; fail: () => void }> {
  state = { failed: false };
  componentDidCatch() {
    this.props.fail();
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
function Sound() {
  const [ctx, set] = useState<AudioContext>();
  useEffect(
    () => () => {
      ctx?.close();
    },
    [ctx],
  );
  function rain() {
    if (ctx) {
      set(undefined);
      return;
    }
    const audio = new AudioContext(),
      buffer = audio.createBuffer(1, audio.sampleRate * 6, audio.sampleRate);
    const a = buffer.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = (Math.random() - 0.5) * 0.18;
    const noise = audio.createBufferSource(),
      filter = audio.createBiquadFilter();
    noise.buffer = buffer;
    noise.loop = true;
    filter.frequency.value = 1100;
    noise.connect(filter).connect(audio.destination);
    noise.start();
    set(audio);
  }
  return (
    <button
      className="round"
      aria-label={ctx ? "Mute rain" : "Play rain"}
      title={ctx ? "Mute rain" : "Play rain"}
      onClick={rain}
    >
      {ctx ? <Volume2 /> : <VolumeX />}
    </button>
  );
}
const entries = [
  ["About", UserRound, 356, 715],
  ["Projects", Folder, 321, 380],
  ["Skills", CodeXml, 1290, 602],
  ["Contact", Mail, 1378, 720],
] as const;
function Studio() {
  const [panel, show] = useState<Section | "Books">();
  const [desktop, open] = useState(false),
    [moving, move] = useState(false);
  const [loaded, load] = useState(false);
  const [flat, toggle] = useState(() => !window.WebGL2RenderingContext);
  const pan = useRef(0),
    drag = useRef<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const screen = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const point = { p: 0 },
      draw = () => frame(point.p, pan.current);
    const tl = gsap
      .timeline({
        paused: true,
        onUpdate: draw,
        onComplete: () => {
          open(true);
          move(false);
        },
        onReverseComplete: () => {
          move(false);
          (
            document.querySelector<HTMLButtonElement>(".intro button") ||
            screen.current
          )?.focus({ preventScroll: true });
        },
      })
      .to(point, { p: 0.34, duration: 1.24, ease: "power2.inOut" })
      .to(point, { p: 1, duration: 0.72, ease: "power2.inOut" }, 1.48);
    draw();
    const sync = () => {
      const path = location.pathname;
      show(
        path === "/books"
          ? "Books"
          : entries.find(([name]) => "/" + name.toLowerCase() === path)?.[0],
      );
      const instant = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (path === "/desktop") {
        move(true);
        import("./Desktop");
        tl.play();
        if (instant) tl.progress(1);
      } else if (tl.progress() > 0 || tl.isActive()) {
        open(false);
        move(true);
        tl.reverse();
        if (instant || tl.progress() === 0) {
          tl.pause(0);
          move(false);
        }
      }
    };
    sync();
    window.addEventListener("resize", draw);
    window.addEventListener("popstate", sync);
    return () => {
      tl.kill();
      window.removeEventListener("resize", draw);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  function go(path: string) {
    if (path.startsWith("#")) return controls(path);
    history.pushState({ studio: true }, "", path);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }
  function exit() {
    if (history.state?.studio) history.back();
    else go("/");
  }
  useEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
  }, [panel]);
  useEffect(() => {
    const onkey = (e: KeyboardEvent) => {
      if (
        flat &&
        !panel &&
        !desktop &&
        !moving &&
        ["ArrowLeft", "ArrowRight"].includes(e.key)
      )
        pan.current = frame(
          0,
          pan.current + (e.key === "ArrowLeft" ? 180 : -180),
        );
      if (e.key === "Escape" && moving && location.pathname === "/desktop")
        exit();
    };
    window.addEventListener("keydown", onkey);
    return () => window.removeEventListener("keydown", onkey);
  }, [moving, panel, desktop, flat]);
  return (
    <main
      className={
        "studio " + (moving ? "moving " : "") + (desktop ? "inside" : "")
      }
    >
      <div
        className={"world " + (!flat && loaded ? "real" : "")}
        onPointerDown={(e) => {
          if (
            (!flat && loaded) ||
            (e.target as HTMLElement).closest("button,nav,a")
          )
            return;
          drag.current = e.clientX - pan.current;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (drag.current !== null && !moving)
            pan.current = frame(0, e.clientX - drag.current);
        }}
        onLostPointerCapture={() => (drag.current = null)}
        inert={moving || desktop}
      >
        <div className="scene">
          {!flat && (
            <Boundary
              fail={() => {
                toggle(true);
                load(false);
              }}
            >
              <Suspense>
                <Room paused={desktop} go={go} ready={() => load(true)} />
              </Suspense>
            </Boundary>
          )}
        </div>
        {!flat && !loaded && (
          <div className="loading" role="status">
            Setting up the studio…
          </div>
        )}
        {!flat && loaded && (
          <div className="intro">
            <span>FULL-STACK &amp; DEVOPS</span>
            <h1>
              Sachin <i>Kumar</i>
            </h1>
            <button onClick={() => go("/desktop")}>
              <MousePointer2 size={16} /> Open iMac
            </button>
            <SocialLinks />
          </div>
        )}
        {!flat && loaded && <StudioTools go={go} />}
        <div id="projection" hidden={!flat}>
          <div className="still" />
          <button
            ref={screen}
            className="screen"
            onFocus={() => {
              if (!moving && Math.abs(pan.current) > innerWidth * 0.35)
                pan.current = frame(0, 0);
            }}
            aria-label="Open iMac desktop"
            onClick={() => go("/desktop")}
          >
            <LiveTime />
            <span className="enter">
              <MousePointer2 size={16} fill="white" /> Open desktop
            </span>
          </button>
          {entries.map(([name, , ,], i) => (
            <button
              key={name}
              className="spot"
              aria-label={"Explore " + name}
              style={{ left: entries[i][2], top: entries[i][3] }}
              onClick={() => go("/" + name.toLowerCase())}
            >
              <Plus size={17} />
              <span>{name}</span>
            </button>
          ))}
        </div>
        <div className="shade" />
        <div className="top">
          <button className="wideView" onClick={() => controls("r")}>
            ‹ Full room
          </button>
          <span className="brand">
            S<i>K</i>
            <em>.</em>
          </span>
          <div />
          <button
            className="round"
            title={flat ? "Enable 3D" : "Flat view"}
            aria-label="Flat view"
            aria-pressed={flat}
            onClick={() => {
              load(false);
              toggle(!flat);
            }}
          >
            <Layers />
          </button>
          <button
            className="round"
            title="Bookshelf"
            aria-label="Bookshelf"
            onClick={() => go("/books")}
          >
            <BookOpen />
          </button>
          <Sound />
          <a className="view" href="/cv">
            View CV <ArrowUpRight size={18} />
          </a>
        </div>
        <nav className="dock">
          {entries.map(([name, Icon]) => (
            <button key={name} onClick={() => go("/" + name.toLowerCase())}>
              <Icon />
              {name}
            </button>
          ))}
        </nav>
      </div>
      {desktop && (
        <Suspense fallback={<div className="desktop" />}>
          <Desktop exit={exit} />
        </Suspense>
      )}
      <dialog
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault();
          exit();
        }}
        onClick={(e) => {
          if (e.target === dialog.current) exit();
        }}
      >
        <button className="close" aria-label="Close" onClick={exit}>
          <X />
        </button>
        {panel === "Books" ? <Books /> : panel && <Content section={panel} />}
      </dialog>
    </main>
  );
}
function App() {
  const [profile, set] = useState(data);
  useEffect(() => {
    fetch("/api/v1/portfolio")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.variants && d.projects) set(d);
      })
      .catch(() => {});
  }, []);
  return (
    <Profile.Provider value={profile}>
      {location.pathname.startsWith("/cv") ? (
        <Content
          section="Safari"
          variant={location.pathname === "/cv/devops" ? "devops" : "sde"}
        />
      ) : (
        <Studio />
      )}
    </Profile.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
