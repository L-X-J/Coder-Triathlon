// One stroke weight from the title menu down to the street HUD.
const symbols={
  pin:'M12 22C10 19 4 14 4 9a8 8 0 1116 0c0 5-6 10-8 13Z M15 9a3 3 0 11-6 0 3 3 0 016 0Z',
  play:'M6 4.5Q6 2 8.2 3.4l12 7.3q2 1.3 0 2.6l-12 7.3Q6 22 6 19.5Z',
  book:'M2 4Q7 2 12 5q5-3 10-1v15q-5-2-10 1-5-3-10-1ZM12 5v15',
  disk:'M4 3h13l4 4v14H3V3ZM7 3v6h9V3M7 21v-7h10v7',
  sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
  mute:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6',
  expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  shrink:'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6',
  back:'M20 12H4m7-7-7 7 7 7',
  arrow:'M4 12h16m-7-7 7 7-7 7',
  close:'M5 5l14 14M5 19 19 5',
  plus:'M4 12h16M12 4v16',
  pause:'M5 4h4v16H5ZM15 4h4v16h-4Z',
  map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17m6-14v17',
  home:'M2 11 12 2l10 9m-18-1v11h6v-7h4v7h6V10',
  bolt:'M13 2 4 14h7l-1 8 10-13h-8Z',
  phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM11 18h2',
  star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  clock:'M22 12a10 10 0 11-20 0 10 10 0 0120 0ZM12 6v6l4 2',
  wallet:'M20 11V7H5a2 2 0 010-4h12v4M3 5v14q0 2 2 2h15v-5m1-5h-5a2.5 2.5 0 000 5h5Z',
  flag:'M4 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0',
  heart:'M12 21C9 18 2 14 2 8a5.5 5.5 0 0110-3 5.5 5.5 0 0110 3c0 6-7 10-10 13Z',
  route:'M12 2 3 21l9-5 9 5Z',
  meal:'M2 19h20M4 15a8 8 0 0116 0ZM12 7V4m-2 0h4M8 12l1-1',
  box:'M2.8 7 12 2l9.2 5v10L12 22l-9.2-5ZM3 7l9 5 9-5m-9 5v10M7 4.5l10 5v4',
  car:'M3 17V12l2-2 2-6h10l2 6 2 2v5H3ZM5 17v3h2v-3m10 0v3h2v-3M5 10h14M6 13.5h2m8 0h2',
  id:'M10 5H4q-2 0-2 2v12q0 2 2 2h16q2 0 2-2V7q0-2-2-2h-6M10 2h4v5h-4ZM10 12a2 2 0 11-4 0 2 2 0 014 0ZM5 18q3-5 6 0m3-6h5m-5 4h3'
}
const solid=new Set(['play','pause','heart','bolt','star'])
export function icon(name){
  return `<svg class="ico ico-${name}" aria-hidden="true" viewBox="0 0 24 24" fill="${solid.has(name)?'currentColor':'none'}" stroke="currentColor" stroke-width="${solid.has(name)?1.35:1.95}" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[name]}"/></svg>`
}
