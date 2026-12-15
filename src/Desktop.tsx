// Ported from ansxuman/macOS-Themed-Portfolio windowStore.ts and Window.svelte.
// Apache-2.0, see public/licenses. React, pointer input and viewport bounds added.
import { create } from "zustand";
import { useState, useEffect } from "react";
import {
  Search,
  ArrowUpRight,
  ChevronLeft,
  Wifi,
  LockKeyhole,
  Globe,
} from "lucide-react";
import { portrait, LockScreen } from "./StudioUI";
import { Content, type Section } from "./content";
type Win = {
  type: Section;
  minimized: boolean;
  maximized: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
};
let nextZIndex = 1;
const useWindows = create<{ windows: Win[] }>(() => ({ windows: [] }));
function update(fn: (windows: Win[]) => Win[]) {
  useWindows.setState(({ windows }) => ({ windows: fn(windows) }));
}
function focusWindow(type: Section) {
  update((ws) =>
    ws.map((w) =>
      w.type === type ? { ...w, minimized: false, zIndex: nextZIndex++ } : w,
    ),
  );
}
function closeWindow(type: Section) {
  update((ws) => ws.filter((w) => w.type !== type));
}
function toggle(type: Section, key: "minimized" | "maximized") {
  update((ws) =>
    ws.map((w) => (w.type === type ? { ...w, [key]: !w[key] } : w)),
  );
}
function addWindow(type: Section) {
  const ws = useWindows.getState().windows;
  if (ws.find((w) => w.type === type)) return focusWindow(type);
  const width = Math.min(innerWidth - 24, type === "Safari" ? 930 : 670),
    height = Math.min(innerHeight - 130, 720);
  update((current) => [
    ...current,
    {
      type,
      minimized: false,
      maximized: false,
      width,
      height,
      x: (innerWidth - width) / 2,
      y: (innerHeight - height - 52) / 2,
      zIndex: nextZIndex++,
    },
  ]);
}
function fit(w: Win) {
  const width = Math.min(w.width, innerWidth),
    height = Math.min(w.height, innerHeight - 116);
  return {
    ...w,
    width,
    height,
    x: Math.max(0, Math.min(innerWidth - width, w.x)),
    y: Math.max(34, Math.min(innerHeight - height - 82, w.y)),
  };
}
function startDrag(e: React.PointerEvent, w: Win, mode: "move" | "resize") {
  if (
    w.maximized ||
    innerWidth < 700 ||
    (e.target as HTMLElement).closest("button,a")
  )
    return;
  const startX = e.clientX,
    startY = e.clientY;
  function move(event: PointerEvent) {
    const dx = event.clientX - startX,
      dy = event.clientY - startY;
    update((ws) =>
      ws.map((item) =>
        item.type !== w.type
          ? item
          : fit({
              ...item,
              ...(mode === "move"
                ? { x: w.x + dx, y: w.y + dy }
                : {
                    width: Math.max(350, w.width + dx),
                    height: Math.max(220, w.height + dy),
                  }),
            }),
      ),
    );
  }
  function stop() {
    document.removeEventListener("pointermove", move);
    document.removeEventListener("pointerup", stop);
    document.removeEventListener("pointercancel", stop);
  }
  document.addEventListener("pointermove", move);
  document.addEventListener("pointerup", stop);
  document.addEventListener("pointercancel", stop);
}
const apps = {
  Safari: "safari.png",
  Projects: "finder.svg",
  About: "notes.svg",
  Skills: "terminal.avif",
  Contact: "messages.svg",
};
function Widgets({ now }: { now: Date }) {
  const year = now.getFullYear(),
    month = now.getMonth();
  const start = new Date(year, month, 1).getDay(),
    length = new Date(year, month + 1, 0).getDate();
  return (
    <div className="widgets">
      <div className="profileWidget">
        <button onClick={() => addWindow("About")}>
          <img src={portrait} alt="" />
          <span>
            <strong>Sachin Kumar</strong>Full-Stack &amp; DevOps
          </span>
        </button>
        <div>
          <button onClick={() => addWindow("Safari")}>
            View CV <ArrowUpRight size={14} />
          </button>
          <button onClick={() => addWindow("Contact")}>Message</button>
        </div>
      </div>
      <div className="calendar">
        <strong>{now.toLocaleDateString("en-US", { month: "long" })}</strong>
        <div>
          {"SMTWTFS".split("").map((letter, i) => (
            <b key={i}>{letter}</b>
          ))}
          {Array.from({ length }, (_, i) => (
            <span
              key={i}
              style={i === 0 ? { gridColumn: start + 1 } : undefined}
              aria-current={i + 1 === now.getDate() ? "date" : undefined}
            >
              {i + 1}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
const titles = {
  Contact: "Messages",
  Safari: "Safari · CV",
  Projects: "Projects",
  About: "About Sachin",
  Skills: "Skills",
};
function Spotlight({ dismiss }: { dismiss: () => void }) {
  const [query, set] = useState("");
  const [index, select] = useState(0);
  const matches = (Object.keys(apps) as Section[]).filter((k) =>
    (k + " " + titles[k]).toLowerCase().includes(query.trim().toLowerCase()),
  );
  function open(k: Section) {
    addWindow(k);
    dismiss();
  }
  return (
    <div
      className="searchLayer"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
    >
      <div className="spotlight">
        <label>
          <Search /> Search apps
          <input
            aria-label="Search portfolio"
            type="search"
            autoFocus
            value={query}
            onChange={(e) => {
              set(e.target.value);
              select(0);
            }}
            onKeyDown={(e) => {
              if (!matches.length) return;
              if (e.key === "Enter") open(matches[index]);
              if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                e.preventDefault();
                select(
                  (index + (e.key === "ArrowDown" ? 1 : -1) + matches.length) %
                    matches.length,
                );
              }
            }}
          />
        </label>
        {matches.map((k, i) => (
          <button
            key={k}
            className={i === index ? "selected" : ""}
            onClick={() => open(k)}
          >
            <img src={"/icons/" + apps[k]} alt="" />
            {titles[k]}
          </button>
        ))}
        {!matches.length && <p>No matching apps</p>}
      </div>
    </div>
  );
}
export default function Desktop({ exit }: { exit: () => void }) {
  const { windows } = useWindows();
  const [search, showSearch] = useState(false);
  const [locked, lock] = useState(true);
  const [now, tick] = useState(new Date());
  const active = windows
    .filter((w) => !w.minimized)
    .sort((a, b) => b.zIndex - a.zIndex)[0];
  useEffect(() => {
    const timer = setInterval(() => tick(new Date()), 1000);
    const resize = () => update((ws) => ws.map(fit));
    window.addEventListener("resize", resize);
    return () => {
      clearInterval(timer);
      window.removeEventListener("resize", resize);
    };
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (locked) {
        if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
          e.preventDefault();
          lock(false);
        }
        if (e.key === "Escape") exit();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        showSearch(!search);
        return;
      }
      if (search) {
        if (e.key === "Escape") showSearch(false);
        return;
      }
      if (e.key === "Escape") {
        if (active) closeWindow(active.type);
        else exit();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [active, exit, locked, search]);
  return (
    <div className="desktop">
      {locked && <LockScreen unlock={() => lock(false)} exit={exit} />}
      {search && <Spotlight dismiss={() => showSearch(false)} />}
      <div className="workspace" inert={locked || search}>
        <header>
          <button onClick={exit}>
            <ChevronLeft size={17} /> Back to room
          </button>
          <b>
            {active?.type === "Contact"
              ? "Messages"
              : active?.type || "Desktop"}
          </b>
          <button className="menuApp" onClick={() => addWindow("Safari")}>
            Résumé
          </button>
          <button className="menuApp" onClick={() => addWindow("Projects")}>
            Projects
          </button>
          <button className="menuApp" onClick={() => addWindow("Contact")}>
            Messages
          </button>
          <span />
          <button
            aria-label="Spotlight"
            title="Spotlight (⌘ K)"
            onClick={() => showSearch(true)}
          >
            <Search size={16} />
          </button>
          <button
            aria-label="Lock screen"
            title="Lock screen"
            onClick={() => lock(true)}
          >
            <LockKeyhole size={15} />
          </button>
          <Wifi size={16} />
          <time>
            {now.toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </time>
          {now.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </header>
        <Widgets now={now} />
        <div className="files">
          <button onClick={() => addWindow("Projects")}>
            <i className="macFolder" />
            Projects
          </button>
          <a href="/api/resume/sde.pdf" target="_blank">
            <i className="pdfIcon">PDF</i>
            Résumé.pdf
          </a>
        </div>
        {windows.map((w) => (
          <div
            key={w.type}
            hidden={w.minimized}
            className={"window " + (w.maximized ? "max" : "")}
            style={{
              zIndex: w.zIndex,
              left: w.x,
              top: w.y,
              width: w.width,
              height: w.height,
            }}
            onPointerDown={() => focusWindow(w.type)}
          >
            <div
              className="titlebar"
              onPointerDown={(e) => startDrag(e, w, "move")}
              onDoubleClick={() => toggle(w.type, "maximized")}
            >
              <button aria-label="Close" onClick={() => closeWindow(w.type)} />
              <button
                aria-label="Minimize"
                onClick={() => toggle(w.type, "minimized")}
              />
              <button
                className="maximize"
                aria-label={w.maximized ? "Restore" : "Maximize"}
                onClick={() => toggle(w.type, "maximized")}
              />
              <strong>
                {w.type === "Safari" ? (
                  <span className="address">
                    <Globe size={13} /> {location.host}/cv
                  </span>
                ) : (
                  titles[w.type]
                )}
              </strong>
              {w.type === "Safari" && (
                <a href="/cv" target="_blank" title="Open CV in new tab">
                  <ArrowUpRight size={17} />
                </a>
              )}
            </div>
            <div className="body" key={w.type}>
              <Content section={w.type} />
            </div>
            <div
              className="handle"
              onPointerDown={(e) => startDrag(e, w, "resize")}
            />
          </div>
        ))}
        <nav className="apps">
          {Object.entries(apps).map(([name, Icon]) => (
            <button
              key={name}
              aria-label={name === "Contact" ? "Messages" : name}
              onClick={() => addWindow(name as Section)}
              className={windows.some((w) => w.type === name) ? "running" : ""}
            >
              <img draggable={false} alt="" src={"/icons/" + Icon} />
              <span>
                {name === "Safari"
                  ? "Safari · CV"
                  : name === "Contact"
                    ? "Messages"
                    : name}
              </span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
