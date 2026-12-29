"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { taskItems } from "@/lib/sample";
import type { Anchor, HeroScene } from "./hero-scene";
import { TIMELINE as T, clamp01, smooth } from "./hero-scene";

/**
 * 첫 화면의 고정 구간.
 * 스크롤하는 동안 화면이 고정되고 3D 장면이 이어진다. 글 묶음은 여섯 개다:
 * 첫 화면, 걱정, 기준, 점검, 지급, 마무리.
 * 글은 장면마다 큰 낱말 하나와 짧은 한 줄만 둔다. 자세한 내용은 3D 장면과 아래 구역이 맡는다.
 * 3D를 쓸 수 없는 환경에서는 글만 보인다.
 */

// 글 묶음이 보이는 스크롤 구간
const WINDOWS = [
  { from: -1, to: 0.06 },
  { from: 0.11, to: 0.22 },
  { from: 0.3, to: 0.475 },
  { from: 0.535, to: 0.7 },
  { from: 0.75, to: 0.905 },
  { from: 0.95, to: 2 },
];
const FADE = 0.04;

// 아래쪽 장면 버튼. at은 눌렀을 때 이동할 진행률, until은 이 장면으로 치는 구간의 끝
const CHAPTERS = [
  { label: "걱정", at: 0.17, until: 0.26 },
  { label: "기준", at: 0.455, until: 0.505 },
  { label: "점검", at: 0.69, until: 0.73 },
  { label: "지급", at: 0.895, until: 0.93 },
];
const FIRST_CHAPTER_FROM = 0.09;

// 가운데 네 장면의 글. 큰 낱말 하나와 짧은 한 줄
const SCENES = [
  { step: "맡기고 나면", word: "다 된 걸까?", line: "" },
  { step: "01", word: "기준", line: "계약할 때 확인 방법을 정합니다." },
  { step: "02", word: "점검", line: "매니저가 먼저 봅니다." },
  { step: "03", word: "지급", line: "확인한 뒤에 승인합니다." },
];

// 화면에 보이는 과업 항목은 예시 프로젝트의 것이다
const CHECK_ITEM = taskItems.find((t) => t.result === "check")?.no ?? 0;

const WHO = [
  { key: "client", label: "의뢰자", dot: "#e9edf5", alignRight: true },
  { key: "provider", label: "수행자", dot: "#4cc2bf", alignRight: false },
  { key: "manager", label: "매니저 점검", dot: "#4cc2bf", alignRight: true },
  { key: "pay", label: "지급", dot: "#4cc2bf", alignRight: true },
] as const;

type TagMode = "" | "ok" | "warn" | "again";
const TAG_TEXT: Record<TagMode, string> = { "": "", ok: "확인됨", warn: "확인 필요", again: "다시 확인됨" };

function place(el: HTMLElement | null, anchor: Anchor, opacity: number, alignRight = false, dy = -13) {
  if (!el) return;
  el.style.opacity = opacity.toFixed(3);
  el.style.transform = `translate(${anchor.x.toFixed(1)}px, ${(anchor.y + dy).toFixed(1)}px)${
    alignRight ? " translateX(-100%)" : ""
  }`;
}

export function HeroSequence() {
  const sequenceRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const chapterRef = useRef<HTMLElement>(null);
  const chapterButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const progressRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const whoRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tagRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tagStateRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const sequence = sequenceRef.current;
    const canvas = canvasRef.current;
    if (!sequence || !canvas) return;

    const header = document.querySelector<HTMLElement>(".landing-header");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let scene: HeroScene | null = null;
    let cancelled = false;
    let frame = 0;
    let onScreen = true;

    const resize = () => scene?.resize(canvas.clientWidth, canvas.clientHeight);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    // 3D 도구는 화면이 뜬 뒤에 따로 불러온다. 첫 글이 먼저 보인다
    import("./hero-scene")
      .then(({ HeroScene }) => {
        if (cancelled) return;
        try {
          scene = new HeroScene(canvas, taskItems.length, CHECK_ITEM);
          resize();
          canvas.dataset.ready = "true";
        } catch {
          // WebGL을 쓸 수 없는 환경에서는 3D 없이 글만 보여 준다
          canvas.hidden = true;
        }
      })
      .catch(() => {
        canvas.hidden = true;
      });

    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
    });
    visibility.observe(sequence);

    const onPointerMove = (event: PointerEvent) => {
      if (motion.matches) return;
      scene?.setPointer((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onPointerMove);

    // 고정 구간 안에서 스크롤이 진행된 정도
    const pinProgress = () => {
      const rect = sequence.getBoundingClientRect();
      const distance = rect.height - window.innerHeight;
      return { p: distance > 0 ? clamp01(-rect.top / distance) : 0, bottom: rect.bottom };
    };

    let eased = pinProgress().p;
    let activeChapter = -2;
    let headerDark: boolean | null = null;
    const tagModes: TagMode[] = taskItems.map(() => "");

    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      const { p: target, bottom } = pinProgress();

      // 고정 구간을 지나면 위쪽 메뉴가 밝은 바탕으로 바뀐다
      const dark = bottom > 64;
      if (dark !== headerDark && header) {
        headerDark = dark;
        header.dataset.dark = dark ? "true" : "false";
      }
      if (!onScreen) return;

      // 휠이 끊겨도 장면이 영상처럼 이어지도록 진행률이 부드럽게 따라가게 한다
      eased = motion.matches ? target : eased + (target - eased) * 0.085;
      if (Math.abs(target - eased) < 0.00005) eased = target;
      const p = eased;

      panelRefs.current.forEach((panel, i) => {
        if (!panel) return;
        const { from, to } = WINDOWS[i];
        const shown = smooth(from - FADE, from, p) * (1 - smooth(to, to + FADE, p));
        // 들어올 때는 아래에서, 나갈 때는 위로
        const shift = p < from ? (1 - shown) * 28 : (shown - 1) * 28;
        panel.style.opacity = shown.toFixed(3);
        panel.style.setProperty("--shift", `${shift.toFixed(1)}px`);
        panel.inert = shown < 0.5;
      });

      if (progressRef.current) progressRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      if (hintRef.current) hintRef.current.style.opacity = (1 - smooth(0.01, 0.05, p)).toFixed(3);
      if (chapterRef.current) {
        const shown = smooth(0.06, 0.11, p);
        chapterRef.current.style.opacity = shown.toFixed(3);
        chapterRef.current.inert = shown < 0.5;
      }

      const current = p < FIRST_CHAPTER_FROM ? -1 : CHAPTERS.findIndex((chapter) => p < chapter.until);
      if (current !== activeChapter) {
        activeChapter = current;
        chapterButtonRefs.current.forEach((button, i) => {
          if (!button) return;
          if (i === current) button.setAttribute("aria-current", "true");
          else button.removeAttribute("aria-current");
        });
      }

      if (!scene) return;
      scene.render(p, time / 1000, !motion.matches);

      // 3D 위의 이름표
      const a = scene.anchors;
      const finale = smooth(T.finale[0] - 0.02, T.finale[0] + 0.02, p);
      const shown = {
        client: smooth(0.1, 0.15, p) * (1 - finale),
        provider: smooth(0.1, 0.15, p) * (1 - finale),
        manager: smooth(T.scan[0] - 0.02, T.scan[0] + 0.01, p) * (1 - smooth(T.scan[1], T.scan[1] + 0.03, p)),
        pay: smooth(T.pay[0] + 0.005, T.pay[0] + 0.025, p) * (1 - finale),
      };
      WHO.forEach((who, i) => place(whoRefs.current[i], a[who.key], shown[who.key], who.alignRight));

      const tagsShown = scene.wide
        ? smooth(T.tagsIn[0], T.tagsIn[1], p) * (1 - smooth(T.tagsOut[0], T.tagsOut[1], p))
        : 0;
      const rechecked = p > (T.recheck[0] + T.recheck[1]) / 2 + 0.01;
      a.plates.forEach((anchor, i) => {
        const tag = tagRefs.current[i];
        place(tag, anchor, tagsShown, false, -10);
        const needsCheck = i + 1 === CHECK_ITEM;
        const mode: TagMode = anchor.judged < 0.5 ? "" : needsCheck ? (rechecked ? "again" : "warn") : "ok";
        if (mode !== tagModes[i] && tag) {
          tagModes[i] = mode;
          tag.dataset.mode = mode;
          const state = tagStateRefs.current[i];
          if (state) state.textContent = TAG_TEXT[mode];
        }
      });
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibility.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      scene?.dispose();
      scene = null;
    };
  }, []);

  const goToChapter = (index: number) => {
    const sequence = sequenceRef.current;
    if (!sequence) return;
    const top = sequence.offsetTop + (sequence.offsetHeight - window.innerHeight) * CHAPTERS[index].at;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <section className="hero-sequence" ref={sequenceRef}>
      <div className="hero-stage">
        <canvas className="hero-canvas" ref={canvasRef} aria-hidden="true" />
        <div className="hero-shade" aria-hidden="true" />

        <div className="hero-labels" aria-hidden="true">
          {WHO.map((who, i) => (
            <div
              key={who.key}
              className="hero-who"
              style={{ "--dot": who.dot } as React.CSSProperties}
              ref={(element) => {
                whoRefs.current[i] = element;
              }}
            >
              {who.label}
            </div>
          ))}
          {taskItems.map((item, i) => (
            <div
              key={item.no}
              className="hero-tag"
              ref={(element) => {
                tagRefs.current[i] = element;
              }}
            >
              {item.no}. {item.name}
              <i
                ref={(element) => {
                  tagStateRefs.current[i] = element;
                }}
              />
            </div>
          ))}
        </div>

        <div className="hero-panels">
          <div
            className="hero-panel"
            ref={(element) => {
              panelRefs.current[0] = element;
            }}
          >
            <span className="hero-chip">개발을 몰라도 되는 IT 외주</span>
            <h1 className="hero-word">
              <span>확인하고</span> <span>지급</span>
            </h1>
            <div className="hero-actions">
              <Link className="hero-btn hero-btn--primary" href="/consult">
                상담 신청하기
              </Link>
              <Link className="hero-btn hero-btn--ghost" href="/how-it-works">
                이용방법 보기
              </Link>
            </div>
          </div>

          {SCENES.map((scene, i) => (
            <div
              className="hero-panel"
              key={scene.word}
              ref={(element) => {
                panelRefs.current[i + 1] = element;
              }}
            >
              <p className="hero-step">{scene.step}</p>
              <h2 className="hero-word">{scene.word}</h2>
              {scene.line && <p className="hero-line">{scene.line}</p>}
            </div>
          ))}

          <div
            className="hero-panel"
            ref={(element) => {
              panelRefs.current[SCENES.length + 1] = element;
            }}
          >
            <h2 className="hero-word">상담부터</h2>
            <div className="hero-actions">
              <Link className="hero-btn hero-btn--primary" href="/consult">
                상담 신청하기
              </Link>
            </div>
          </div>
        </div>

        <p className="hero-hint" ref={hintRef} aria-hidden="true">
          아래로 스크롤
        </p>

        <nav className="hero-chapters" ref={chapterRef} aria-label="장면 이동">
          {CHAPTERS.map((chapter, i) => (
            <button
              type="button"
              key={chapter.label}
              ref={(element) => {
                chapterButtonRefs.current[i] = element;
              }}
              onClick={() => goToChapter(i)}
            >
              {chapter.label}
            </button>
          ))}
        </nav>

        <p className="hero-note" aria-hidden="true">
          화면의 항목은 예시입니다
        </p>

        <div className="hero-progress" aria-hidden="true">
          <div ref={progressRef} />
        </div>
      </div>
    </section>
  );
}
