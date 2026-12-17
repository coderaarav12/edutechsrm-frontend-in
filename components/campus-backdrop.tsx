export function CampusBackdrop() {
  return <svg className="campus-skyline" viewBox="0 0 1600 410" fill="none" stroke="currentColor" aria-hidden="true">
    <defs>
      <pattern id="campus-windows" width="26" height="26" patternUnits="userSpaceOnUse">
        <path d="M4 20V6h14v14ZM11 6v14" />
      </pattern>
      <g id="campus-tower">
        <path d="M0 410V83l165-38 85 55v310M165 45v365M10 80V63L165 28l72 46v18M165 28v17M97 42V16l33-6 18 10v13" />
        <path d="M12 101l140-33v342H12Z" fill="url(#campus-windows)" />
        {Array.from({length: 11}, (_, i) => <path key={i} d={`M165 ${68+i*29}l85 ${52-i*4}`} />)}
      </g>
      <g id="campus-wing">
        <path d="M0 410V260h80v-28h162v48h49v130M0 273h80v-28h162v48h49M80 260v150M242 280v130" />
        <path d="M13 288h53v110H13ZM98 262h126v132H98ZM254 310h25v85h-25Z" fill="url(#campus-windows)" />
      </g>
    </defs>
    <circle cx="210" cy="176" r="128" strokeDasharray="3 7" />
    <use href="#campus-tower" x="-56" />
    <use href="#campus-wing" x="194" />
    <use href="#campus-tower" transform="translate(1650 84) scale(-1 .8)" />
    <use href="#campus-wing" transform="translate(1400 0) scale(-1 1)" />
    <path d="M485 410v-75h145v-20h340v20h139v75M630 315v95M970 315v95" />
  </svg>
}
