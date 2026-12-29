export const COLORS=['#72dbb5','#a69afa','#ffac82','#76c7f2','#f0cf62','#f594bc','#e0e6e8','#779bdf'];
export const OUTFITS=['Sudadera','Explorador','Astronauta','Deportista','Gala','Impermeable'];
export const EMOTE_CHOICES=[['dance','🕺','Baile'],['wave','👋','Saludo'],['jump','✨','Salto'],['spin','🌀','Giro'],['cheer','🎉','Celebrar'],['heart','💗','Corazón'],['salute','🫡','Firme'],['shrug','🤷','¿Qué?'],['shuffle','🎶','Shuffle'],['moonwalk','🌙','Moonwalk'],['dab','😎','Dab'],['laugh','😂','Carcajada'],['bow','🙇','Reverencia'],['flex','💪','Músculos']];
export const EMOTES=EMOTE_CHOICES.map(x=>x[0]);
const names=['Zorro Cometa','Panda Pixel','Tigre Solar','Rana Menta','Koala Nube','León Groove','Pulpo Disco','Búho Lunar','Unicornio Nova','Robot Bit','Conejo Flash','Pingüino Polo','Tortuga Turbo','Mariposa Brisa','Delfín Neón','Dino Lima','Abeja Beat','Lobo Órbita','Gato Jazz','Oso Miel','Ajolote Coral','Capibara Mate','Quokka Chispa','Mapache Loop','Dragón Lila','Yeti Copito','Monstruo Kiwi','Fantasma Pop','Golem Cobre','Cactus Coco','Seta Momo','Alien Zeta','Nutria Río','Flamenco Rosa','Erizo Púas','Camaleón Prisma','Pudú Bosque','Huemul Sur','Cóndor Viento','Pingüino Humboldt'];
const icons=['🦊','🐼','🐯','🐸','🐨','🦁','🐙','🦉','🦄','🤖','🐰','🐧','🐢','🦋','🐬','🦖','🐝','🐺','🐱','🐻','🦎','🦫','🐹','🦝','🐲','⛄','👾','👻','🗿','🌵','🍄','👽','🦦','🦩','🦔','🦎','🦌','🦌','🦅','🐧'];
// Species palettes are deliberately distinct. The user's selected colour belongs
// to clothing/details, not to the natural markings that identify each avatar.
const species=[
 ['fox','#f48b36','#fff4d8','#4e2d45'],['panda','#f9f5e9','#252e49','#252e49'],
 ['tiger','#f9af3b','#fff2c0','#4f3848'],['frog','#78d568','#eaf5a3','#38965d'],
 ['koala','#a9bbc9','#f7efe6','#506381'],['lion','#eab861','#fff0cf','#a55834'],
 ['octopus','#dc6dba','#ffe2c4','#a34b9d'],['owl','#9c71c5','#fff2d1','#44315e'],
 ['unicorn','#f3dce3','#fff7fa','#ae82cf'],['robot','#61c7d8','#e8eced','#283653'],
 ['rabbit','#e6b9c4','#fff1e2','#b0759a'],['penguin','#384966','#fff8e7','#26364a'],
 ['turtle','#9ad174','#e6e7ad','#488e81'],['butterfly','#d88cf0','#f8d7fc','#7953b6'],
 ['dolphin','#77bddb','#e9fbf4','#527faf'],['dino','#83be61','#e7ed9c','#477a5a'],
 ['bee','#ffc957','#ffe8a5','#34364c'],['wolf','#8dabc7','#edf5f0','#4f647e'],
 ['cat','#cf9374','#ffecce','#89596b'],['bear','#bd8560','#fff1d0','#805746'],
 ['axolotl','#f299bd','#ffe1eb','#ca5d9c'],['capybara','#b38257','#e8c59b','#795850'],
 ['quokka','#ad8e70','#f9dcb6','#75605a'],['raccoon','#9ea6bc','#e8ecea','#43485c'],
 ['dragon','#9c7ccc','#f3cead','#68579a'],['yeti','#d9edf7','#a3dbea','#6791bb'],
 ['monster','#b9db65','#f0cad8','#5e9565'],['ghost','#e6e5fc','#fffdfb','#ad9fd2'],
 ['golem','#ac9382','#e3ba84','#6f6373'],['cactus','#73be77','#cbe6ad','#488b6d'],
 ['mushroom','#e88b66','#fff0b9','#ba655c'],['alien','#aebcf0','#d9f6d9','#46486f'],
 ['otter','#b28373','#f5dfc9','#805e5b'],['flamingo','#f78fae','#ffe8dc','#c7598a'],
 ['hedgehog','#c5a17d','#ffdfb1','#816477'],['chameleon','#8dcf78','#f3e59d','#3b9d82'],
 ['pudu','#b77e65','#eed8b9','#6b514d'],['huemul','#a3a098','#ecd8b7','#665d5a'],
 ['condor','#656f84','#f4f1e5','#31374c'],['humboldt','#354e69','#fff6dc','#202e45']
];
export const CHARACTERS=names.map((name,i)=>({id:'c'+i,name,emoji:icons[i],shape:i%10,variant:Math.floor(i/10),color:COLORS[i%COLORS.length],species:species[i][0],base:species[i][1],cream:species[i][2],mark:species[i][3]}));
export function sanitizeLook(value={}){value=value&&typeof value==='object'?value:{};return {character:CHARACTERS.some(c=>c.id===value.character)?value.character:'c0',color:COLORS.includes(value.color)?value.color:COLORS[0],outfit:OUTFITS.includes(value.outfit)?value.outfit:OUTFITS[0],accessory:['none','glasses','crown','headphones','bow','visor','scarf'].includes(value.accessory)?value.accessory:'none'};}
export function reserveLook(players,look){const v=sanitizeLook(look),used=new Set(players.map(p=>p.look?.character));if(used.has(v.character))v.character=CHARACTERS.find(c=>!used.has(c.id))?.id||v.character;return v;}
export const characterFor=look=>CHARACTERS.find(c=>c.id===look?.character)||CHARACTERS[0];


// An original compact SVG portrait follows the very same species palette and
// silhouette as the 3D model. No asset or network fetch is required.
export function avatarPortrait(look){
 const v=sanitizeLook(look),c=characterFor(v),{species:t,base:b,cream:a,mark:m}=c;
 const k='#283047',p=v.color;
 const ell=(x,y,rx,ry,fill,extra='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
 const path=(d,fill,extra='')=>`<path d="${d}" fill="${fill}" ${extra}/>`;
 const poly=(points,fill)=>`<polygon points="${points}" fill="${fill}"/>`;
 const rect=(x,y,w,h,r,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
 const line=(d,color,w=3)=>path(d,'none',`stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`);
 let back='',face='',details='',eyes=true,body=ell(48,88,31,26,p),head=ell(48,51,31,27,b);
 const round=(color=b)=>ell(24,32,10,11,color)+ell(72,32,10,11,color);
 const pointed=(h=17)=>poly(`21,40 17,${h} 34,33 26,43`,b)+poly(`75,40 79,${h} 62,33 70,43`,b)+poly(`23,34 21,${h+7} 31,35`,a)+poly(`73,34 75,${h+7} 65,35`,a);
 const muzzle=ell(48,64,16,9,a)+ell(48,60,4,3,m);
 const snout=ell(48,65,20,10,b)+ell(42,63,2,2,m)+ell(54,63,2,2,m);
 const wings=ell(22,58,19,25,m,'transform="rotate(26 22 58)"')+ell(74,58,19,25,m,'transform="rotate(-26 74 58)"');
 const stripe=poly('21,39 38,43 27,47',m)+poly('75,39 58,43 69,47',m)+poly('39,25 43,38 47,26',m)+poly('57,25 53,38 49,26',m);
 switch(t){
 case 'fox':back=pointed(8);face=poly('18,53 43,49 48,67 53,49 78,53 64,76 32,76',a)+muzzle;head=path('M17 36 Q48 16 79 36 L70 65 Q48 88 26 65Z',b);break;
 case 'panda':back=round(m);face=ell(32,51,13,14,m,'transform="rotate(18 32 51)"')+ell(64,51,13,14,m,'transform="rotate(-18 64 51)"')+muzzle;break;
 case 'tiger':back=round(m);face=stripe+muzzle;break;
 case 'frog':head=ell(48,55,34,21,b);back=ell(29,35,13,15,b)+ell(67,35,13,15,b);face=ell(29,35,9,10,a)+ell(67,35,9,10,a)+ell(29,36,4,6,k)+ell(67,36,4,6,k)+line('M33 62 Q48 73 63 62',m);eyes=false;break;
 case 'koala':back=ell(23,37,16,17,b)+ell(73,37,16,17,b)+ell(20,38,11,12,a)+ell(76,38,11,12,a);face=ell(48,56,8,13,m);break;
 case 'lion':back=path('M48 9 57 17 69 13 75 24 89 29 84 43 93 56 82 64 83 77 67 77 60 88 48 80 36 88 29 77 13 77 14 64 3 56 12 43 7 29 21 24 27 13 39 17Z',m);face=muzzle;break;
 case 'octopus':body=path('M15 72 Q9 90 23 91 L33 83 Q35 99 48 91 Q61 99 63 83 L73 91 Q87 90 81 72 L70 84 61 74 35 74 25 84Z',b);head=ell(48,48,34,31,b);face=ell(26,63,7,4,a)+ell(70,63,7,4,a);break;
 case 'owl':back=pointed(21);face=ell(33,49,16,18,a)+ell(63,49,16,18,a)+poly('42,59 54,59 48,68','#eea43c');break;
 case 'unicorn':back=pointed(15)+ell(48,29,17,12,m);face=ell(48,65,16,13,a)+ell(42,64,2,2,m)+ell(54,64,2,2,m);details=poly('41,30 48,4 55,30','#f2c96a')+path('M42 26 Q62 18 66 40 Q52 37 43 45Z',m);break;
 case 'robot':head=rect(17,26,62,51,12,b);back=line('M48 28 L48 13',m,5)+ell(48,10,5,5,'#f9ce62')+rect(10,40,10,25,4,a)+rect(76,40,10,25,4,a);face=rect(24,38,48,25,8,m)+rect(32,43,8,13,4,'#f3f8b0')+rect(56,43,8,13,4,'#f3f8b0');eyes=false;break;
 case 'rabbit':back=ell(33,19,10,22,b,'transform="rotate(-13 33 19)"')+ell(63,19,10,22,b,'transform="rotate(13 63 19)"')+ell(33,18,5,16,m)+ell(63,18,5,16,m);face=muzzle+rect(45,66,6,8,2,'white');break;
 case 'penguin':case 'humboldt':head=ell(48,51,29,31,b);face=ell(48,56,23,22,a)+poly('40,57 56,57 48,68','#e9ab42');if(t==='humboldt')details=path('M21 61 Q48 86 75 61 L71 72 Q48 92 25 72Z',m)+ell(27,43,5,3,'#f695a9')+ell(69,43,5,3,'#f695a9');break;
 case 'turtle':back=ell(48,75,38,29,m)+path('M48 58 62 67 62 82 48 91 34 82 34 67Z',a);head=ell(48,49,28,25,b);face=muzzle;break;
 case 'butterfly':back=ell(18,45,17,29,m,'transform="rotate(-22 18 45)"')+ell(78,45,17,29,m,'transform="rotate(22 78 45)"')+ell(17,48,9,15,a)+ell(79,48,9,15,a)+line('M40 30 Q24 6 26 18 M56 30 Q72 6 70 18',m);head=ell(48,52,22,27,b);break;
 case 'dolphin':head=path('M20 54 Q16 23 43 20 Q76 14 79 44 Q77 55 64 62 L62 75 34 75 33 62Z',b);face=snout;back=poly('43,24 55,6 68,28',m);break;
 case 'dino':back=poly('18,40 22,24 33,31 39,13 48,26 56,10 62,28 76,20 78,43',m);head=ell(48,48,34,26,b);face=snout;break;
 case 'bee':back=wings+line('M40 32 L30 14 M56 32 L66 14',m)+ell(30,14,5,5,m)+ell(66,14,5,5,m);body=ell(48,84,27,22,b)+rect(23,73,50,7,3,m)+rect(22,87,52,7,3,m);face=muzzle;break;
 case 'wolf':back=pointed(6);head=path('M17 36 36 28 60 28 79 36 84 57 64 75 48 82 32 75 12 57Z',b);face=path('M25 50 42 57 48 76 54 57 71 50 63 76 33 76Z',a)+muzzle;break;
 case 'cat':back=pointed(18);face=muzzle+line('M36 61 L14 55 M36 66 L14 68 M60 61 L82 55 M60 66 L82 68',m,1.8);break;
 case 'bear':back=round(m);head=ell(48,51,34,28,b);face=muzzle;break;
 case 'axolotl':back=poly('22,38 4,25 13,46 2,50 20,58 8,71 30,63',m)+poly('74,38 92,25 83,46 94,50 76,58 88,71 66,63',m);head=ell(48,52,34,21,b);face=ell(25,60,7,4,a)+ell(71,60,7,4,a);break;
 case 'capybara':back=ell(30,30,7,9,m)+ell(66,30,7,9,m);head=rect(17,29,62,49,19,b);face=ell(48,65,19,12,a)+rect(36,59,24,7,4,m);break;
 case 'quokka':back=round(b);face=ell(48,63,19,13,a)+ell(48,58,5,4,m)+line('M36 67 Q48 77 60 67',m,2);break;
 case 'raccoon':back=pointed(22);face=path('M17 44 Q31 35 47 48 Q66 35 79 44 L71 59 Q58 65 48 53 Q38 65 25 59Z',m)+muzzle;break;
 case 'dragon':back=wings+pointed(10);head=ell(48,51,33,25,b);face=snout;details=poly('39,28 48,13 57,28',a);break;
 case 'yeti':back=path('M12 38 22 15 37 19 48 5 59 19 74 15 84 38 89 61 69 80 27 80 7 61Z',b);head=ell(48,52,26,23,a);face=muzzle;break;
 case 'monster':back=poly('23,43 12,14 34,25 38,40',m)+poly('73,43 84,14 62,25 58,40',m);face=ell(48,48,15,16,'#fffdf5')+ell(48,49,7,8,k)+line('M37 67 Q48 75 59 67',m);eyes=false;break;
 case 'ghost':head=path('M15 55 Q15 19 48 20 Q81 19 81 55 L81 81 65 73 58 83 48 73 38 83 31 73 15 81Z',b);body='';face=ell(48,66,5,7,m);break;
 case 'golem':head=poly('17,34 35,20 65,22 80,37 74,70 53,82 24,72',b);face=poly('18,45 38,28 48,48 68,28 78,45 62,49 48,42 34,49',a)+rect(43,59,10,5,1,m);break;
 case 'cactus':head=rect(25,20,46,64,21,b);back=rect(6,48,20,30,10,b)+rect(70,43,21,37,10,b);details=ell(48,14,6,9,'#f9a4b9')+ell(40,20,8,6,'#f9a4b9')+ell(56,20,8,6,'#f9a4b9')+ell(48,20,5,5,'#f8d26a')+line('M31 32 L35 36 M60 32 L64 36 M14 55 L17 60 M79 53 L83 58',a,2);break;
 case 'mushroom':head=ell(48,56,24,24,a);back=path('M7 44 Q12 10 48 10 Q84 10 89 44 Q48 57 7 44Z',b);details=ell(27,29,7,5,a)+ell(48,18,7,5,a)+ell(68,32,7,5,a);break;
 case 'alien':head=path('M14 41 Q14 15 48 15 Q82 15 82 41 Q74 67 48 79 Q22 67 14 41Z',b);face=ell(31,48,12,8,m,'transform="rotate(32 31 48)"')+ell(65,48,12,8,m,'transform="rotate(-32 65 48)"')+line('M43 64 L53 64',m,2);eyes=false;break;
 case 'otter':back=round(m);face=ell(48,63,22,13,a)+ell(48,57,6,4,m)+line('M37 62 L16 58 M37 66 L16 70 M59 62 L80 58 M59 66 L80 70',m,1.5);break;
 case 'flamingo':body=ell(48,84,27,18,b)+rect(42,48,12,39,6,b);head=ell(48,36,22,20,b);face=path('M45 39 75 44 67 63 53 58 56 49Z',a)+poly('67,50 75,44 67,63 60,60',m);eyes=false;details=ell(41,33,3,4,k);break;
 case 'hedgehog':back=path('M48 6 54 15 67 8 68 22 82 20 79 33 93 39 83 51 93 60 82 69 81 82 65 80 48 90 31 80 15 82 14 69 3 60 13 51 3 39 17 33 14 20 28 22 29 8 42 15Z',m);head=path('M17 49 Q48 14 79 49 Q64 80 48 81 Q32 80 17 49Z',a);face=muzzle;break;
 case 'chameleon':head=ell(48,48,31,27,b);back=line('M67 76 Q95 64 84 84 Q69 99 67 87 Q70 81 76 85',m,7);face=ell(29,48,13,13,a)+ell(67,48,13,13,a)+ell(29,47,5,5,k)+ell(67,47,5,5,k)+line('M32 65 Q48 69 64 65',m);eyes=false;details=poly('34,23 41,13 49,22 57,12 62,27',m);break;
 case 'pudu':back=round(b)+line('M32 28 L30 14 M64 28 L66 14',m,4);face=muzzle;details=ell(38,35,4,5,a)+ell(58,35,4,5,a);break;
 case 'huemul':back=pointed(24)+line('M30 30 L23 9 M25 18 L15 14 M26 21 L36 9 M66 30 L73 9 M71 18 L81 14 M70 21 L60 9',m,4);head=ell(48,52,28,29,b);face=muzzle;break;
 case 'condor':back=wings;head=ell(48,46,27,25,b);face=ell(48,51,18,20,a)+poly('39,52 57,52 50,66 45,69',m);details=path('M20 64 Q48 82 76 64 L69 78 Q48 87 27 78Z',a);break;
 }
 const eye=eyes?ell(33,50,5,6,'#fffdf5')+ell(63,50,5,6,'#fffdf5')+ell(34,51,2.8,3.5,k)+ell(62,51,2.8,3.5,k)+ell(33,49,1.1,1.1,'white')+ell(61,49,1.1,1.1,'white'):'';
 const smile=eyes&&!['frog','koala','owl','unicorn','dolphin','dino','dragon','capybara','quokka','chameleon','condor'].includes(t)?line('M43 69 Q48 72 53 69',m,1.7):'';
 let accessory='';
 if(v.accessory==='glasses') accessory=rect(24,43,19,15,5,'none') .replace('/>',` stroke="${k}" stroke-width="2.8"/>`)+rect(53,43,19,15,5,'none').replace('/>',` stroke="${k}" stroke-width="2.8"/>`)+line('M43 48 L53 48',k);
 if(v.accessory==='crown')accessory=poly('27,22 24,5 39,12 48,1 57,12 72,5 69,22','#ffd45b');
 if(v.accessory==='headphones')accessory=line('M16 51 Q10 18 48 17 Q86 18 80 51',k,5)+rect(10,42,10,22,5,p)+rect(76,42,10,22,5,p);
 if(v.accessory==='bow')accessory=ell(39,26,12,6,p,'transform="rotate(-20 39 26)"')+ell(57,26,12,6,p,'transform="rotate(20 57 26)"')+ell(48,26,5,5,'#f8cc63');
 if(v.accessory==='visor')accessory=path('M19 31 Q48 13 77 31 L73 40 Q48 33 23 40Z',p)+ell(48,36,29,5,k);
 if(v.accessory==='scarf')accessory=rect(24,76,48,9,4,p)+rect(60,80,10,16,3,p);
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><defs><radialGradient id="g" cx=".35" cy=".2"><stop stop-color="#fff8eb"/><stop offset="1" stop-color="${p}"/></radialGradient><clipPath id="clip"><rect width="96" height="96" rx="20"/></clipPath></defs><g clip-path="url(#clip)"><rect width="96" height="96" fill="url(#g)"/><circle cx="48" cy="51" r="40" fill="#fff" opacity=".35"/>${body}${back}${head}${face}${eye}${smile}${details}${accessory}</g></svg>`;
 return 'data:image/svg+xml,'+encodeURIComponent(svg);
}

// The selector and game badges use offline images rendered from the very
// same 3D models. Accessories/outfit/color can be previewed live in the vestidor;
// the compact badge focuses on species recognition.
export function avatarThumbnail(look){return 'arcade/media/avatars/'+characterFor(sanitizeLook(look)).id+'.webp'}
// Inline portrait is generated exclusively from the sanitized built-in avatar catalog.
export function avatarBadge(look){return '<img class="game-avatar" src="'+avatarThumbnail(look)+'" alt="" aria-hidden="true" width="30" height="30">'}
