import { useState, useEffect } from "react";
import {
  Plus,
  Minus,
  RotateCcw,
  MoveHorizontal,
  Mouse,
  Hand,
  Move,
  Scan,
  Eye,
  EyeOff,
  X,
  ArrowUpRight,
  Wifi,
  LockKeyhole,
  ChevronLeft,
  ArrowRight,
} from "lucide-react";
import { faLinkedinIn, faGithub } from "@fortawesome/free-brands-svg-icons";
import { links } from "../resume.json";
export const portrait = "/initials.svg";
export const social = [
  {
    label: "LinkedIn",
    url: links.linkedin,
    icon: faLinkedinIn,
    color: "#0a71c9",
    x: -0.84,
    y: 4.237,
  },
  {
    label: "GitHub",
    url: links.github,
    icon: faGithub,
    color: "#101426",
    x: -1.36,
    y: 3.46,
  },
];
export function SocialLinks() {
  return (
    <div className="profiles">
      {social.map(({ label, url, icon }) => (
        <a
          key={label}
          href={url}
          target="_blank"
          rel="noreferrer"
          title={"Open " + label}
          aria-label={label}
        >
          <svg
            viewBox={`0 0 ${icon.icon[0]} ${icon.icon[1]}`}
            width="18"
            height="18"
          >
            <path fill="currentColor" d={String(icon.icon[4])} />
          </svg>
          {label}
          <ArrowUpRight size={13} />
        </a>
      ))}
    </div>
  );
}
export const points = [
  { name: "Projects", path: "/projects", pos: [-2.31, 3.88, -4.54] },
  { name: "Bookshelf", path: "/books", pos: [1.82, 4.99, -4.19] },
  { name: "Open iMac", path: "/desktop", pos: [2.78, 3.62, -4.03] },
  { name: "Chair", path: "#chair", pos: [1.49, 2.1, -0.76] },
  { name: "Desk", path: "#desk", pos: [0.16, 2.23, -3.45] },
  { name: "New York", path: "#window", pos: [4.09, 4.8, 0.06] },
  { name: "Skills", path: "/skills", pos: [3.09, 3.68, 2.53] },
  { name: "About Sachin", path: "/about", pos: [-3.2, 2.22, -1.34] },
];
export function controls(command: string) {
  window.dispatchEvent(new CustomEvent("studio-control", { detail: command }));
}
export function StudioTools({ go }: { go: (path: string) => void }) {
  const [tips, tell] = useState(true);
  const [markers, mark] = useState(true);
  return (
    <div className="tools">
      <div className="markers" hidden={!markers}>
        {points.map(({ name, path }, i) => (
          <button
            id={"poi" + i}
            className="poi"
            key={name}
            aria-label={"Explore " + name}
            onClick={() => go(path)}
          >
            <i />
            <span>{name}</span>
          </button>
        ))}
      </div>

      <div className="viewControls">
        <button
          title="Zoom out (−)"
          aria-label="Zoom out"
          onClick={() => controls("-")}
        >
          <Minus />
        </button>
        <button
          title="Reset view (R)"
          aria-label="Reset view"
          onClick={() => controls("r")}
        >
          <RotateCcw />
        </button>
        <button
          title="Zoom in (+)"
          aria-label="Zoom in"
          onClick={() => controls("+")}
        >
          <Plus />
        </button>
        <button
          aria-pressed={markers}
          title={markers ? "Hide hotspots" : "Show hotspots"}
          aria-label="Show hotspots"
          onClick={() => mark(!markers)}
        >
          {markers ? <Eye /> : <EyeOff />}
        </button>
      </div>
      {tips ? (
        <div className="guide">
          <span>
            <MoveHorizontal />
            Drag to rotate
          </span>
          <span>
            <Mouse />
            Scroll or pinch to zoom
          </span>
          <span className="panHelp">
            <Move /> Shift-drag to pan
          </span>
          <span>
            <Hand />
            Click the chair or desk
          </span>
          <small className="keyHint">
            Arrow keys rotate · WASD pans · R resets
          </small>
          <button aria-label="Hide instructions" onClick={() => tell(false)}>
            <X />
          </button>
        </div>
      ) : (
        <button className="help" onClick={() => tell(true)}>
          <Scan size={16} /> Controls
        </button>
      )}
    </div>
  );
}
export function timeOfDay(d: Date) {
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}
export function dayLabel(d: Date) {
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}
export function LiveTime() {
  const [now, tick] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => tick(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="liveTime">
      <span>{dayLabel(now)}</span>
      <time dateTime={now.toISOString()}>{timeOfDay(now)}</time>
    </div>
  );
}
export function LockScreen({
  unlock,
  exit,
}: {
  unlock: () => void;
  exit: () => void;
}) {
  return (
    <div className="lockScreen">
      <button
        className="lockFace"
        autoFocus
        onClick={unlock}
        aria-label="Unlock desktop"
      >
        <LiveTime />
        <span className="lockUser">
          <b>
            <img src={portrait} alt="" />
          </b>
          <strong>Sachin Kumar</strong>
          <span>
            Click or tap to unlock <ArrowRight size={15} />
          </span>
        </span>
      </button>
      <div className="lockBar">
        <button onClick={exit}>
          <ChevronLeft size={17} />
          Back to room
        </button>
        <LockKeyhole size={16} />
        <Wifi size={18} />
      </div>
    </div>
  );
}
