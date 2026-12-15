import * as T from "three";

// Cross sections measured against the front portrait in pixels. Depth and
// the unseen side of the head are estimates from a single camera angle.
type Slice = [row: number, radius: number, front: number, back: number];
const head: Slice[] = [
  [290, 1, 18, 16],
  [304, 106, 163, -133],
  [344, 213, 282, -258],
  [420, 294, 360, -335],
  [512, 336, 393, -389],
  [615, 350, 360, -421],
  [740, 333, 366, -420],
  [833, 319, 356, -397],
  [935, 314, 363, -360],
  [1030, 301, 351, -307],
  [1125, 280, 346, -233],
  [1210, 255, 340, -122],
  [1280, 221, 344, 5],
  [1342, 164, 348, 133],
  [1390, 96, 336, 233],
  [1410, 1, 293, 291],
];
const jacket: Slice[] = [
  [1100, 192, 126, -184],
  [1220, 215, 164, -189],
  [1290, 251, 173, -213],
  [1350, 316, 212, -234],
  [1410, 461, 262, -259],
  [1480, 652, 297, -292],
  [1540, 766, 315, -311],
  [1600, 783, 334, -321],
  [1670, 747, 350, -319],
  [1750, 642, 355, -304],
  [1810, 503, 348, -262],
  [1850, 315, 292, -210],
  [1875, 1, 18, 16],
];
const ear: Slice[] = [
  [827, 1, 18, 16],
  [848, 43, 48, -19],
  [914, 53, 67, -34],
  [1025, 35, 62, -9],
  [1081, 1, 38, 36],
];
function relief(x: number, y: number) {
  const g = (cx: number, cy: number, w: number, h: number) =>
    Math.exp(-(((x - cx) / w) ** 2 + ((y - cy) / h) ** 2));
  const pair = (cx: number, cy: number, w: number, h: number) =>
    g(cx, cy, w, h) + g(-cx, cy, w, h);
  return (
    67 * g(0, 918, 52, 154) +
    69 * g(0, 1002, 63, 54) +
    36 * pair(73, 1018, 35, 34) +
    22 * pair(138, 761, 107, 41) -
    32 * pair(141, 836, 83, 51) +
    14 * pair(140, 833, 43, 22) +
    37 * pair(192, 956, 94, 92) +
    28 * g(0, 1111, 147, 78) +
    17 * g(0, 1117, 90, 16) +
    19 * g(0, 1150, 83, 18) -
    12 * g(0, 1202, 102, 29) +
    32 * g(0, 1307, 119, 70)
  );
}
export function portraitGeometry() {
  const vertices: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  function loft(slices: Slice[], steps: number, segments: number, side = 0) {
    const first = vertices.length / 3;
    const profile = new T.CatmullRomCurve3(
      slices.map(([y, r, f]) => new T.Vector3(y, r, f)),
    );
    const rear = new T.CatmullRomCurve3(
      slices.map(([y, r, , b]) => new T.Vector3(y, r, b)),
    );
    for (let j = 0; j <= steps; j++) {
      const { x: row, y: radius, z: front } = profile.getPoint(j / steps);
      const back = rear.getPoint(j / steps).z;
      for (let i = 0; i < segments; i++) {
        const theta = (i / segments) * Math.PI * 2,
          c = Math.cos(theta),
          s = Math.sin(theta);
        let x = radius * s,
          z = (front + back) / 2 + ((front - back) * c) / 2;
        // Project the square avatar onto the separate head, ear and suit
        // surfaces. Align eyes, nose, mouth and chin to the sculpt's rows.
        let u: number, v: number;
        if (slices === head) {
          if (c > 0) z += c * relief(x, row) + 75 * c * s * s;
          const crown = 1 - T.MathUtils.smoothstep(row, 405, 585);
          const hair =
            T.MathUtils.smoothstep(-c, -0.04, 0.44) *
            (1 - T.MathUtils.smoothstep(row, 945, 1120));
          u = 627 + x * (0.65 - 0.12 * crown - 0.24 * hair);
          v =
            row < 833
              ? 405 + (row - 833) * 0.687
              : row < 1002
                ? 405 + (row - 833) * 0.574
                : row < 1130
                  ? 502 + (row - 1002) * 0.64
                  : 584 + (row - 1130) * 0.635;
          v = T.MathUtils.lerp(
            v + 28 * crown,
            128 + 42 * c + row * 0.035,
            hair,
          );
          if (row > 1100 && c < 0) u = 627 + Math.sign(s) * radius * 0.59;
          if (row < 545) z += 8 * Math.sin(x * 0.022 + row * 0.019) * crown;
        } else if (side) {
          x += side * (331 - (row - 870) * 0.125);
          u = 627 + x * 0.67;
          v = 405 + (row - 827) * 0.62;
          z += Math.abs(x) * 0.14;
        } else {
          u = 627 + x * 0.67;
          v = Math.max(735 + Math.abs(x) * 0.29, 779 + (row - 1410) * 0.85);
          z +=
            28 * Math.exp(-(((Math.abs(x) - 320) / 70) ** 2)) * Math.max(0, c);
        }
        vertices.push(x * 0.00155, (1875 - row) * 0.00155, z * 0.00155);
        uv.push(u / 1254, 1 - v / 1254);
        if (j < steps) {
          const k = first + j * segments + i,
            n = first + j * segments + ((i + 1) % segments);
          indices.push(k, k + segments, n, n, k + segments, n + segments);
        }
      }
    }
  }
  loft(head, 144, 160);
  loft(jacket, 54, 96);
  loft(ear, 28, 32, -1);
  loft(ear, 28, 32, 1);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
export const holoVertex = `
 varying vec2 v;
 varying vec3 normalView,eye;
 varying float height, lateral;
 void main(){
  v=uv;
  vec4 mv=modelViewMatrix*vec4(position,1.);
  normalView=normalMatrix*normal;
  eye=-mv.xyz;
  height=position.y;
  lateral=position.x;
  gl_Position=projectionMatrix*mv;
 }`;
export const holoFragment = `
 uniform sampler2D face;
 uniform float time;
 varying vec2 v;
 varying vec3 normalView,eye;
 varying float height, lateral;
 void main(){
  vec3 n=normalize(normalView);
  float facing=max(0.,dot(n,normalize(eye)));
  float rim=pow(1.-facing,3.);
  vec3 rgb=texture2D(face,v).rgb;
  float lum=dot(rgb,vec3(.299,.587,.114));
  vec3 tint=vec3(.018,.06,.115)+vec3(.51,.95,1.24)*lum;
  float key=max(dot(n,normalize(vec3(-.5,.7,.65))),0.);
  vec3 col=mix(tint,rgb,.88)*(.9+.26*key);
  float sweep=exp(-35.*abs(height-2.7*fract(time*.14)));
  col+=vec3(.04,.56,.88)*(.65*rim+.12*sweep+.38*exp(-4.*height));
  // Feather the jacket along a curved contour, higher at the outer shoulders.
  float edge=height-.31*lateral*lateral;
  float opacity=smoothstep(.015,.53,edge);
  float light=1.-smoothstep(.08,.62,edge);
  col=mix(col,vec3(.055,.62,1.),light*.92);
  if(opacity<.004)discard;
  gl_FragColor=vec4(col,opacity);
  #include <colorspace_fragment>
 }`;

// Nested, open cones soften the beam from its bright core to its perimeter.
export const beamVertex = `
 varying vec2 v;
 void main(){
  v=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
export const beamFragment = `
 uniform float time;
 varying vec2 v;
 void main(){
  float phase=6.283185*v.x;
  float rays=pow(.5+.5*cos(phase*19.+time*.52),8.);
  float shimmer=.93+.07*sin(phase*7.+time*1.2);
  float falloff=1.-smoothstep(.0,1.,v.y);
  float glow=(.068+.033*rays)*shimmer*falloff;
  gl_FragColor=vec4(.09,.68,1.,glow);
 }`;
