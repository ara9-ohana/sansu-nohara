// 360 × 280 の一枚絵。中央は空けて、貼ったシールより奥に描く。
function paperArt(id) {
  const [, pattern, sky, base, ink] = papers[id];
  const repeat = (n, draw) => Array.from({length:n}, (_, i) => draw(i)).join('');
  const group = (x,y,s,art) => `<g transform="translate(${x} ${y}) scale(${s})">${art}</g>`;
  const path = (d,fill,opacity=1) => `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
  const oval = (x,y,w,h,color,opacity=1) =>
    `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${color}" opacity="${opacity}"/>`;
  const line = (d,color,width=1,opacity=1) =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" opacity="${opacity}" stroke-linecap="round"/>`;
  const tone = '#' + ink;
  const white = '#fff';
  const cloud = path('M0 15Q1 7 15 9C20 -4 39 -5 45 7Q59 3 63 11Q79 10 80 15Q40 18 0 15',white,.7);
  const clouds = group(64,36,.88,cloud) + group(237,65,1.4,cloud) + group(145,102,.48,cloud);
  const hills = path('M0 184Q66 149 172 177T360 150V280H0',tone,.43) +
    path('M0 182C140 229 237 140 360 194V280H0',tone,.76) +
    path('M0 183Q93 178 192 215T360 211V280H0',tone) +
    path('M0 258Q235 233 360 191V280H0',white,.2);
  const pine = path('M0 0L-18 0L-9 -13L-15 -13L-6 -29L-11 -28L0 -52L11 -28L6 -29L15 -13L9 -13L18 0Z','#346462',.65);
  function trees(dark,mid,light) {
    const trunk = path('M-13 2Q-4 -8 -7 -55L-38 -89L-8 -65L-9 -106L-1 -74L18 -102L1 -65L2 -50L34 -75L5 -41Q5 -3 14 1Z','#886953') +
      line('M-4 -4Q0 -21 -3 -56','#d8ae7a',3,.64);
    const crown = path('M-51 -75C-73 -78 -69 -103 -56 -109C-65 -131 -46 -145 -32 -144C-30 -173 11 -176 21 -151C39 -155 55 -138 49 -122C73 -114 67 -90 55 -86C62 -64 27 -55 15 -66C4 -48 -26 -58 -29 -67Q-48 -58 -51 -75',dark) +
      path('M-60 -101Q-72 -117 -50 -125Q-53 -147 -29 -148C-15 -184 19 -166 23 -147C49 -154 60 -117 43 -115Q49 -93 24 -98Q9 -75 -14 -92Q-30 -78 -45 -98Z',mid) +
      path('M-46 -128Q-52 -148 -30 -148Q-24 -170 -2 -166Q14 -166 21 -147Q6 -151 0 -137Q-18 -142 -21 -128Z',light,.86) +
      repeat(33,i=>oval(-48+(i*37)%94,-126+(i*23)%50,2+i%4,1.7,i%3?light:dark,.45));
    const tree = oval(13,1,49,6,dark,.28) + crown + trunk +
      path('M-38 -91Q-34 -108 -20 -101Q-7 -118 5 -102Q19 -108 24 -94Q8 -81 -6 -89Q-23 -73 -38 -91',mid);
    return group(312,185,.4,tree) + group(343,190,.53,tree) + group(38,216,1.08,tree);
  }
  function meadow() {
    const sakura = id === 3;
    let layers = clouds;
    if (id === 8) layers += ['#ff9788','#ffd780','#fffbb7','#96dbbc','#81b2ed','#cbb0e9'].map((color,i) =>
      line(`M90 200a${158-i*7} ${158-i*7} 0 0 1 ${316-i*14} 0`,color,8,.65)).join('');
    layers += hills + path('M200 180C115 203 277 202 185 223Q78 248 57 280H166C184 244 316 219 225 202Q164 189 205 180','#fff2c4',.73);
    if (id === 0 || sakura || id === 15) layers += sakura ? trees('#c7859a','#f4afbd','#ffe0da') :
      trees('#518f60','#79b966','#c6df78');
    if (id === 15) layers += repeat(9,i=>group(230+i*17,196+i%3*5,1+i%4*.37,pine)) +
      repeat(7,i=>group(14+i*51,258+i%3*9,.6+i%3*.2,path('M-6 0Q0 -9 -3 -19H4L7 0','#fff1cb')+path('M-18 -15Q0 -43 18 -17Q3 -12 -18 -15','#c77a53')));
    if (id === 10 || id === 23) layers += repeat(22,i=>{
      const x=i*17, y=250-(i*31)%42;
      return line(`M${x} 280V${y}`,'#709444',3) + oval(x,y,10,10,'#ffdf61') + oval(x,y,5,5,id===10?'#ae713c':'#fff5af');
    });
    return layers + repeat(54,i=>{
      const x=(i*137)%360, y=221+(i*47)%60;
      return group(x,y,.4+(y-220)/100,line('M0 0l-3 -7m3 7l4 -5','#659653',2,.6) +
        (i%3 ? oval(-3,-8,3,2,i%2?'#fffbea':'#ffdf6d') : ''));
    });
  }
  function mountains() {
    let layers = id === 25 ? repeat(12,i=>line(`M-10 ${60+i*6}Q100 170 195 ${50+i*5}T390 80`,'#94ffc8',9,.13)) : clouds;
    layers += path('M0 178L65 92L118 151L145 122L206 187L285 52L360 150V280H0',tone,.68) +
      path('M285 52L256 102L275 94L287 115L290 88L318 95Z M65 92L42 122L66 114L77 128L89 119Z',white,.84) +
      path('M285 52L290 88L318 95L360 150V216L295 174Z','#5b6794',.18);
    if (id === 27) layers += group(65,194,1,repeat(3,i=>group(i*34,i%2?-20:0,1,
      path('M-13 0V-67H13V0','#fff2dc')+path('M-19 -67L0 -108L19 -67','#a877b6')+oval(0,-48,4,9,'#9177a7'))));
    return layers + hills + repeat(25,i=>group((i*67)%360,227+i%5*10,.4+(i%7)*.16,pine));
  }
  function town() {
    let layers = id===19 ? [80,290].map((x,j)=>group(x,60+j*30,1,repeat(20,i=>
      `<path transform="rotate(${i*18})" d="M0 12V${27+i%4*4}" stroke="#ffde9b" stroke-width="2"/>`))).join('') :
      oval(264,113,38,38,'#fff5bc',.84) + clouds;
    for (const row of [0,1]) {
      layers += '<g opacity="' + (row ? 1 : .67) + '">' + repeat(11,i=>group(i*39-15,146+(i*29)%58+row*62,1,
        path('M-22 145V0L0 -22L22 0V145',tone)+path('M-22 0L0 -22L22 0','#553e65',.26)+
        path('M-18 12H-9V26H-18ZM4 12H13V26H4ZM4 39H13V53H4Z','#fff4be',.83))) + '</g>';
    }
    return layers;
  }
  function water() {
    let layers = repeat(8,i=>line(`M-20 ${32*i}q55 -14 100 0t100 0t100 0t100 0`,white,2,.29));
    if (id===13) layers += path('M0 163Q73 52 147 163','#6bc495') + oval(65,165,94,7,tone);
    if (id===20) layers += path('M0 167L40 67L99 132L146 87L182 167M231 167L330 72L360 98V167',white,.8);
    layers += path('M0 211Q65 190 180 233T360 193V280H0',tone,.82);
    if (id===5 || id===28) layers += repeat(8,i=>group(i<4?i*20:360-(i-4)*19,239+(i%3)*18,.43+i%4*.18,
      line('M0 0Q8 -43 -2 -84M3 -24Q-24 -31 -21 -54M1 -47Q19 -54 16 -70',i%2?'#e98e7e':'#659da0',9)));
    return layers + path('M0 264Q80 218 190 251T360 221V280H0',tone) +
      repeat(20,i=>oval(i*83%360,251+(i*31)%28,5,2,white,.5));
  }
  function night() {
    let layers = repeat(105,i=>oval(i*137%360,(i*i*17+23*i)%280,.7+i%3*.4,.7+i%3*.4,i%2?tone:white,.8));
    if (id===11) return layers + oval(68,295,233,108,'#9981d0',.5) + oval(68,310,240,109,'#7058a9');
    layers += oval(280,66,30,30,'#fff6ca',.9);
    if (id===22) layers += repeat(22,i=>group(i*18,236,1+i%5*.36,pine));
    return layers + path('M0 190Q126 242 222 214T360 189V280H0',tone,.32) +
      path('M0 224Q160 198 271 242T360 222V280H0',tone,.6);
  }
  function fabric() {
    if (id===26) return repeat(5,i=>line(`M-5 ${60+i*9}q85 -45 180 0t190 0`,tone,2,.6)) +
      repeat(21,i=>group(i*18,229,1,path('M0 0H17V51H0',white)+([2,6].includes(i%7)?'':path('M12 0H22V30H12','#73668c'))));
    if (pattern==='grid') return repeat(18,i=>path(`M${22*i} 0h11v280h-11ZM0 ${22*i}h360v11H0Z`,tone,.22));
    return repeat(88,i=>{
      const x=i%11*36+(Math.floor(i/11)%2)*18, y=Math.floor(i/11)*38+8;
      if (id===16) return line(`M${x} ${y}l-6 12`,tone,3,.38);
      return oval(x,y,7,7,i%2?tone:white,.52) + oval(x+15,y+16,3,3,white,.84);
    });
  }
  const render = {hill:meadow,peak:mountains,town,sea:water,star:night,dot:fabric,grid:fabric};
  return `<svg class="art" aria-hidden="true" viewBox="0 0 360 280" preserveAspectRatio="none">
    <defs><linearGradient id="sky${id}" x2="0" y2="1"><stop stop-color="#${sky}"/><stop offset="1" stop-color="#${base}"/></linearGradient></defs>
    <rect width="360" height="280" fill="url(#sky${id})"/>${render[pattern]()}</svg>`;
}
