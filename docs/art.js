// A schematic open hand for the offline preview. Coordinates are illustrative.
export function poster(canvas) {
  canvas.width = 640;
  canvas.height = 480;
  const g = canvas.getContext('2d');
  const halo = g.createRadialGradient(320,220,10,320,220,385);
  halo.addColorStop(0,'#124143');
  halo.addColorStop(1,'#08101b');
  g.fillStyle = halo;
  g.fillRect(0,0,640,480);
  function stroke(points,color,width=1) {
    g.beginPath();
    points.forEach(([x,y])=>g.lineTo(x,y));
    g.strokeStyle=color;
    g.lineWidth=width;
    g.stroke();
  }
  for(let i=0;i<640;i+=32) {
    stroke([[i,0],[i,480]],'#70cbce12');
    stroke([[0,i],[640,i]],'#70cbce12');
  }
  for(let i=0;i<480;i+=8){
    const l=i%40===0?12:5;
    stroke([[25,i],[25+l,i]],'#8acccd55');
    stroke([[615,i],[615-l,i]],'#8acccd55');
  }
  for(const x of [126,514]) for(const y of [42,438]) {
    stroke([[x+Math.sign(320-x)*22,y],[x,y],[x,y+Math.sign(240-y)*22]],'#66dedb80',2);
  }

  const hand = new Path2D('M275 490 L270 413 Q270 395 248 371 L207 321 L153 262 Q130 239 148 228 Q166 212 198 238 L224 259 Q248 275 241 236 L211 110 Q206 81 224 78 Q245 74 251 102 L283 211 Q292 223 294 206 L284 67 Q283 39 304 38 Q324 37 326 67 L338 200 Q342 215 348 197 L368 88 Q374 60 393 65 Q411 69 406 94 L388 224 Q389 241 399 229 L448 144 Q460 122 475 129 Q492 136 479 161 L433 260 Q421 284 416 326 Q410 365 386 396 Q377 410 378 422 L384 490Z');
  g.save();
  g.clip(hand);
  const fill=g.createLinearGradient(170,80,440,460);
  fill.addColorStop(0,'#68ffcd50');
  fill.addColorStop(1,'#3271b81a');
  g.fillStyle=fill;
  g.fillRect(0,0,640,480);
  for(let i=-130;i<590;i+=6) {
    g.beginPath();
    g.moveTo(115,i);
    g.bezierCurveTo(250,i+25,290,i-42,510,i+16);
    g.strokeStyle='#8effdf40';
    g.lineWidth=.85;
    g.stroke();
    g.beginPath();
    g.moveTo(i,0);
    g.bezierCurveTo(i+(i-320)*.42,230,i-(i-320)*.42,265,i+12,480);
    g.strokeStyle='#99ffe425';
    g.stroke();
  }
  g.restore();
  g.strokeStyle='#76f5da99';
  g.lineWidth=1.5;
  g.stroke(hand);

  const nodes=[[324,410],[267,348],[234,304],[201,263],[158,240],
    [272,237],[250,169],[239,129],[230,94],
    [320,224],[312,145],[308,100],[304,55],
    [367,236],[379,164],[385,120],[389,83],
    [399,261],[428,210],[449,176],[466,144]];
  const chain=(ids,c,w)=>stroke(ids.map(i=>nodes[i]),c,w);
  chain([0,5,9,0,13,17,0,2,5,1,9,17], '#6bfce766',1);
  chain([5,13,0,1,5], '#6bfce766',1);
  g.lineJoin='round';
  for(const ids of [[0,1,2,3,4],[0,5,9,13,17,0],[5,6,7,8],[9,10,11,12],[13,14,15,16],[17,18,19,20]]) {
    chain(ids,'#4ef4ce22',8);
    chain(ids,'#69f4d2',2.4);
  }
  nodes.forEach(([x,y],i)=>{
    const tip=i===8||i===4;
    if(tip) {
      for(const r of [14,22]) {
        g.beginPath();
        g.arc(x,y,r,0,Math.PI*2);
        g.strokeStyle=r===14?'#67ffcfaa':'#67ffcf44';
        g.stroke();
      }
    }
    g.beginPath();
    g.arc(x,y,tip?7:4.7,0,Math.PI*2);
    g.fillStyle=tip?'#76ffce':'#d7fff4';
    g.fill();
    g.strokeStyle='#16444c';
    g.lineWidth=1.6;
    g.stroke();
  });
}
