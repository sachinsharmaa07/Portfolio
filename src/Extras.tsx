import {
  beamVertex,
  beamFragment,
  portraitGeometry,
  holoVertex,
  holoFragment,
} from "./portrait";
import { useRef, useMemo, useState, useEffect } from "react";
import { useFrame, useLoader, type ThreeEvent } from "@react-three/fiber";
import * as T from "three";
import { books } from "./Books";
type Navigate = { go: (path: string) => void };

function hot(action: () => void) {
  return {
    onPointerOver: () => {
      document.body.style.cursor = "pointer";
    },
    onPointerOut: () => {
      document.body.style.cursor = "";
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      document.body.style.cursor = "";
      if (e.delta < 6) action();
    },
  };
}
function spine(book: (typeof books)[number], index: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 640;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = book.color;
  ctx.fillRect(0, 0, 192, 640);
  ctx.fillStyle = "#ffefd5";
  ctx.fillRect(0, 30, 192, 7);
  ctx.fillRect(0, 530, 192, 4);
  ctx.textAlign = "center";
  ctx.font = "42px monospace";
  ctx.fillText("0" + (index + 1), 96, 600);
  ctx.translate(73, 275);
  ctx.rotate(-Math.PI / 2);
  ctx.font = "bold 64px Georgia";
  ctx.fillText(book.label, 0, 42, 438);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
function Shelf({ go }: Navigate) {
  const maps = useMemo(() => books.map(spine), []);
  const [hover, setHover] = useState(-1);
  useEffect(() => () => maps.forEach((m) => m.dispose()), [maps]);
  return (
    <group>
      {books.map((book, i) => {
        const h = [0.64, 0.69, 0.57, 0.64, 0.64, 0.74, 0.68][i];
        return (
          <group
            key={book.title}
            position={[
              0.96 + 0.262 * i,
              4.236 + h / 2,
              hover === i ? -4.22 : -4.398,
            ]}
            {...hot(() => go("/books?book=" + i))}
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(-1)}
          >
            <mesh>
              <boxGeometry args={[0.242, h, 0.44]} />
              <meshStandardMaterial color={book.color} />
            </mesh>
            <mesh
              position={[0, h / 2 + 0.001, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[0.204, 0.39]} />
              <meshBasicMaterial color="#d4bca2" />
            </mesh>
            <mesh position={[0, 0, 0.222]}>
              <planeGeometry args={[0.241, h]} />
              <meshBasicMaterial map={maps[i]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
function Hologram({ go }: Navigate) {
  const photo = useLoader(T.TextureLoader, "/studio-avatar.webp");
  photo.colorSpace = T.SRGBColorSpace;
  photo.anisotropy = 8;
  const display = useRef<T.Group>(null);
  const bust = useMemo(portraitGeometry, []);
  useEffect(() => () => bust.dispose(), [bust]);
  const uniforms = useMemo(
    () => ({
      face: { value: photo },
      time: { value: 0 },
    }),
    [photo],
  );
  const still = useMemo(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  useFrame(({ clock }) => {
    const t = still ? 0 : clock.elapsedTime;
    uniforms.time.value = t;
    if (display.current) {
      display.current.rotation.y = -0.67 + 0.41 * Math.sin(t * 0.58);
      display.current.position.y = 0.52 + 0.042 * Math.sin(t * 1.32);
    }
  });
  return (
    <group position={[-2.59, 0.05, -0.9]} {...hot(() => go("/about"))}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.008}>
        <circleGeometry args={[1.52, 96]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={T.AdditiveBlending}
          vertexShader="varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
          fragmentShader="varying vec2 v;void main(){gl_FragColor=vec4(.04,.66,1.,.65*pow(max(0.,1.-2.*length(v-.5)),1.7));}"
        />
      </mesh>
      <mesh position-y={0.12}>
        <cylinderGeometry args={[0.73, 0.86, 0.24, 96]} />
        <meshStandardMaterial
          color="#19273c"
          metalness={0.52}
          roughness={0.3}
        />
      </mesh>
      <mesh position-y={0.249}>
        <cylinderGeometry args={[0.63, 0.63, 0.022, 96]} />
        <meshBasicMaterial color="#084491" />
      </mesh>
      {[0.26, 0.49, 0.69, 0.82].map((r, i) => (
        <mesh
          key={r}
          position-y={i === 3 ? 0.085 : 0.268}
          rotation-x={-Math.PI / 2}
        >
          <torusGeometry args={[r, 0.014, 8, 96]} />
          <meshBasicMaterial color={i % 2 ? "#3cdaff" : "#b4ffff"} />
        </mesh>
      ))}
      {[0.48, 0.66, 0.84, 1.04, 1.26, 1.48].map((radius) => (
        <mesh key={radius} position-y={0.87} renderOrder={-1}>
          <cylinderGeometry args={[radius, radius * 0.4, 1.2, 64, 1, true]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            side={T.DoubleSide}
            forceSinglePass
            blending={T.AdditiveBlending}
            uniforms={uniforms}
            vertexShader={beamVertex}
            fragmentShader={beamFragment}
          />
        </mesh>
      ))}
      <group ref={display}>
        <group position-y={1.45} rotation-x={-0.19}>
          <mesh geometry={bust} position-y={-1.45}>
            <shaderMaterial
              uniforms={uniforms}
              transparent
              vertexShader={holoVertex}
              fragmentShader={holoFragment}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}
function Clock() {
  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1200;
    c.height = 312;
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }, []);
  useEffect(() => {
    const time = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZone: "Asia/Kolkata",
    });
    function update() {
      const ctx = texture.image.getContext("2d")!;
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.fillStyle = "#0e1729";
      ctx.fillRect(0, 0, 600, 156);
      ctx.fillStyle = "#ffd096";
      ctx.font = "bold 86px monospace";
      ctx.textAlign = "center";
      ctx.fillText(time.format(new Date()), 241, 110);
      ctx.font = "38px monospace";
      ctx.fillText("IST", 526, 94);
      texture.needsUpdate = true;
    }
    update();
    const timer = setInterval(update, 1000);
    return () => {
      clearInterval(timer);
      texture.dispose();
    };
  }, [texture]);
  return (
    <group position={[-3.36, 4.67, -4.55]}>
      <mesh>
        <boxGeometry args={[1.66, 0.45, 0.13]} />
        <meshStandardMaterial color="#161729" />
      </mesh>
      <mesh position={[0, 0, 0.067]}>
        <planeGeometry args={[1.6, 0.41]} />
        <meshBasicMaterial map={texture} />
      </mesh>
    </group>
  );
}
export default function Extras(props: Navigate) {
  return (
    <>
      <Clock />
      <Shelf {...props} />
      <Hologram {...props} />
    </>
  );
}
