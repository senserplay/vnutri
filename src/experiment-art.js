// Schematic molecules and transport particles, not anatomical illustrations.
export function experimentArt(id){
 const dot=(x,y,r=7,c='#e8c68c')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
 const chain=(n,y,c='#e8c68c')=>`<path d="M${64-n*9} ${y}h${(n-1)*18}" stroke="${c}" stroke-width="3"/>`+Array.from({length:n},(_,i)=>dot(64-n*9+i*18,y,7,c)).join('');
 const down='<path d="M117 23v27m-7-8 7 8 7-8" stroke="#ff926d" stroke-width="3" fill="none"/>';
 const label=t=>`<text x="80" y="92" text-anchor="middle" fill="#b7ccc6" font-size="11" font-family="Manrope,sans-serif">${t}</text>`;
 const drawings={
 lipase:`<path d="M35 24v42m0-36h43m-43 15h51m-51 15h43" stroke="#e8c68c" stroke-width="5" stroke-linecap="round"/>${down}${label('Липаза ↓')}`,
 chylomicron:`<circle cx="72" cy="43" r="29" fill="none" stroke="#b7ccc6" stroke-width="3" stroke-dasharray="8 10"/>${dot(62,38)}${dot(80,36)}${dot(72,53)}<path d="m107 31 16 16m0-16-16 16" stroke="#ff926d" stroke-width="3"/>${label('Сборка частицы нарушена')}`,
 proteases:`${chain(5,43,'#ffad94')}${down}${label('Гидролиз белка ↓')}`,
 lactase:`<path d="M47 43h34" stroke="#e8c68c" stroke-width="3"/>${dot(47,43,13)}${dot(81,43,13,'#c1d6b2')}${down}${label('Лактаза ↓')}`,
 bile:`${dot(50,43,22)}${dot(88,31,7)}${dot(91,55,9)}<path d="M25 15q30-13 59 0M24 72q30 13 59 0" stroke="#b7ccc6" stroke-width="3" stroke-dasharray="5 8" fill="none"/>${down}${label('Желчные кислоты ↓')}`,
 oxygen:`<text x="64" y="57" text-anchor="middle" fill="#b7d9e2" font-size="38" font-family="Manrope,sans-serif">O₂</text><path d="m101 28 24 28m0-28-24 28" stroke="#ff926d" stroke-width="3"/>${label('Кислород недоступен')}`,
 amylase:`${chain(5,48)}<path d="M55 48V25h18" stroke="#e8c68c" stroke-width="3"/>${dot(55,25)}${dot(73,25)}${down}${label('α-амилаза ↓')}`
 };
 return `<svg viewBox="0 0 160 108" fill="none" aria-hidden="true">${drawings[id]||''}</svg>`;
}
