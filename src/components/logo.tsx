/**
 * ITDA 로고 가로형. 로고 최종 파일(ITDA_로고_가로형.svg)의 도형을 쓴다.
 * 다만 D와 A 사이가 벌어져 보여서 A만 왼쪽으로 당겼다(2026-12-29, 오준혁 요청).
 */
export function Logo({
  inverse = false,
  height = 26,
}: {
  inverse?: boolean;
  height?: number;
}) {
  const main = inverse ? "#FFFFFF" : "#1B2A4A";
  const point = inverse ? "#4CC2BF" : "#0E7C7B";
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 394 100"
      height={height}
      width={(height * 394) / 100}
      role="img"
      aria-label="ITDA"
    >
      <rect x="7" y="33" width="60" height="60" rx="16" fill="none" stroke={main} strokeWidth="14" />
      <rect x="43" y="7" width="60" height="60" rx="16" fill="none" stroke={point} strokeWidth="14" />
      <g fill={main} transform="translate(150,12) scale(0.76)">
        <rect x="0" y="0" width="22" height="100" />
        <path d="M40,0 H118 V22 H90 V100 H68 V22 H40 Z" />
        <path
          fillRule="evenodd"
          d="M136,0 H176 A50,50 0 0 1 176,100 H136 Z M158,22 V78 H176 A28,28 0 0 0 176,22 Z"
        />
        <path
          transform="translate(222,0)"
          fillRule="evenodd"
          d="M0,100 L37,0 H59 L96,100 H72 L64.6,80 H31.4 L24,100 Z M48,35.1 L57.94,62 H38.06 Z"
        />
      </g>
    </svg>
  );
}
