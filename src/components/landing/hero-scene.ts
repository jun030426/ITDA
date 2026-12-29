import * as THREE from "three";

/**
 * 첫 화면의 3D 장면.
 * 스크롤 진행률(0~1)을 받아 한 장면을 영상처럼 이어서 보여 준다.
 *   0.00  로고의 두 고리(의뢰자, 수행자)가 이어져 있다
 *   ~0.17 고리가 떨어지고, 그 사이에 윤곽만 있는 판이 흩어진다(다 됐는지 알 수 없는 결과물)
 *   ~0.46 판이 과업 항목 순서로 쌓이고, 판마다 확인 방법이 적힌다
 *   ~0.68 매니저의 점검 틀이 위에서 아래로 지나간다. 확인됨은 청록, 확인 필요는 주황
 *   ~0.78 확인이 필요한 판이 빠졌다가 고쳐져 돌아온다
 *   ~0.91 판이 닫히고, 의뢰자 고리에서 수행자 고리로 지급 선이 올라간다
 *   ~1.00 판이 사라지고 두 고리가 다시 로고로 이어진다
 */

// 색은 로고에서 가져왔다
const COLOR = {
  background: 0x0e1730,
  plate: 0x22355c,
  plateEdge: 0x6f82a8,
  row: 0x8793ab,
  paper: 0xe9edf5,
  point: 0x4cc2bf,
  amber: 0xf0a23a,
  grid: 0x24365c,
};

const ROW_COUNT = 2;
const ROW_LENGTHS = [0.86, 0.62, 0.74];

type Range = readonly [number, number];

/** 장면이 바뀌는 스크롤 구간. 글과 이름표도 이 값을 같이 쓴다 */
export const TIMELINE = {
  apart: [0.07, 0.17] as Range,
  ghost: [0.09, 0.16] as Range,
  stack: [0.24, 0.36] as Range,
  gather: [0.24, 0.33] as Range,
  gatherStep: 0.006,
  spread: [0.34, 0.44] as Range,
  rowIn: [0.37, 0.43] as Range,
  rowInStep: 0.006,
  tagsIn: [0.42, 0.47] as Range,
  scan: [0.53, 0.68] as Range,
  recheck: [0.725, 0.785] as Range,
  tagsOut: [0.79, 0.83] as Range,
  close: [0.8, 0.87] as Range,
  pay: [0.83, 0.905] as Range,
  finale: [0.915, 0.985] as Range,
};

// 카메라 위치. 방위각(az), 고도(el), 거리(dist)를 구간마다 부드럽게 잇는다
const CAMERA_KEYS = [
  { p: 0.0, az: -0.42, el: 0.16, dist: 7.6 },
  { p: 0.17, az: 0.14, el: 0.1, dist: 10.8 },
  { p: 0.36, az: 0.55, el: 0.22, dist: 9.6 },
  { p: 0.46, az: 1.02, el: 0.46, dist: 12.6 },
  { p: 0.7, az: 1.3, el: 0.4, dist: 12.8 },
  { p: 0.9, az: 1.48, el: 0.24, dist: 11.2 },
  { p: 1.0, az: -0.3, el: 0.14, dist: 8.2 },
];

// 고리가 떨어져 있을 때의 자세
const APART = {
  client: { position: [-1.5, -0.2, -0.5], yaw: 0.6 },
  provider: { position: [1.55, 0.2, 0.5], yaw: -0.5 },
} as const;

// 판이 흩어져 있을 때의 자세(위치, 기울기)
const SCATTER: readonly (readonly [readonly [number, number, number], readonly [number, number, number]])[] = [
  [[-0.45, -1.15, 0.45], [0.35, -0.5, 0.15]],
  [[0.55, -0.85, 0.1], [-0.45, 0.2, -0.3]],
  [[-0.15, -0.5, -0.5], [0.2, -0.4, 0.5]],
  [[0.45, -0.1, 0.45], [-0.3, 0.6, -0.25]],
  [[-0.5, 0.2, -0.15], [0.5, 0.3, 0.2]],
  [[0.3, 0.55, -0.4], [-0.2, -0.5, 0.35]],
  [[-0.3, 0.9, 0.35], [0.4, 0.45, -0.3]],
  [[0.4, 1.2, 0.05], [-0.5, -0.2, 0.25]],
];

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = THREE.MathUtils.lerp;

export function smooth(from: number, to: number, v: number) {
  const t = clamp01((v - from) / (to - from));
  return t * t * (3 - 2 * t);
}

// 가운데가 원점인 둥근 정사각형 경로
function roundedSquare<T extends THREE.Path>(path: T, half: number, radius: number): T {
  const inner = half - radius;
  path.moveTo(-inner, -half);
  path.lineTo(inner, -half);
  path.absarc(inner, -inner, radius, -Math.PI / 2, 0, false);
  path.lineTo(half, inner);
  path.absarc(inner, inner, radius, 0, Math.PI / 2, false);
  path.lineTo(-inner, half);
  path.absarc(-inner, inner, radius, Math.PI / 2, Math.PI, false);
  path.lineTo(-half, -inner);
  path.absarc(-inner, -inner, radius, Math.PI, Math.PI * 1.5, false);
  return path;
}

// 로고의 고리 하나. 비율은 로고(한 변 74, 선 굵기 14, 모서리 16)를 따른다
function createRingGeometry(half: number, stroke: number, radius: number, depth: number, bevel: number) {
  const shape = roundedSquare(new THREE.Shape(), half, radius);
  shape.holes.push(roundedSquare(new THREE.Path(), half - stroke, Math.max(radius - stroke, 0.02)));
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

// 과업 항목 판. 눕힌 상태(y가 위)로 만든다
function createPlateGeometry(half: number, radius: number, thickness: number) {
  const geometry = new THREE.ExtrudeGeometry(roundedSquare(new THREE.Shape(), half, radius), {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geometry.translate(0, 0, -thickness / 2);
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

type Plate = {
  group: THREE.Group;
  slab: THREE.MeshStandardMaterial;
  edge: THREE.LineBasicMaterial;
  bars: THREE.Mesh[];
  checks: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[];
  /** 항목 번호. 맨 위 판이 1번이다 */
  item: number;
  needsCheck: boolean;
  restY: number;
  scatterPosition: THREE.Vector3;
  scatterRotation: THREE.Quaternion;
};

type RingPose = {
  logo: THREE.Vector3;
  apart: THREE.Vector3;
  apartRotation: THREE.Quaternion;
};

export type Anchor = { x: number; y: number };

/** 이름표가 붙을 화면 좌표. 그릴 때마다 새로 계산한다 */
export type Anchors = {
  client: Anchor;
  provider: Anchor;
  manager: Anchor;
  pay: Anchor;
  /** 항목 번호 순서(0번 칸이 1번 항목) */
  plates: (Anchor & { judged: number })[];
};

export class HeroScene {
  /** 넓은 화면인지. 좁은 화면에서는 항목 이름표를 보이지 않는다 */
  wide = true;
  readonly anchors: Anchors;

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
  private stage = new THREE.Group();
  private ringClient: THREE.Mesh;
  private ringProvider: THREE.Mesh;
  private providerMaterial: THREE.MeshStandardMaterial;
  private plates: Plate[] = [];
  private scan = new THREE.Group();
  private scanLine: THREE.MeshBasicMaterial;
  private scanFill: THREE.MeshBasicMaterial;
  private payLine: THREE.Mesh;
  private payHead: THREE.Mesh;
  private payMaterial: THREE.MeshBasicMaterial;
  private disposables: { dispose: () => void }[] = [];

  private width = 1;
  private height = 1;
  private pointer = new THREE.Vector2();
  private pointerEased = new THREE.Vector2();

  private readonly plateCount: number;
  private readonly clientPose: RingPose;
  private readonly providerPose: RingPose;
  private readonly facing = new THREE.Quaternion();
  private readonly lying = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  // 매 프레임 다시 쓰는 임시 값
  private readonly tempVector = new THREE.Vector3();
  private readonly tempQuaternion = new THREE.Quaternion();
  private readonly right = new THREE.Vector3();
  private readonly tint = new THREE.Color();
  private readonly rowColor = new THREE.Color(COLOR.row);
  private readonly edgeColor = new THREE.Color(COLOR.plateEdge);
  private readonly pointColor = new THREE.Color(COLOR.point);
  private readonly amberColor = new THREE.Color(COLOR.amber);

  /**
   * @param itemCount 과업 항목 수(판의 수)
   * @param checkItem 확인 필요로 나오는 항목 번호. 없으면 0
   */
  constructor(canvas: HTMLCanvasElement, itemCount: number, checkItem: number) {
    this.plateCount = itemCount;
    this.anchors = {
      client: { x: 0, y: 0 },
      provider: { x: 0, y: 0 },
      manager: { x: 0, y: 0 },
      pay: { x: 0, y: 0 },
      plates: Array.from({ length: itemCount }, () => ({ x: 0, y: 0, judged: 0 })),
    };

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(COLOR.background);

    this.scene.fog = new THREE.Fog(COLOR.background, 12, 30);
    this.scene.add(this.stage);

    // 조명: 위에서 비추는 주광 하나, 뒤에서 윤곽을 잡는 포인트 컬러 하나
    this.scene.add(new THREE.HemisphereLight(0xc9d6ff, 0x0b1226, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(4, 6, 5);
    this.scene.add(key);
    const rim = new THREE.PointLight(COLOR.point, 40, 24);
    rim.position.set(-3.5, 1.5, -3.5);
    this.scene.add(rim);

    // 바닥 격자. 멀어질수록 안개에 묻힌다
    const grid = new THREE.GridHelper(60, 60, COLOR.grid, COLOR.grid);
    grid.position.y = -3.6;
    this.scene.add(grid);
    this.track(grid);

    // 고리 두 개
    const ringGeometry = this.track(createRingGeometry(1, 0.378, 0.62, 0.26, 0.02));
    const clientMaterial = this.track(
      new THREE.MeshStandardMaterial({ color: COLOR.paper, roughness: 0.38, metalness: 0.05 }),
    );
    this.providerMaterial = this.track(
      new THREE.MeshStandardMaterial({
        color: COLOR.point,
        roughness: 0.32,
        metalness: 0.05,
        emissive: COLOR.point,
        emissiveIntensity: 0.12,
      }),
    );
    this.ringClient = new THREE.Mesh(ringGeometry, clientMaterial);
    this.ringProvider = new THREE.Mesh(ringGeometry, this.providerMaterial);
    this.stage.add(this.ringClient, this.ringProvider);

    const up = new THREE.Vector3(0, 1, 0);
    this.clientPose = {
      logo: new THREE.Vector3(-0.49, -0.35, -0.2),
      apart: new THREE.Vector3(...APART.client.position),
      apartRotation: new THREE.Quaternion().setFromAxisAngle(up, APART.client.yaw),
    };
    this.providerPose = {
      logo: new THREE.Vector3(0.49, 0.35, 0.2),
      apart: new THREE.Vector3(...APART.provider.position),
      apartRotation: new THREE.Quaternion().setFromAxisAngle(up, APART.provider.yaw),
    };

    this.buildPlates(checkItem);

    // 매니저의 점검 틀
    const scanGeometry = this.track(createRingGeometry(1.26, 0.045, 0.34, 0.03, 0));
    const fillGeometry = this.track(new THREE.ShapeGeometry(roundedSquare(new THREE.Shape(), 1.26, 0.34), 12));
    this.scanLine = this.track(new THREE.MeshBasicMaterial({ color: COLOR.point, transparent: true, opacity: 0 }));
    this.scanFill = this.track(
      new THREE.MeshBasicMaterial({
        color: COLOR.point,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const scanFrame = new THREE.Mesh(scanGeometry, this.scanLine);
    const scanPlane = new THREE.Mesh(fillGeometry, this.scanFill);
    scanFrame.rotation.x = -Math.PI / 2;
    scanPlane.rotation.x = -Math.PI / 2;
    this.scan.add(scanFrame, scanPlane);
    this.stage.add(this.scan);

    // 지급 선: 의뢰자 고리(아래)에서 수행자 고리(위)로 올라간다
    this.payMaterial = this.track(new THREE.MeshBasicMaterial({ color: COLOR.point, transparent: true, opacity: 0 }));
    const payGeometry = this.track(new THREE.BoxGeometry(0.05, 1, 0.05));
    payGeometry.translate(0, 0.5, 0); // 아래쪽 끝을 기준으로 늘어나게 한다
    this.payLine = new THREE.Mesh(payGeometry, this.payMaterial);
    this.payHead = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.2, 0.06, 0.2)), this.payMaterial);
    this.stage.add(this.payLine, this.payHead);
  }

  private track<T extends { dispose: () => void }>(resource: T): T {
    this.disposables.push(resource);
    return resource;
  }

  private buildPlates(checkItem: number) {
    const slabGeometry = this.track(createPlateGeometry(0.75, 0.14, 0.07));
    const edgeGeometry = this.track(new THREE.EdgesGeometry(slabGeometry, 30));
    // 항목 줄은 옆에서 보는 카메라(+x 쪽)에서 가로로 읽히도록 z 방향으로 놓는다
    const barGeometry = this.track(new THREE.BoxGeometry(0.07, 0.02, 1));
    barGeometry.translate(0, 0, -0.5); // 한쪽 끝을 기준으로 늘어나게 한다
    const checkGeometry = this.track(new THREE.BoxGeometry(0.15, 0.024, 0.15));
    const barMaterial = this.track(new THREE.MeshStandardMaterial({ color: COLOR.row, roughness: 0.6 }));

    for (let i = 0; i < this.plateCount; i++) {
      const group = new THREE.Group();
      const slab = this.track(
        new THREE.MeshStandardMaterial({
          color: COLOR.plate,
          roughness: 0.5,
          metalness: 0.1,
          transparent: true,
          emissive: COLOR.point,
          emissiveIntensity: 0,
        }),
      );
      const edge = this.track(new THREE.LineBasicMaterial({ color: COLOR.plateEdge, transparent: true }));
      group.add(new THREE.Mesh(slabGeometry, slab), new THREE.LineSegments(edgeGeometry, edge));

      const bars: THREE.Mesh[] = [];
      const checks: Plate["checks"] = [];
      for (let j = 0; j < ROW_COUNT; j++) {
        const x = (j - (ROW_COUNT - 1) / 2) * 0.44;
        const check = new THREE.Mesh(
          checkGeometry,
          this.track(
            new THREE.MeshStandardMaterial({
              color: COLOR.row,
              roughness: 0.5,
              emissive: COLOR.point,
              emissiveIntensity: 0,
            }),
          ),
        );
        check.position.set(x, 0.058, 0.5);
        const bar = new THREE.Mesh(barGeometry, barMaterial);
        bar.position.set(x, 0.056, 0.34);
        bar.userData.length = ROW_LENGTHS[(i + j) % ROW_LENGTHS.length];
        group.add(check, bar);
        checks.push(check);
        bars.push(bar);
      }

      const [position, rotation] = SCATTER[i % SCATTER.length];
      const item = this.plateCount - i;
      this.stage.add(group);
      this.plates.push({
        group,
        slab,
        edge,
        bars,
        checks,
        item,
        needsCheck: item === checkItem,
        restY: 0,
        scatterPosition: new THREE.Vector3(...position),
        scatterRotation: new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
      });
    }
  }

  resize(width: number, height: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    // 넓은 화면에서는 장면을 오른쪽으로, 좁은 화면에서는 위쪽으로 밀어 글 자리를 비운다
    this.wide = this.width >= 900;
    // 세로로 긴 화면에서는 시야각을 넓혀 장면이 좌우로 잘리지 않게 한다
    this.camera.fov = this.wide ? 32 : 58;
    this.camera.setViewOffset(
      this.width,
      this.height,
      this.wide ? -this.width * 0.17 : 0,
      this.wide ? 0 : this.height * 0.17,
      this.width,
      this.height,
    );
    this.camera.updateProjectionMatrix();
  }

  // 화면 가운데를 0으로 한 포인터 위치(-1~1)
  setPointer(x: number, y: number) {
    this.pointer.set(x, y);
  }

  // 고리 하나를 로고 자세 → 떨어진 자세 → 덮개 자세로 옮긴다
  private placeRing(ring: THREE.Mesh, pose: RingPose, apart: number, stack: number, capY: number) {
    ring.position.lerpVectors(pose.logo, pose.apart, apart).lerp(this.tempVector.set(0, capY, 0), stack);
    ring.quaternion.slerpQuaternions(this.facing, pose.apartRotation, apart).slerp(this.lying, stack);
  }

  // 무대 안의 점(tempVector)을 화면 좌표로 바꿔 out에 적는다
  private project(out: Anchor) {
    this.stage.localToWorld(this.tempVector).project(this.camera);
    out.x = ((this.tempVector.x + 1) / 2) * this.width;
    out.y = ((1 - this.tempVector.y) / 2) * this.height;
  }

  // progress: 스크롤 진행률(0~1), time: 초, idle: 가만히 있을 때의 흔들림 여부
  render(progress: number, time: number, idle: boolean) {
    const T = TIMELINE;
    const p = clamp01(progress);
    const sway = idle ? 1 : 0;
    const count = this.plateCount;
    const finale = smooth(T.finale[0], T.finale[1], p);
    const apart = smooth(T.apart[0], T.apart[1], p) * (1 - finale);
    const ghost = smooth(T.ghost[0], T.ghost[1], p);
    const stack = smooth(T.stack[0], T.stack[1], p) * (1 - finale);
    const spread = smooth(T.spread[0], T.spread[1], p) * (1 - smooth(T.close[0], T.close[1], p));
    const recheck = smooth(T.recheck[0], T.recheck[1], p);
    const pay = smooth(T.pay[0], T.pay[1], p);
    const gap = lerp(0.2, 0.47, spread);
    // 판 사이가 벌어질 때 덮개도 더 물러나 맨 위 판을 가리지 않게 한다
    const capY = ((count - 1) / 2) * gap + 0.4 + spread * 0.3;

    this.placeRing(this.ringClient, this.clientPose, apart, stack, -capY);
    this.placeRing(this.ringProvider, this.providerPose, apart, stack, capY);
    // 지급이 닿으면 수행자 고리가 밝아진다
    this.providerMaterial.emissiveIntensity = 0.12 + smooth(0.85, 1, pay) * 0.5 * (1 - finale) + finale * 0.1;

    // 점검 틀: 위 덮개 위에서 아래 덮개 아래까지
    const scanProgress = clamp01((p - T.scan[0]) / (T.scan[1] - T.scan[0]));
    const scanY = lerp(capY + 0.45, -capY - 0.45, scanProgress);
    const scanVisible = smooth(T.scan[0] - 0.03, T.scan[0], p) * (1 - smooth(T.scan[1], T.scan[1] + 0.04, p));
    this.scan.position.y = scanY;
    this.scan.visible = scanVisible > 0.001;
    this.scanLine.opacity = scanVisible;
    this.scanFill.opacity = scanVisible * 0.1;

    this.plates.forEach((plate, i) => {
      const y = (i - (count - 1) / 2) * gap;
      plate.restY = y;
      // 흩어진 윤곽 → 제자리에 쌓이며 속이 찬다. 아래 판부터 모인다
      const gathered = smooth(T.gather[0] + i * T.gatherStep, T.gather[1] + i * T.gatherStep, p);
      const drift = Math.sin(time * 0.6 + i * 1.7) * 0.06 * sway * (1 - gathered);
      plate.group.visible = ghost > 0.001 && finale < 0.999;
      plate.group.position.copy(plate.scatterPosition).lerp(this.tempVector.set(0, y, 0), gathered);
      plate.group.position.y += drift;
      // 확인이 필요한 판은 옆으로 빠졌다가 고쳐져 돌아온다
      if (plate.needsCheck) plate.group.position.z += Math.sin(recheck * Math.PI) * 1.5;
      plate.group.quaternion.copy(plate.scatterRotation).slerp(this.tempQuaternion.identity(), gathered);
      plate.group.scale.setScalar(lerp(0.62, 1, gathered) * (1 - finale));
      plate.slab.opacity = gathered;
      plate.slab.depthWrite = gathered > 0.5;

      // 위쪽 판부터 항목이 적힌다
      const order = count - 1 - i;
      const written = smooth(T.rowIn[0] + order * T.rowInStep, T.rowIn[1] + order * T.rowInStep, p);
      // 점검 틀이 지나간 판은 판정 색으로 바뀐다
      const judged = scanProgress > 0 ? clamp01((y - scanY - 0.1) / 0.3) : 0;
      // 확인됨은 포인트 색, 확인 필요는 주황. 다시 확인되면 포인트 색이 된다
      this.tint.copy(this.pointColor);
      if (plate.needsCheck) this.tint.lerpColors(this.amberColor, this.pointColor, smooth(0.45, 0.75, recheck));

      plate.edge.color.lerpColors(this.edgeColor, this.tint, judged * 0.9);
      plate.edge.opacity = ghost * lerp(0.5, 0.8, gathered);
      plate.slab.emissive.copy(this.tint);
      plate.slab.emissiveIntensity = judged * (plate.needsCheck ? 0.22 : 0.1) + pay * 0.1;
      plate.bars.forEach((bar) => {
        bar.visible = written > 0.001;
        bar.scale.z = Math.max(0.001, written * (bar.userData.length as number));
      });
      plate.checks.forEach((check) => {
        check.visible = written > 0.001;
        check.scale.setScalar(Math.max(0.001, written) * (1 + 0.25 * Math.sin(judged * Math.PI)));
        check.material.color.lerpColors(this.rowColor, this.tint, judged);
        check.material.emissive.copy(this.tint);
        check.material.emissiveIntensity = judged * 0.6;
      });
      this.anchors.plates[plate.item - 1].judged = judged;
    });

    // 지급 선
    const payVisible =
      smooth(T.pay[0], T.pay[0] + 0.015, p) * (1 - smooth(T.finale[0] - 0.01, T.finale[0] + 0.02, p));
    const payHeight = Math.max(0.001, pay * capY * 2);
    this.payLine.visible = this.payHead.visible = payVisible > 0.001;
    this.payMaterial.opacity = payVisible;
    this.payLine.position.set(0, -capY, 1.08);
    this.payLine.scale.y = payHeight;
    this.payHead.position.set(0, -capY + payHeight, 1.08);

    // 가만히 있을 때의 느린 흔들림
    this.stage.rotation.y = Math.sin(time * 0.4) * 0.05 * sway;
    this.stage.position.y = Math.sin(time * 0.7) * 0.04 * sway;

    // 카메라
    let index = 0;
    while (index < CAMERA_KEYS.length - 2 && p > CAMERA_KEYS[index + 1].p) index++;
    const from = CAMERA_KEYS[index];
    const to = CAMERA_KEYS[index + 1];
    const t = smooth(from.p, to.p, p);
    this.pointerEased.lerp(this.pointer, 0.06);
    const az = lerp(from.az, to.az, t) + this.pointerEased.x * 0.06;
    const el = lerp(from.el, to.el, t) - this.pointerEased.y * 0.04;
    const dist = lerp(from.dist, to.dist, t);
    this.camera.position.set(
      Math.sin(az) * Math.cos(el) * dist,
      Math.sin(el) * dist,
      Math.cos(az) * Math.cos(el) * dist,
    );
    this.camera.lookAt(0, 0, 0);
    this.camera.updateMatrixWorld();
    this.stage.updateMatrixWorld();

    // 이름표 자리. 카메라의 오른쪽 방향으로 조금 떨어뜨린다
    this.right.setFromMatrixColumn(this.camera.matrixWorld, 0);
    const a = this.anchors;
    this.tempVector.copy(this.ringClient.position).addScaledVector(this.right, -1.25);
    this.project(a.client);
    this.tempVector.copy(this.ringProvider.position).addScaledVector(this.right, 1.25);
    this.project(a.provider);
    this.tempVector.set(0, scanY, 0).addScaledVector(this.right, -1.5);
    this.project(a.manager);
    this.tempVector.copy(this.payHead.position).addScaledVector(this.right, -0.3);
    this.project(a.pay);
    this.plates.forEach((plate) => {
      // 판이 옆으로 빠져도 이름표는 제자리에 둔다
      this.tempVector.set(0, plate.restY, 0).addScaledVector(this.right, 1.02);
      this.project(a.plates[plate.item - 1]);
    });

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposables.forEach((resource) => resource.dispose());
    this.renderer.dispose();
  }
}
