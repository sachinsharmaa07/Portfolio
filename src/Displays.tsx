import { useEffect, useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import * as T from "three";
import { portrait, dayLabel, social, timeOfDay } from "./StudioUI";
function surface(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
export function Monitor() {
  const photo = useLoader(T.TextureLoader, "/sonoma.webp");
  const avatar = useLoader(T.TextureLoader, portrait);
  const screen = useMemo(() => surface(1920, 1080), []);
  useEffect(() => {
    const ctx = screen.image.getContext("2d")!;
    let last = "";
    const render = () => {
      const now = new Date(),
        time = timeOfDay(now);
      if (time === last) return;
      last = time;
      ctx.shadowBlur = 0;
      ctx.drawImage(photo.image, 0, -420, 1920, 1920);
      ctx.fillStyle = "#070a251f";
      ctx.fillRect(0, 0, 1920, 1080);
      ctx.textAlign = "center";
      ctx.fillStyle = "white";
      ctx.shadowColor = "#11234470";
      ctx.shadowBlur = 14;
      ctx.font = "500 52px -apple-system, sans-serif";
      ctx.fillText(dayLabel(now), 960, 196);
      ctx.font = "650 238px -apple-system, sans-serif";
      ctx.fillText(time, 960, 418);
      ctx.beginPath();
      ctx.arc(960, 838, 56, 0, Math.PI * 2);
      ctx.save();
      ctx.clip();
      const { width, height } = avatar.image,
        side = Math.min(width, height);
      ctx.drawImage(
        avatar.image,
        (width - side) / 2,
        (height - side) / 2,
        side,
        side,
        904,
        782,
        112,
        112,
      );
      ctx.restore();
      ctx.font = "600 32px -apple-system, sans-serif";
      ctx.fillText("Sachin Kumar", 960, 947);
      ctx.font = "400 22px -apple-system, sans-serif";
      ctx.fillText("Click or tap to unlock", 960, 995);
      screen.needsUpdate = true;
    };
    render();
    const id = setInterval(render, 1000);
    return () => {
      clearInterval(id);
      screen.dispose();
    };
  }, [screen, photo, avatar]);
  return (
    <mesh position={[0, -0.005, 0]}>
      <planeGeometry args={[2.48, 1.395]} />
      <meshBasicMaterial map={screen} />
    </mesh>
  );
}
export function Signs() {
  const maps = useMemo(
    () =>
      social.map(({ icon, color }) => {
        const texture = surface(768, 768);
        const ctx = texture.image.getContext("2d")!;
        ctx.beginPath();
        ctx.roundRect(0, 0, 768, 768, 120);
        ctx.fillStyle = color;
        ctx.fill();
        const [w, h, , , d] = icon.icon;
        const scale = 548 / Math.max(w, h);
        ctx.translate((768 - w * scale) / 2, (768 - h * scale) / 2);
        ctx.scale(scale, scale);
        ctx.fillStyle = "white";
        ctx.fill(new Path2D(String(d)));
        return texture;
      }),
    [],
  );
  useEffect(() => () => maps.forEach((m) => m.dispose()), [maps]);
  return (
    <>
      {social.map(({ x, y, url, label }, i) => (
        <mesh
          key={label}
          position={[x, y, -4.557]}
          onPointerOver={() => (document.body.style.cursor = "pointer")}
          onPointerOut={() => (document.body.style.cursor = "")}
          onClick={(e) => {
            e.stopPropagation();
            if (e.delta < 6) window.open(url, "_blank", "noopener,noreferrer");
          }}
        >
          <planeGeometry args={[0.705, 0.705]} />
          <meshBasicMaterial map={maps[i]} transparent />
        </mesh>
      ))}
    </>
  );
}
