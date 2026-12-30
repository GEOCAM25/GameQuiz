// All artwork is original vector geometry. No external fonts or emoji in
// modern puzzles; each illustration has a descriptive accessible name.
import {ODD_THEMES} from './odd-puzzles.mjs'
const ink='#16223e',line='#425479',white='#fff9e7';
const palettes={
 orbit:['#9ca9ff','#6576d7','#fbd675'],garden:['#a1e6b0','#328b66','#ffd36d'],machines:['#a9d8f2','#5484be','#f0b85e'],shapes:['#e6b7fb','#ac67d4','#a3e9d9'],
 island:['#93def4','#288da9','#ffd47a'],treasure:['#ffd77f','#c18532','#f0a6b0'],letters:['#c9cbff','#646bbf','#fff4a4'],numbers:['#9bdedc','#3d9c9d','#ffe48a']
};
const cache=new Map();
const data=new Map(ODD_THEMES.flatMap(t=>t.pairs.flatMap(pair=>pair.map(id=>[id,t.id]))));
const circle=(cx,cy,r,fill,extra='')=>'<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+fill+'" '+extra+'/>';
const rect=(x,y,w,h,r,fill,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" '+extra+'/>';
const path=(d,fill='none',stroke=ink,extra='')=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" '+extra.replace(/stroke="[^"]*"/g,'')+'/>';
const poly=(pts,fill,extra='')=>'<polygon points="'+pts+'" fill="'+fill+'" '+extra+'/>';
const group=(content,transform)=>'<g transform="'+transform+'">'+content+'</g>';
function radial(cx,cy,r,count,inner,offset=-Math.PI/2){return Array.from({length:inner?count*2:count},(_,i)=>{const angle=offset+Math.PI*2*i/(inner?count*2:count),radius=inner&&i%2?inner:r;return (cx+Math.cos(angle)*radius).toFixed(2)+','+(cy+Math.sin(angle)*radius).toFixed(2)}).join(' ')}
const ellipse=(cx,cy,rx,ry,fill,extra='')=>'<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" '+extra+'/>';
const labels={
 'planet-ring':'Planeta con anillo','planet-moon':'Planeta con luna','rocket-fin':'Cohete con dos aletas','rocket-window':'Cohete con dos ventanas','star-five':'Estrella de cinco puntas','star-four':'Estrella de cuatro puntas','comet-tail':'Cometa con una cola','comet-double':'Cometa con dos colas','satellite-left':'Satélite horizontal','satellite-up':'Satélite vertical','moon-crescent':'Luna creciente','moon-half':'Media luna','ufo-dome':'Platillo con cúpula','ufo-flat':'Platillo plano','orbit-dot':'Órbita con un punto','orbit-two':'Órbita con dos puntos',
 'leaf-tip':'Hoja entera','leaf-split':'Hoja partida','flower-four':'Flor con cuatro pétalos','flower-five':'Flor con cinco pétalos','cactus-one':'Cactus con un brazo','cactus-two':'Cactus con dos brazos','mushroom-dot':'Hongo con un punto','mushroom-two':'Hongo con dos puntos','tulip-open':'Tulipán abierto','tulip-closed':'Tulipán cerrado','sprout-left':'Brote hacia izquierda','sprout-right':'Brote hacia derecha','tree-round':'Árbol redondo','tree-triangle':'Árbol triangular','berry-one':'Una baya','berry-two':'Dos bayas',
 'bot-round':'Robot redondo','bot-square':'Robot cuadrado','bot-one':'Robot con un ojo','bot-two':'Robot con dos ojos','bot-aerial':'Robot con antena','bot-ears':'Robot con orejas','gear-six':'Engranaje de seis dientes','gear-eight':'Engranaje de ocho dientes','battery-full':'Batería llena','battery-half':'Batería a la mitad','chip-dot':'Chip con punto','chip-cross':'Chip con cruz','bolt-one':'Un rayo','bolt-two':'Dos rayos','switch-left':'Interruptor a la izquierda','switch-right':'Interruptor a la derecha',
 'gem-triangle':'Triángulo','gem-square':'Cuadrado','gem-pentagon':'Pentágono','gem-hexagon':'Hexágono','ring-one':'Un anillo','ring-double':'Dos anillos','arrow-up':'Flecha arriba','arrow-right':'Flecha derecha','cross-plus':'Cruz vertical','cross-x':'Cruz diagonal','tiles-three':'Tres cuadros','tiles-four':'Cuatro cuadros','bars-up':'Barras ascendentes','bars-down':'Barras descendentes','eye-horizontal':'Ojo horizontal','eye-vertical':'Ojo vertical',
 'shell-left':'Caracol con espiral izquierda','shell-right':'Caracol con espiral derecha','boat-one':'Barco con una vela','boat-two':'Barco con dos velas','fish-left':'Pez a la izquierda','fish-right':'Pez a la derecha','wave-one':'Una ola','wave-two':'Dos olas','anchor-round':'Ancla de aro redondo','anchor-square':'Ancla de aro cuadrado','flag-left':'Bandera izquierda','flag-right':'Bandera derecha','sun-six':'Sol de seis rayos','sun-eight':'Sol de ocho rayos','mountain-one':'Una montaña','mountain-two':'Dos montañas',
 'key-one':'Llave con un diente','key-two':'Llave con dos dientes','chest-round':'Cofre curvo','chest-square':'Cofre cuadrado','coin-star':'Moneda con estrella','coin-cross':'Moneda con cruz','crown-three':'Corona de tres puntas','crown-four':'Corona de cuatro puntas','lock-closed':'Candado cerrado','lock-open':'Candado abierto','shield-up':'Escudo con flecha arriba','shield-down':'Escudo con flecha abajo','diamond-one':'Diamante con una cara','diamond-two':'Diamante con dos caras','hourglass-top':'Reloj de arena lleno arriba','hourglass-bottom':'Reloj de arena lleno abajo'
};
export const oddArtIds=Object.freeze([...data.keys()]);
export const oddArtLabel=id=>labels[id]||(data.has(id)?id.split('-')[1]:String(id));
export function oddArt(id){
 if(!data.has(id))return '';
 if(cache.has(id))return cache.get(id);
 const theme=data.get(id),[light,mid,accent]=palettes[theme],k=id.split('-')[0],v=id.split('-')[1];
 const outline='stroke="'+ink+'" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
 let a='';
 if(theme==='letters'||theme==='numbers'){
  // Explicit fixed vector strokes, not device glyphs.
  const strokes={M:'M0 22V0L11 13 22 0V22',N:'M0 22V0L22 22V0',E:'M22 0H0V22H22M0 11H17',F:'M22 0H0V22M0 11H17',P:'M0 22V0H15Q23 0 23 6T15 12H0',R:'M0 22V0H15Q23 0 23 6T15 12H0M10 12L23 22',C:'M22 3Q0 -7 0 11T22 19',G:'M22 3Q0 -7 0 11T22 19V12H14',L:'M0 0V22H22',I:'M0 0H22M11 0V22M0 22H22',S:'M22 2Q0 -5 0 6Q0 11 11 11T22 17Q22 27 0 20',Z:'M0 0H22L0 22H22',V:'M0 0L11 22 22 0',Y:'M0 0L11 11 22 0M11 11V22',Q:'M11 0Q0 0 0 11T11 22 22 11 11 0M14 15L24 24',O:'M11 0Q0 0 0 11T11 22 22 11 11 0','1':'M4 5L14 0V22M5 22H22','2':'M0 5Q3 0 11 0T22 6Q22 10 11 15L0 22H22','3':'M0 2Q22 -5 22 6Q22 11 12 11Q22 11 22 17Q22 25 0 20','4':'M17 0L0 15H22M17 0V22','5':'M22 0H0V11Q22 5 22 17Q22 25 0 20','6':'M20 1Q0 -2 0 13Q0 23 11 22T22 15Q22 6 0 12','7':'M0 0H22L8 22','8':'M11 0Q0 0 0 6T11 11 22 6 11 0M11 11Q0 11 0 17T11 22 22 17 11 11','9':'M2 21Q22 24 22 9Q22 -1 11 0T0 7Q0 16 22 10'};
  const chars=v.split(''),scale=chars.length===1?1.9:1.12,total=chars.length*26*scale-4*scale;
  a=rect(9,10,54,52,11,light,outline)+rect(12,13,48,46,8,'#fffdf6')+group(chars.map((c,i)=>path(strokes[c],'none',ink,'stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" transform="translate('+(i*26)+' 0)"')).join(''),'translate('+((72-total)/2)+' '+((72-22*scale)/2)+') scale('+scale+')');
 }else if(k==='planet')a=circle(35,36,20,light,outline)+path('M17 42Q35 24 53 40','none',mid,'stroke-width="6"')+(v==='ring'?ellipse(35,36,30,9,'none','stroke="'+accent+'" stroke-width="5" transform="rotate(-28 35 36)"'):circle(58,17,7,accent,outline));
 else if(k==='rocket')a=path('M36 7Q50 18 50 43L44 54H28L22 43Q22 18 36 7Z',light,ink,outline)+path('M31 54L36 65 41 54',accent,ink,outline)+circle(36,28,6,mid,outline)+(v==='fin'?path('M22 37L12 54H25M50 37L60 54H47',mid,ink,outline):circle(36,43,4,mid,outline));
 else if(k==='star')a=poly(radial(36,36,28,v==='five'?5:4,13),accent,outline)+circle(36,35,4,white);
 else if(k==='comet')a=path('M48 19Q24 4 8 12L31 33',mid,ink,outline)+(v==='double'?path('M36 32Q12 24 8 42L34 42',light,ink,outline):'')+circle(46,40,19,accent,outline)+circle(42,34,5,white);
 else if(k==='satellite'){a=rect(24,23,24,26,5,accent,outline)+rect(5,28,17,16,2,light,outline)+rect(50,28,17,16,2,light,outline)+path('M13 28V44M57 28V44M22 36H24M48 36H50', 'none',ink,outline)+circle(36,36,5,mid);if(v==='up')a=group(a,'rotate(90 36 36)')}
 else if(k==='moon')a=path(v==='crescent'?'M49 9A28 28 0 1 0 62 53A24 24 0 0 1 49 9Z':'M36 8A28 28 0 1 0 36 64Z',accent,ink,outline);
 else if(k==='ufo')a=(v==='dome'?path('M20 36Q21 10 36 10T52 36',light,ink,outline):rect(25,25,22,12,4,light,outline))+ellipse(36,40,30,12,mid,outline)+circle(23,40,4,accent)+circle(36,40,4,accent)+circle(49,40,4,accent);
 else if(k==='orbit')a=circle(36,36,11,accent,outline)+ellipse(36,36,29,21,'none',outline)+circle(7,36,6,light,outline)+(v==='two'?circle(65,36,6,light,outline):'');
 else if(k==='leaf')a=path(v==='tip'?'M12 56Q6 16 60 10Q62 57 12 56Z':'M12 56Q4 16 31 17L39 28 46 12 60 10Q65 58 12 56Z',light,ink,outline)+path('M10 61L52 19M27 43L22 29M38 34L52 38','none',mid,outline);
 else if(k==='flower'){a=path('M36 38V65M36 56Q23 44 15 55Q25 64 36 56','none',mid,outline);const n=v==='four'?4:5;for(let i=0;i<n;i++){const angle=i*2*Math.PI/n;a+=circle(36+Math.sin(angle)*16,28-Math.cos(angle)*16,10,light,outline)}a+=circle(36,28,9,accent,outline)}
 else if(k==='cactus')a=rect(26,8,20,49,10,light,outline)+path('M28 40H14Q9 40 9 32V23Q9 16 15 16T21 23V29H28',mid,ink,outline)+(v==='two'?path('M45 34H58Q63 34 63 26V19Q63 12 57 12T51 19V24H45',mid,ink,outline):'')+path('M21 52H51L47 66H25Z',accent,ink,outline);
 else if(k==='mushroom')a=rect(29,32,14,28,6,white,outline)+path('M8 36Q9 8 36 8T64 36Q36 43 8 36Z',mid,ink,outline)+circle(v==='dot'?36:24,23,6,white)+(v==='two'?circle(48,23,6,white):'');
 else if(k==='tulip')a=path('M36 34V65M36 54L20 45M36 58L51 47','none',mid,outline)+path(v==='open'?'M12 11L27 22 36 9 45 22 60 11Q60 41 36 42T12 11Z':'M20 12Q36 25 52 12Q56 43 36 44T20 12Z',accent,ink,outline);
 else if(k==='sprout'){a=path('M36 62V33','none',mid,'stroke-width="5" stroke-linecap="round"')+path('M36 37Q6 37 9 12Q36 10 36 37Z',light,ink,outline)+path('M36 51Q53 29 64 40Q60 54 36 51Z',mid,ink,outline);if(v==='right')a=group(a,'translate(72 0) scale(-1 1)')}
 else if(k==='tree')a=rect(30,39,12,26,3,accent,outline)+(v==='round'?circle(36,27,23,light,outline):poly('36,6 66,49 6,49',mid,outline));
 else if(k==='berry')a=path('M36 31Q35 16 48 10Q43 24 36 31','none',mid,outline)+(v==='one'?circle(36,43,20,accent,outline):circle(25,43,15,accent,outline)+circle(47,43,15,light,outline));
 else if(k==='bot'){const round=v==='round';a=rect(11,19,50,43,round?21:9,light,outline)+rect(20,28,32,18,8,ink)+(v==='one'?circle(36,37,6,accent):circle(29,37,4,accent)+circle(43,37,4,accent))+path('M28 53H44','none',mid,'stroke-width="4" stroke-linecap="round"')+(v==='aerial'?path('M36 19V7','none',ink,outline)+circle(36,7,4,accent,outline):v==='ears'?rect(4,29,7,15,3,accent,outline)+rect(61,29,7,15,3,accent,outline):v==='square'?rect(28,14,16,5,1,mid,outline):'')}
 else if(k==='gear'){const n=v==='six'?6:8;a=poly(radial(36,36,30,n,24),mid,outline)+circle(36,36,12,accent,outline)+circle(36,36,5,ink)}
 else if(k==='battery')a=rect(7,20,53,32,5,light,outline)+rect(60,29,6,14,2,mid,outline)+rect(12,25,v==='full'?43:21,22,2,accent)+path('M36 26V46','none',ink,'stroke-width="2"');
 else if(k==='chip'){a=rect(14,14,44,44,6,mid,outline)+rect(23,23,26,26,3,light,outline);for(let i=25;i<=47;i+=11)a+=path('M'+i+' 7V14M'+i+' 58V65M7 '+i+'H14M58 '+i+'H65','none',ink,'stroke-width="3"');a+=v==='dot'?circle(36,36,6,accent,outline):path('M29 29L43 43M43 29L29 43','none',ink,'stroke-width="4"')}
 else if(k==='bolt'){const b=path('M35 7L15 39H31L25 65 53 31H37L43 7Z',accent,ink,outline);a=v==='one'?b:group(b,'translate(0 10) scale(.7)')+group(b,'translate(27 5) scale(.7)')}
 else if(k==='switch')a=rect(6,20,60,32,16,mid,outline)+circle(v==='left'?22:50,36,12,accent,outline);
 else if(k==='gem'){const n={triangle:3,square:4,pentagon:5,hexagon:6}[v];a=poly(radial(36,36,28,n,null,n===4?Math.PI/4:-Math.PI/2),light,outline)+circle(36,36,5,mid)}
 else if(k==='ring')a=circle(36,36,26,mid,outline)+circle(36,36,19,white,outline)+(v==='double'?circle(36,36,11,accent,outline)+circle(36,36,6,white,outline):'');
 else if(k==='arrow'){a=path('M36 6L61 34H45V65H27V34H11Z',accent,ink,outline);if(v==='right')a=group(a,'rotate(90 36 36)')}
 else if(k==='cross'){a=path('M27 8H45V27H64V45H45V64H27V45H8V27H27Z',light,ink,outline);if(v==='x')a=group(a,'rotate(45 36 36) scale(.82) translate(8 8)')}
 else if(k==='tiles'){a=rect(11,11,22,22,4,light,outline)+rect(39,11,22,22,4,mid,outline)+rect(11,39,22,22,4,accent,outline)+(v==='four'?rect(39,39,22,22,4,light,outline):'')}
 else if(k==='bars'){a=[16,29,43].map((h,i)=>rect(9+i*19,58-h,14,h,3,[light,mid,accent][i],outline)).join('');if(v==='down')a=group(a,'translate(72 0) scale(-1 1)')}
 else if(k==='eye'){a=path('M6 36Q36 5 66 36Q36 67 6 36Z',light,ink,outline)+circle(36,36,12,mid,outline)+circle(36,36,5,ink);if(v==='vertical')a=group(a,'rotate(90 36 36)')}
 else if(k==='shell'){a=circle(36,33,25,accent,outline)+path('M36 34Q51 37 48 23Q40 12 25 22Q10 41 31 52Q55 61 61 38','none',mid,'stroke-width="5" stroke-linecap="round"');if(v==='right')a=group(a,'translate(72 0) scale(-1 1)')}
 else if(k==='boat')a=path('M9 48H64L52 63H21Z',mid,ink,outline)+path('M35 9V48','none',ink,'stroke-width="3"')+poly('33,10 33,43 10,43',accent,outline)+(v==='two'?poly('38,16 60,43 38,43',light,outline):'');
 else if(k==='fish'){a=ellipse(29,36,22,15,light,outline)+poly('48,36 65,19 65,53',accent,outline)+circle(18,33,4,ink)+path('M34 22L41 12 45 27','none',mid,outline);if(v==='right')a=group(a,'translate(72 0) scale(-1 1)')}
 else if(k==='wave')a=path(v==='one'?'M7 54V45Q19 12 35 25Q52 36 33 42Q51 54 65 44V54Z':'M7 54V45Q16 18 28 31Q37 42 27 45Q39 37 48 31Q65 28 65 54Z',light,ink,outline)+path('M10 59H62','none',mid,'stroke-width="4" stroke-linecap="round"');
 else if(k==='anchor')a=(v==='round'?circle(36,14,8,light,outline):rect(28,6,16,16,2,light,outline))+path('M36 22V60M22 29H50M11 43Q17 60 36 60T61 43M11 43L5 51M61 43L67 51','none',ink,'stroke-width="5" stroke-linecap="round"');
 else if(k==='flag'){a=path('M22 8V64','none',ink,'stroke-width="4"')+path('M23 11H61L48 25 61 39H23Z',accent,ink,outline);if(v==='left')a=group(a,'translate(72 0) scale(-1 1)')}
 else if(k==='sun'){a=poly(radial(36,36,30,v==='six'?6:8,20),accent,outline)+circle(36,36,15,'#ffae5c',outline)}
 else if(k==='mountain')a=poly('4,61 36,10 68,61',mid,outline)+poly('22,32 36,10 49,32 36,26',white,outline)+(v==='two'?poly('30,61 53,27 69,61',light,outline):'');
 else if(k==='key')a=circle(21,21,15,accent,outline)+circle(21,21,6,white,outline)+path('M29 32L58 61 65 54 58 47 52 53 46 47'+(v==='two'?' 52 41 46 35':'')+' 37 26Z',mid,ink,outline);
 else if(k==='chest')a=(v==='round'?path('M9 31Q9 12 36 12T63 31Z',light,ink,outline):rect(9,13,54,22,5,light,outline))+rect(9,32,54,27,5,mid,outline)+rect(28,27,16,20,3,accent,outline)+circle(36,36,3,ink);
 else if(k==='coin')a=circle(36,36,29,accent,outline)+circle(36,36,22,light,outline)+(v==='star'?poly(radial(36,36,16,5,7),mid,outline):path('M36 23V49M23 36H49','none',ink,'stroke-width="5"'));
 else if(k==='crown')a=path(v==='three'?'M7 14L20 30 36 9 52 30 65 14 59 52H13Z':'M7 14L19 32 27 10 36 31 45 10 53 32 65 14 59 52H13Z',accent,ink,outline)+rect(13,52,46,9,3,mid,outline)+circle(36,42,5,light,outline);
 else if(k==='lock')a=path(v==='closed'?'M22 31V18Q22 7 36 7T50 18V31':'M22 31V18Q22 7 36 7T50 18','none',ink,'stroke-width="6" stroke-linecap="round"')+rect(13,29,46,34,7,accent,outline)+circle(36,44,5,mid,outline)+path('M36 48V55','none',ink,'stroke-width="3"');
 else if(k==='shield'){a=path('M36 7L62 16V33Q58 53 36 65Q14 53 10 33V16Z',light,ink,outline)+group(path('M36 20L51 36H42V51H30V36H21Z',accent,ink,outline),v==='down'?'rotate(180 36 36)':'translate(0 0)')}
 else if(k==='diamond')a=poly('13,15 59,15 67,33 36,65 5,33',light,outline)+path('M5 33H67M13 15L26 33 36 65 46 33 59 15','none',ink,outline)+(v==='two'?path('M26 33L46 33 36 65Z',mid,ink,outline):'');
 else if(k==='hourglass')a=path('M20 11H52L48 22 38 36 48 50 52 61H20L24 50 34 36 24 22Z',light,ink,outline)+poly(v==='top'?'24,16 48,16 36,32':'24,56 48,56 36,40',accent,outline)+path('M15 9H57M15 63H57','none',ink,'stroke-width="5" stroke-linecap="round"');
 const svg='<svg viewBox="0 0 72 72" focusable="false" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><ellipse cx="36" cy="66" rx="23" ry="3" fill="'+line+'" opacity=".12"/>'+a+'</svg>';
 cache.set(id,svg);return svg;
}
