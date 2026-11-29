// YouTuber karakteri: kamerası, yüzü ve etrafını saran "bla bla" baloncukları.
// Ruh hali data-mood ile değişir: happy (iş yapınca), neutral, sad (laf birikince).

export function characterSVG(label = "Kanal sahibi karakter") {
  return `
<svg class="char" viewBox="0 0 170 112" role="img" aria-label="${label}" data-mood="neutral">
  <g class="cam">
    <path class="tripod" d="M30 66 L18 110 M30 66 L42 110 M30 66 L30 110"/>
    <rect class="cam-body" x="12" y="46" width="34" height="22" rx="6"/>
    <rect class="cam-top" x="20" y="40" width="14" height="7" rx="2"/>
    <circle class="lens" cx="46" cy="57" r="8"/>
    <circle class="lens-in" cx="46" cy="57" r="3.5"/>
    <circle class="rec" cx="17" cy="42" r="3.5"/>
  </g>
  <g class="person">
    <path class="shirt" d="M80 112 C80 86 90 78 106 78 C122 78 132 86 132 112 Z"/>
    <path class="mic" d="M98 92 L98 104"/>
    <circle class="mic-head" cx="98" cy="90" r="3.2"/>
    <path class="arm arm-down" d="M128 92 Q136 102 132 112"/>
    <path class="arm arm-up" d="M127 88 Q140 78 144 62"/>
    <circle class="hand arm-up" cx="144" cy="60" r="4"/>
    <circle class="head" cx="106" cy="56" r="21"/>
    <path class="hair" d="M85 54 C84 32 128 28 127 52 C120 42 98 40 85 54 Z"/>
    <path class="cap" d="M86 44 C92 28 124 28 128 44 C116 38 98 38 86 44 Z"/>
    <path class="cap-brim" d="M122 42 L140 46"/>
    <g class="eyes"><circle cx="98" cy="57" r="2.6"/><circle cx="114" cy="57" r="2.6"/></g>
    <g class="eyes-happy"><path d="M95 58 Q98 54 101 58"/><path d="M111 58 Q114 54 117 58"/></g>
    <path class="m m-happy" d="M97 65 Q106 75 115 65 Z"/>
    <path class="m m-neutral" d="M100 67 L112 67"/>
    <path class="m m-sad" d="M98 70 Q106 63 114 70"/>
    <path class="sweat" d="M126 50 Q129 56 126 59 Q123 56 126 50 Z"/>
  </g>
  <g class="chat">
    <g class="c c1"><rect x="56" y="4" width="34" height="16" rx="8"/><text x="73" y="15.5">bla</text></g>
    <g class="c c2"><rect x="132" y="12" width="34" height="16" rx="8"/><text x="149" y="23.5">ama</text></g>
    <g class="c c3"><rect x="58" y="28" width="30" height="14" rx="7"/><text x="73" y="38.5">yarın</text></g>
  </g>
</svg>`;
}
