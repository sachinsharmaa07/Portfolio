// Adapted from Joan Ramos Refusta, MIT. Baked.js, TopChair.js, Navigation.js,
// Camera.js and constants.js. See public/licenses/joan.txt.
import {
  Canvas,
  useFrame,
  useThree,
  useLoader,
  type ThreeEvent,
} from "@react-three/fiber";
import { useMemo, useLayoutEffect, useRef } from "react";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { links } from "../resume.json";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { night, woven } from "./night";
import { Monitor, Signs } from "./Displays";
import { points } from "./StudioUI";
import Extras from "./Extras";
import { pose } from "./motion";
const root = "/joan/";
const parts = [
  "room",
  "room2",
  "room3",
  "topChair",
  "whiteboard",
  "arcadeMachine",
  "linkedin",
  "github",
  "itchio",
];
const draco = new DRACOLoader().setDecoderPath(root);
const modelsURL = parts.map((n) => root + n + ".glb");
const lightMaps = [1, 2, 3].map((n) => root + "light" + n + ".webp");
const configure = (loader: GLTFLoader) => loader.setDRACOLoader(draco);
draco.setWorkerLimit(2).preload();
useLoader.preload(GLTFLoader, modelsURL, configure);
useLoader.preload(T.TextureLoader, lightMaps);
for (const url of [
  "/sonoma.webp",
  "/studio-avatar.webp",
  "/nyc.webp",
  "/icons/messages.svg",
  "/initials.svg",
])
  useLoader.preload(T.TextureLoader, url);
const origin = new T.Vector3(0, 2.5, 0);
const mac = new T.Vector3(1.64, 3.02, -4.06);
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
type Props = { paused: boolean; go: (path: string) => void; ready: () => void };
function Baked({ go }: Pick<Props, "go">) {
  const gl = useThree((s) => s.gl);
  const models = useLoader(GLTFLoader, modelsURL, configure);
  const textures = useLoader(T.TextureLoader, lightMaps);
  const room = useMemo(() => {
    const group = new T.Group();
    const materials = textures.map((texture) => {
      texture.flipY = false;
      texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      texture.colorSpace = T.SRGBColorSpace;
      texture.needsUpdate = true;
      return night(texture);
    });
    models.forEach(({ scene }, i) => {
      const object = scene.clone();
      if (i === 2)
        for (const child of [...object.children])
          if (/^(Interior|Cover)/.test(child.name)) object.remove(child);
      object.traverse((child) => {
        if (child instanceof T.Mesh)
          child.material = materials[[0, 1, 2, 1, 0, 1, 2, 2, 2][i]];
      });
      if (i === 3) object.position.set(1.4027, 0.496728, -1.21048);
      object.name = parts[i];
      group.add(object);
    });
    return group;
  }, [gl, models, textures]);
  useFrame(({ clock }) => {
    if (!still)
      room.children[3].rotation.y = Math.sin(clock.elapsedTime * 0.3) * 0.35;
  });
  return (
    <primitive
      object={room}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (e.delta > 5) return;
        const name = e.object.parent?.name;
        const { x, y, z } = e.point;
        e.stopPropagation();
        if (
          name === "topChair" ||
          (y < 1 && Math.hypot(x - 1.4, z + 1.2) < 1.06)
        )
          return go("#chair");
        if (
          x > -0.23 &&
          x < 3.85 &&
          y > 1.6 &&
          y < 3.9 &&
          z < -3.08 &&
          z > -4.56
        )
          return go("#desk");
        if (x > 3 && y > 1.2 && y < 2.2 && z >= -3.08 && z < -0.95)
          return go("#desk");
        if (x > -0.99 && x < -0.26 && y > 1.15 && y < 1.96 && z < -3.25)
          return go("#desk");
        if (name === "linkedin" || name === "github")
          window.open(links[name], "_blank", "noopener,noreferrer");
        if (name === "itchio") go("/contact");
        if (name === "arcadeMachine") go("/skills");
        if (name === "whiteboard") go("/projects");
      }}
    />
  );
}
function artwork(title: string, sub: string, color: string) {
  const c = document.createElement("canvas");
  c.width = 1200;
  c.height = 680;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 1100, 680);
  g.addColorStop(0, "#101934");
  g.addColorStop(1, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1200, 680);
  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  ctx.font = "italic 148px Georgia";
  ctx.fillText(title, 600, 326);
  ctx.font = "44px monospace";
  ctx.fillText(sub, 600, 459);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function Furnish({ go }: Pick<Props, "go">) {
  const badge = useLoader(T.TextureLoader, "/icons/messages.svg");
  badge.colorSpace = T.SRGBColorSpace;
  badge.anisotropy = 8;
  const city = useLoader(T.TextureLoader, "/nyc.webp");
  const rug = useMemo(woven, []);
  const windowView = useMemo(() => {
    const t = city.clone();
    t.colorSpace = T.SRGBColorSpace;
    t.repeat.y = 1.13;
    t.offset.y = -0.015;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }, [city]);

  const [board, arcade] = useMemo(
    () => [
      artwork("Projects", "NIVARAN   /   AKHADA", "#145b8a"),
      artwork("Skills", "< / >", "#983270"),
    ],
    [],
  );
  const hover = () => (document.body.style.cursor = "pointer");
  const leave = () => (document.body.style.cursor = "");
  const hit = (url: string) => ({
    onPointerOver: hover,
    onPointerOut: leave,
    onClick: (e: { delta: number; stopPropagation: () => void }) => {
      e.stopPropagation();
      leave();
      if (e.delta < 6) go(url);
    },
  });
  const body = useMemo(
    () => new RoundedBoxGeometry(2.56, 1.59, 0.082, 4, 0.045),
    [],
  );
  return (
    <>
      <mesh
        position={[-2.614, 0.041, -0.904]}
        rotation={[-Math.PI / 2, 0, 0]}
        {...hit("/about")}
      >
        <circleGeometry args={[1.82, 96]} />
        <meshBasicMaterial map={rug} color="#cebad3" />
      </mesh>
      <mesh position={[1.75, 1.95, -3.91]} {...hit("#desk")}>
        <boxGeometry args={[4.05, 0.24, 1.53]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      <mesh position={[1.4, 1.3, -1.25]} {...hit("#chair")}>
        <boxGeometry args={[1.54, 1.74, 1.28]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      <mesh position={[-0.842, 2.661, -4.585]} {...hit("/contact")}>
        <planeGeometry args={[0.614, 0.615]} />
        <meshBasicMaterial map={badge} transparent />
      </mesh>
      <mesh
        {...hit("#window")}
        position={[4.12, 3.76, -0.77]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <planeGeometry args={[2.38, 3.24]} />
        <meshBasicMaterial map={windowView} color="#b8d5ff" />
      </mesh>
      <group {...hit("#desk")} position={[-0.75, 1.42, -3.96]}>
        <mesh>
          <cylinderGeometry args={[0.22, 0.24, 0.065, 24]} />
          <meshStandardMaterial color="#283555" />
        </mesh>
        <mesh position={[0, 0.38, 0]}>
          <cylinderGeometry args={[0.028, 0.028, 0.76, 12]} />
          <meshStandardMaterial color="#d1985f" />
        </mesh>
        <mesh position={[0, 0.82, 0]}>
          <cylinderGeometry args={[0.18, 0.34, 0.35, 32]} />
          <meshBasicMaterial color="#ffbd73" />
        </mesh>
        <mesh position={[0, 0.65, 0]}>
          <sphereGeometry args={[0.152, 16, 12]} />
          <meshBasicMaterial color="#fff3c7" />
        </mesh>
      </group>
      <group position={mac} {...hit("/desktop")}>
        <mesh position={[0, -0.065, -0.055]} geometry={body}>
          <meshStandardMaterial color="#dddfe8" metalness={0.28} />
        </mesh>
        <Monitor />
        <mesh position={[0, -0.84, -0.16]} rotation={[-0.12, 0, 0]}>
          <boxGeometry args={[0.42, 0.48, 0.05]} />
          <meshStandardMaterial color="#bec3d2" />
        </mesh>
        <mesh position={[0, -1.065, -0.09]}>
          <boxGeometry args={[0.69, 0.035, 0.42]} />
          <meshStandardMaterial color="#c8ccd0" />
        </mesh>
        <mesh position={[0, -0.78, -0.008]}>
          <circleGeometry args={[0.033, 20]} />
          <meshBasicMaterial color="#424553" />
        </mesh>
      </group>
      <mesh position={[-3.39, 3.19, -4.58]} {...hit("/projects")}>
        <planeGeometry args={[2.56, 1.79]} />
        <meshBasicMaterial map={board} />
      </mesh>
      <mesh
        position={[3.23, 2.7421, 2.3009]}
        rotation={[-Math.PI / 7, -Math.PI / 2, 0, "YXZ"]}
        {...hit("/skills")}
      >
        <planeGeometry args={[1.04, 1.218]} />
        <meshBasicMaterial map={arcade} />
      </mesh>
      <hemisphereLight intensity={2} color="#e6f3ff" groundColor="#7a5772" />
      <directionalLight position={[-3, 5, 2]} intensity={2} />
    </>
  );
}
function Weather() {
  const data = useMemo(() => {
    const p = new Float32Array(1100 * 6);
    for (let i = 0; i < p.length; i += 6) {
      let x = Math.random() * 27 - 13.5,
        z = Math.random() * 26 - 13,
        y = Math.random() * 17 - 5;
      if (Math.abs(x) < 5.5 && Math.abs(z) < 5.5) z -= 11;
      p.set([x, y, z, x + 0.028, y + 0.13 + Math.random() * 0.24, z], i);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(p, 3));
    return geo;
  }, []);
  useFrame((_, dt) => {
    if (still) return;
    const p = data.attributes.position;
    for (let i = 0; i < p.count; i += 2) {
      const dy = p.getY(i) < -5 ? 17 : -Math.min(dt, 0.05) * (6 + (i % 5));
      p.setY(i, p.getY(i) + dy);
      p.setY(i + 1, p.getY(i + 1) + dy);
    }
    p.needsUpdate = true;
  });
  return (
    <lineSegments geometry={data} frustumCulled={false}>
      <lineBasicMaterial
        transparent
        opacity={0.16}
        color="#97cdff"
        depthWrite={false}
      />
    </lineSegments>
  );
}
function Camera({ ready }: Pick<Props, "ready">) {
  const { gl, camera, size } = useThree();
  const cam = camera as T.PerspectiveCamera;
  const orbit = useMemo(() => new OrbitControls(cam), [cam]);
  const destination = useRef<{ eye: T.Vector3; look: T.Vector3 } | null>(null);
  const home = useRef(new T.Vector3()),
    startTarget = useRef(origin.clone());
  const pins = useMemo(
    () => points.map(({ pos }) => new T.Vector3(...pos)),
    [],
  );
  const projected = useMemo(() => new T.Vector3(), []);
  const saved = useRef(new T.Vector3()),
    target = useRef(origin.clone()),
    last = useRef(0);
  useLayoutEffect(() => {
    orbit.connect(gl.domElement);
    Object.assign(orbit, {
      enablePan: true,
      screenSpacePanning: true,
      panSpeed: 0.85,
      zoomSpeed: 0.85,
      enableDamping: true,
      dampingFactor: 0.075,
      rotateSpeed: 0.55,
      minPolarAngle: Math.PI / 7,
      maxPolarAngle: Math.PI / 2.14,
      minAzimuthAngle: -1.56,
      maxAzimuthAngle: -0.01,
      minDistance: 15,
      maxDistance: 65,
    });
    orbit.target.copy(origin);
    cam.rotation.reorder("YXZ");
    const nextFrame = requestAnimationFrame(ready);
    const interrupt = () => {
      destination.current = null;
    };
    orbit.addEventListener("start", interrupt);
    const world = gl.domElement.closest<HTMLElement>(".world")!;
    const wheel = (e: WheelEvent) => {
      if (
        pose.progress ||
        document.querySelector("dialog[open], .inside, .moving")
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      const delta =
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1) *
        (e.ctrlKey ? 4 : 1);
      const { eye, look } = destination.current ?? {
        eye: cam.position,
        look: orbit.target,
      };
      const distance = T.MathUtils.clamp(
        eye.distanceTo(look) *
          Math.exp(T.MathUtils.clamp(delta * 0.0016, -0.38, 0.38)),
        orbit.minDistance,
        orbit.maxDistance,
      );
      // Ease back to the room center as a close-up becomes a wide shot.
      const wide = home.current.distanceTo(origin);
      const previous = eye.distanceTo(look);
      const blend =
        delta > 0 && previous < wide
          ? T.MathUtils.clamp((distance - previous) / (wide - previous), 0, 1)
          : 0;
      const center = look.clone().lerp(origin, blend);
      destination.current = {
        look: center,
        eye: eye.clone().sub(look).setLength(distance).add(center),
      };
    };
    world.addEventListener("wheel", wheel, { capture: true, passive: false });
    const command = (event: Event) => {
      if (
        pose.progress ||
        document.querySelector("dialog[open], .inside, .moving")
      )
        return;
      const key =
        event instanceof KeyboardEvent
          ? event.key.toLowerCase()
          : (event as CustomEvent<string>).detail;
      if (
        event instanceof KeyboardEvent &&
        (event.altKey || event.metaKey || event.ctrlKey)
      )
        return;
      if (
        [
          "+",
          "=",
          "-",
          "arrowleft",
          "arrowright",
          "arrowup",
          "arrowdown",
          "a",
          "w",
          "s",
          "d",
        ].includes(key)
      )
        interrupt();
      switch (key) {
        case "#chair":
        case "#desk":
        case "#window": {
          const [look, offset, width] = {
            "#chair": [
              new T.Vector3(1.4, 1.69, -1.68),
              new T.Vector3(-10.6, 5.2, 9.5),
              12,
            ],
            "#desk": [
              new T.Vector3(1.37, 2.73, -3.9),
              new T.Vector3(-4.8, 5.25, 8.9),
              15.8,
            ],
            "#window": [
              new T.Vector3(4.1, 3.68, -0.77),
              new T.Vector3(-12, 1.48, 0.48),
              8.8,
            ],
          }[key] as [T.Vector3, T.Vector3, number];
          offset.setLength(Math.max(offset.length(), width / cam.aspect));
          destination.current = { look, eye: offset.add(look) };
          break;
        }
        case "escape":
        case "r":
          destination.current = { look: origin, eye: home.current };
          break;
        case "+":
        case "=":
          orbit.dollyIn(0.82);
          break;
        case "-":
          orbit.dollyOut(0.82);
          break;
        case "arrowleft":
          orbit.rotateLeft(0.18);
          break;
        case "arrowright":
          orbit.rotateLeft(-0.18);
          break;
        case "arrowup":
          orbit.rotateUp(0.13);
          break;
        case "arrowdown":
          orbit.rotateUp(-0.13);
          break;
        case "w":
          orbit.pan(0, -70);
          break;
        case "s":
          orbit.pan(0, 70);
          break;
        case "a":
          orbit.pan(70, 0);
          break;
        case "d":
          orbit.pan(-70, 0);
          break;
        default:
          return;
      }
      event.preventDefault();
    };
    window.addEventListener("studio-control", command);
    window.addEventListener("keydown", command);
    return () => {
      window.removeEventListener("studio-control", command);
      window.removeEventListener("keydown", command);
      cancelAnimationFrame(nextFrame);
      world.removeEventListener("wheel", wheel, true);
      orbit.removeEventListener("start", interrupt);
      orbit.dispose();
      document.body.style.cursor = "";
    };
  }, [orbit, gl, cam]);
  useLayoutEffect(() => {
    const aspect = size.width / size.height;
    const d = Math.max(
      size.width > 900 ? 39 : 51,
      (size.width > 900 ? 50 : 43) / aspect,
    );
    orbit.maxDistance = d * 1.5;
    destination.current = null;
    orbit.minDistance = 4.6;
    orbit.target.copy(origin);
    saved.current.set(-20, 14, 24).setLength(d).add(origin);
    home.current.copy(saved.current);
    startTarget.current.copy(origin);
    if (!pose.progress) cam.position.copy(saved.current);
  }, [size.width, size.height, cam, orbit]);
  useFrame((_, dt) => {
    const p = pose.progress;
    const aspect = size.width / size.height;
    const fov = 20;
    cam.aspect = aspect;
    cam.fov = fov;
    const offset = size.width > 900 ? -0.124 * size.width : 0;
    if (!p) {
      if (last.current) {
        cam.position.copy(saved.current);
        orbit.target.copy(startTarget.current);
      }
      orbit.enabled = true;
      const dest = destination.current;
      if (dest) {
        const factor =
          still ||
          cam.position.distanceTo(dest.eye) +
            orbit.target.distanceTo(dest.look) <
            0.008
            ? 1
            : 1 - Math.exp(-Math.min(0.05, dt) * 8);
        cam.position.lerp(dest.eye, factor);
        orbit.target.lerp(dest.look, factor);
        if (factor === 1) destination.current = null;
      }
      orbit.update();
      target.current.copy(orbit.target);
      orbit.target.x = T.MathUtils.clamp(orbit.target.x, -4.2, 4.2);
      orbit.target.y = T.MathUtils.clamp(orbit.target.y, 0.4, 5.1);
      orbit.target.z = T.MathUtils.clamp(orbit.target.z, -4.3, 4);
      cam.position.sub(target.current).add(orbit.target);
      saved.current.copy(cam.position);
      startTarget.current.copy(orbit.target);
      const zoom = orbit.getDistance() / home.current.distanceTo(origin);
      gl.domElement
        .closest(".world")
        ?.classList.toggle(
          "exploring",
          zoom < 0.87 || orbit.target.distanceTo(origin) > 0.75,
        );
    } else {
      destination.current = null;
      orbit.enabled = false;
      const a = Math.min(1, p / 0.34),
        b = Math.max(0, (p - 0.34) / 0.66);
      const dist = Math.min(1.38, 2.45 / aspect) / (2 * Math.tan(Math.PI / 18));
      const desk = mac
        .clone()
        .add(new T.Vector3(-0.44, 1.24, Math.max(8.8, 3.6 / aspect)));
      const end = mac.clone().add(new T.Vector3(0, -0.005, dist));
      cam.position.lerpVectors(saved.current, desk, a).lerp(end, b);
      target.current
        .lerpVectors(
          startTarget.current,
          mac.clone().add(new T.Vector3(0, -0.33, 0)),
          a,
        )
        .lerp(mac.clone().add(new T.Vector3(0, -0.005, 0)), b);
      cam.lookAt(target.current);
    }
    const shift = T.MathUtils.smoothstep(
      saved.current.distanceTo(startTarget.current) /
        home.current.distanceTo(origin),
      0.52,
      1,
    );
    cam.setViewOffset(
      size.width,
      size.height,
      offset * shift * (1 - Math.min(1, p / 0.34)),
      (size.width > 900 ? 0.055 : -0.045) *
        size.height *
        shift *
        (1 - Math.min(1, p / 0.34)),
      size.width,
      size.height,
    );
    cam.updateMatrixWorld();
    if (!p)
      pins.forEach((pin, i) => {
        const marker = document.getElementById("poi" + i);
        if (!marker) return;
        projected.copy(pin).project(cam);
        const x = ((1 + projected.x) * size.width) / 2,
          y = ((1 - projected.y) * size.height) / 2;
        const hidden =
          x < 20 ||
          x > size.width - 20 ||
          y < 45 ||
          y > size.height - 65 ||
          projected.z > 1;
        if (marker.hidden !== hidden) marker.hidden = hidden;
        if (hidden) return;
        const transform =
          "translate3d(" +
          Math.round(x - 22) +
          "px, " +
          Math.round(y - 22) +
          "px, 0px)";
        if (marker.style.transform !== transform)
          marker.style.transform = transform;
      });
    last.current = p;
  });
  return null;
}
export default function Room({ paused, go, ready }: Props) {
  return (
    <Canvas
      frameloop={paused ? "never" : "always"}
      camera={{ near: 0.02, far: 200, fov: 20, position: [-23, 17, 23] }}
      dpr={[1, matchMedia("(pointer: coarse)").matches ? 1.35 : 1.75]}
      gl={{ alpha: true, antialias: true, toneMapping: T.NoToneMapping }}
    >
      <Baked go={go} />
      <Furnish go={go} />
      <Signs />
      <Extras go={go} />
      <Weather />
      <Camera ready={ready} />
    </Canvas>
  );
}
