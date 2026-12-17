/** Shared skyline keeps the two phases of app entry visually continuous. */
export function CampusSketch() {
  return <svg viewBox="0 0 360 152" aria-hidden="true" className="campus-sketch" fill="none"
    stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="209" cy="79" r="57" fill="var(--echo)" stroke="none" className="sketch-sun"/>
    <g stroke="var(--signal)">
      <path d="M57 53q6-2 10 4 1-7 10-8m13-18q6 0 8 5 2-6 9-7m174 34q5-1 8 4 3-5 8-5"/>
    </g>
    <g fill="var(--canvas)">
      <path d="M43 139V98h91v41m51 0V90h110v49"/>
      <path d="M103 139V61l73-19 38 17v80M176 42v97M128 53V37l25-7 12 5v9"/>
      <path d="M116 139V70l47-11v80M228 139v-32h82v32M31 139v-23h58v23"/>
    </g>
    <g strokeWidth="1.3">
      {Array.from({length:7},(_,i)=><path key={i} d={`M116 ${77+9*i}l47 ${i-8}M184 ${62+10*i}l22 ${8-i}`}/>)}
      {Array.from({length:6},(_,i)=><path key={i} d={`M${236+i*13} 114v17M${39+i*8} 122v10`}/>)}
      <path d="M49 105h46M225 98h63M133 36v-9m6 7V20"/>
    </g>
    <path d="M12 139h336" stroke="var(--signal)" className="sketch-line" pathLength="1"/>
  </svg>
}
