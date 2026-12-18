/** Soft paper hills that sit at the bottom of the page behind the content. */
export function Hills() {
  return (
    <div aria-hidden="true" className="hills">
      <svg className="hill hill-back" viewBox="0 0 1440 160" preserveAspectRatio="none">
        <path
          d="M0 96 C 180 40 320 40 520 84 C 720 128 860 20 1080 44 C 1240 62 1340 110 1440 86 L1440 160 L0 160 Z"
          fill="var(--c-hill-1)"
        />
      </svg>
      <svg className="hill hill-front" viewBox="0 0 1440 160" preserveAspectRatio="none">
        <path
          d="M0 118 C 200 84 360 108 560 122 C 780 138 940 62 1140 78 C 1300 90 1380 122 1440 112 L1440 160 L0 160 Z"
          fill="var(--c-hill-2)"
        />
      </svg>
    </div>
  );
}
