import * as T from "three";
// Relight the baked materials by world position. Keep the source occlusion,
// wood grain and shadow detail while adding local pools of light.
export function night(map: T.Texture) {
  const m = new T.MeshBasicMaterial({ map });
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec3 worldPos;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n worldPos=(modelMatrix*vec4(position,1.)).xyz;",
      );
    s.fragmentShader =
      "varying vec3 worldPos;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
 vec3 p=worldPos;
 float lamp=exp(-.88*length((p-vec3(-.4,2.5,-4.1))*vec3(.94,1.,1.)));
 float shelf=exp(-1.9*length((p-vec3(1.55,4.,-4.4))*vec3(.38,1.,1.)));
 float moon=exp(-.59*length((p-vec3(4.2,3.4,-1.45))*vec3(1.,.88,1.)));
 float screen=exp(-1.1*distance(p,vec3(1.55,2.4,-3.55)));
 float arcade=exp(-1.05*distance(p,vec3(3.65,3.,2.5)));
 float board=exp(-1.2*distance(p,vec3(-3.35,3.2,-4.5)));
 vec3 light=vec3(.105,.146,.36)+vec3(3.2,1.15,.24)*(lamp+shelf*.58)+vec3(.25,.84,2.65)*(moon+screen+board)+vec3(1.9,.19,.55)*arcade;
 outgoingLight=outgoingLight*light+vec3(.005,.007,.018)+vec3(.058,.021,.004)*lamp+vec3(.007,.05,.16)*moon;
 #include <opaque_fragment>`,
      );
  };
  return m;
}
export function woven() {
  const c = document.createElement("canvas");
  c.width = c.height = 768;
  const ctx = c.getContext("2d")!;
  ctx.translate(384, 384);
  ctx.fillStyle = "#96442e";
  ctx.fillRect(-384, -384, 768, 768);
  for (let r = 8; r <= 384; r += 3) {
    ctx.strokeStyle =
      r > 310 && r < 340 ? "#edab68" : r % 2 ? "#b96839" : "#d88554";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 2 * Math.PI);
    ctx.stroke();
  }
  for (let i = 0; i < 60000; i++) {
    ctx.fillStyle = i % 2 ? "#0003" : "#fff3";
    ctx.fillRect(Math.random() * 768 - 384, Math.random() * 768 - 384, 2, 2);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
