// Hand-drawn symbols are reused in the order, the trays and the actual pizza.
const recipes=[
 `<circle r="21" fill="#bc3825" stroke="#9f2717" stroke-width="2"/><circle cy="-1" r="19.4" fill="#ed5935"/>
  <path fill="#ff8761" d="M-15-3Q-8-20 9-15Q-12-14-15-3"/>
  <g fill="#ffce94"><circle cx="-9" cy="-8" r="3"/><circle cx="9" cy="5" r="4"/><circle cx="6" cy="-10" r="2"/><circle cx="-6" cy="8" r="2.5"/><circle cx="-1" cy="-1" r="3"/></g>`,
 `<path fill="#fce2b2" stroke="#8e4930" stroke-width="2.2" d="M-6-3L-10 16Q0 22 10 16L6-3Z"/>
  <path fill="#a86545" stroke="#843c2a" stroke-width="2.5" d="M-20 6C-27-25 26-30 21 6Q13 10 7 4Q0-1-7 4Q-13 10-20 6Z"/>
  <path fill="#fff0c6" d="M-19 3C-17-21 20-24 20 3C11-4-10-5-19 3"/><path stroke="#ffc777" stroke-width="3" d="M5 5L7 15"/>`,
 `<circle r="14" stroke="#291f31" stroke-width="13" fill="none"/><circle cy="-2" r="14" stroke="#433547" stroke-width="10" fill="none"/>
  <path d="M-14-6Q-9-18 4-16" stroke="#998698" fill="none" stroke-width="3" stroke-linecap="round"/>`,
 `<path d="M-17 17Q-28-17 20-21Q21 22-17 17" stroke="#126a38" stroke-width="2.5" fill="#2da350"/>
  <path d="M-17 16Q-20-11 18-20Z" fill="#84d855"/><path d="M-19 20L12-13M-6 7L-6-6M2-2H11" stroke="#146b35" stroke-width="2" fill="none"/>`,
 `<path d="M11-16C31-1 1 27-23 16C-1 13-5-11 11-16" stroke="#b12122" stroke-width="2" fill="#fa392a"/>
  <path d="M1-10Q4-18 12-14L18-21L20-17L14-11L17-3L10-7Z" fill="#25943b"/><path d="M4-4Q2 8-13 14" stroke="#ffab68" stroke-width="3" fill="none"/>`
]
export function ingredients(){
 return `<svg width="0" height="0" class="pz-defs" aria-hidden="true"><defs>${recipes.map((s,i)=>`<g id="gq-topping-${i}">${s}</g>`).join('')}</defs></svg>`
}
export const ingredient=i=>`<svg viewBox="-25 -25 50 50" aria-hidden="true"><use href="#gq-topping-${i}"/></svg>`
export function customer(n){
 const coat=['#ffb34f','#f4ebe3','#b0bcdb','#e8a574','#f5c0c4','#ffe8bc'][n]
 const ink='#502e32'
 return `<svg viewBox="0 0 110 106" class="pz-cat" aria-hidden="true">
  <path d="M21 101Q25 65 55 62Q93 62 90 101" fill="#248c77" stroke="${ink}" stroke-width="3"/>
  <path d="M16 34L14 8Q15 1 36 18Q55 12 73 18Q98-2 96 12L94 35C117 75 82 88 55 87C18 88-6 66 16 34Z" fill="${coat}" stroke="${ink}" stroke-width="3.5"/>
  <path d="M22 28L21 15L31 23M88 28L90 15L79 23" fill="#f68a85"/>
  <path d="M42 17L48 28L52 16M57 16L62 27L68 17" fill="#94543555"/>
  <ellipse cx="55" cy="63" rx="27" ry="17" fill="#fff2cd"/>
  <g fill="${ink}"><ellipse cx="34" cy="48" rx="5" ry="7"/><ellipse cx="76" cy="48" rx="5" ry="7"/>
  <path d="M49 56Q55 52 61 56L55 62Z"/></g>
  <g stroke="${ink}" stroke-linecap="round" fill="none" stroke-width="3">
  <path d="M55 61Q49 70 44 63M55 61Q61 70 66 63M17 53L4 49M17 60L4 63M93 53L106 49M93 60L106 63"/>
  </g><g fill="#ec7668"><ellipse cx="25" cy="58" rx="7" ry="4"/><ellipse cx="85" cy="58" rx="7" ry="4"/></g>
  <path d="M33 81L54 89L77 81V100L54 94L33 100Z" stroke="${ink}" stroke-width="2.5" fill="#e94834"/>
  <circle cx="55" cy="91" r="6" fill="#ffcc3e" stroke="${ink}" stroke-width="2"/>
 </svg>`
}
const spots=(n,r,offset)=>Array.from({length:n},(_,i)=>{
 const a=(i+offset)*Math.PI*2/n
 return [Math.round(150+r*Math.cos(a)),Math.round(150+r*Math.sin(a))]
})
const positions=[...spots(15,95,.3),...spots(10,57,.1),...spots(5,23,.5)]
export function pizzaBase(){
 return `<svg viewBox="0 0 300 300" class="pz-pie" aria-hidden="true">
  <defs>
   <radialGradient id="pz-dough"><stop offset=".75" stop-color="#c56921"/><stop offset=".88" stop-color="#fbc553"/><stop offset=".95" stop-color="#faae39"/><stop offset="1" stop-color="#cb5b1e"/></radialGradient>
   <radialGradient id="pz-cheese"><stop stop-color="#fff3a2"/><stop offset=".83" stop-color="#ffda65"/><stop offset="1" stop-color="#f3a62f"/></radialGradient>
  </defs>
  <circle cx="150" cy="156" r="142" fill="#a8481d"/>
  <circle cx="150" cy="150" r="141" fill="url(#pz-dough)" stroke="#b54b1c" stroke-width="3"/>
  ${spots(48,130,0).map(([x,y],i)=>`<ellipse cx="${x}" cy="${y}" rx="${i%5+2}" ry="${i%3+1.5}" fill="${i%3?'#b956237d':'#fff096'}" transform="rotate(${i*7.5+90} ${x} ${y})"/>`).join('')}
  <circle cx="150" cy="150" r="120" fill="#df4b1c"/>
  <circle cx="150" cy="150" r="112" fill="url(#pz-cheese)"/>
  ${spots(25,99,0).map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${14+(i%6)}" fill="${i%2?'#ffc34c':'#ffda63'}"/>`).join('')}
  ${positions.map(([x,y],i)=>`<circle cx="${x+7}" cy="${y-5}" r="${(i*7)%9+3}" fill="${i%2?'#fc9f2c9e':'#fff9b9'}"/>`).join('')}
  <g class="pz-on-top"></g>
 </svg>`
}
export function toppingLayer(id){
 return `<g data-layer="${id}">${positions.filter((_,i)=>i%5===id).map(([x,y],i)=>`<g transform="translate(${x} ${y}) rotate(${i*59+id*26}) scale(${id===0?1.02:id===2?.72:.9})"><use href="#gq-topping-${id}"/></g>`).join('')}</g>`
}
