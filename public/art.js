// A small architectural print drawn locally, in the colours of the lesson card.
export function drawTown(canvas) {
  if(!canvas)return;
  const w=520,h=340,d=2;
  canvas.width=w*d; canvas.height=h*d;
  const c=canvas.getContext('2d'); c.scale(d,d);
  const ink='#536756', roof='#82917a', paper='#e5e8d5', pale='#c6cfb7', dark='#697d69';
  c.lineWidth=1.25;c.lineJoin='round';c.lineCap='round';
  let seed=217;const random=()=>((seed=seed*16807%2147483647)/2147483647);
  function polygon(points,fill,stroke=ink){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
    if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}
  }
  function line(points,color=ink,width=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();c.lineWidth=1.25;}
  function rect(x,y,w,h,fill,stroke=ink){polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,stroke);}
  function circle(x,y,r,fill,stroke){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}}
  function arch(x,y,w,h,fill){c.beginPath();c.moveTo(x,y+h);c.lineTo(x,y+w/2);c.arc(x+w/2,y+w/2,w/2,Math.PI,0);c.lineTo(x+w,y+h);c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=ink;c.stroke();}
  function win(x,y,w=10,h=16){
    arch(x,y,w,h,pale);line([[x+w/2,y+2],[x+w/2,y+h]]);line([[x+1,y+h*.45],[x+w-1,y+h*.45]]);line([[x-2,y+h+2],[x+w+2,y+h+2]]);
  }
  function roofTiles(x,y,w,h){
    for(let i=0;i<60;i++){let px=x+random()*w,py=y+random()*h;line([[px,py],[px+3+random()*5,py-.4]],'#687e68',.65);}
  }
  function house(x,y,w,h,hip=15,cols=4){
    polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],paper);
    polygon([[x-4,y],[x+hip,y-23],[x+w-hip*.8,y-23],[x+w+3,y]],roof);
    roofTiles(x+hip,y-19,w-hip*2,16);
    for(let j=0;j<cols;j++){const wx=x+7+j*(w-11)/cols;win(wx,y+10,8,12);if(h>42)win(wx,y+37,8,14);}
    line([[x-2,y+3],[x+w+2,y+3]]);line([[x,y+30],[x+w,y+30]],dark,.8);
    for(let i=0;i<8;i++){let xx=x+random()*(w-5),yy=y+random()*h;line([[xx,yy],[xx+4,yy]],pale,.8);}
  }
  circle(366,100,56,'#d7ad79');
  // Fine horizontal marks give the sun a printed texture.
  for(let i=0;i<85;i++){let x=311+random()*110,y=44+random()*112;if((x-366)**2+(y-100)**2<48**2)line([[x,y],[x+3,y]],'#e4c49b',.65);}
  for(const [x,y] of [[151,102],[164,98],[263,65],[281,73],[444,87]]){
    line([[x-5,y-2],[x,y],[x+4,y-4]],'#84927b',1.25);
  }
  for(let i=0;i<2;i++){
    const pts=[[22,260]];for(let x=22;x<530;x+=6){pts.push([x,222+i*5+Math.sin(x*.027+i)*16+Math.sin(x*.059)*6]);}pts.push([530,290],[22,290]);polygon(pts,i?'#c6cfb6':'#d6ddc7',null);
  }
  function tree(x,y,s){
    c.save();c.translate(x,y);c.scale(s,s);
    line([[0,1],[0,-78]],ink,2.4);
    for(let i=0;i<15;i++){
      const side=i%2?1:-1,yy=-11-i*4;
      const ex=side*(8+Math.sin(i/15*Math.PI)*16);
      line([[0,yy+12],[ex*.65,yy+1],[ex,yy-7]],ink,1);
      for(let j=0;j<7;j++){
        const a=random()*Math.PI*2,r=random()*8;
        c.save();c.translate(ex+Math.cos(a)*r,yy-7+Math.sin(a)*r);c.rotate(-side*.65);
        c.beginPath();c.ellipse(0,0,2.4,5,0,0,Math.PI*2);c.fillStyle=['#a2af94','#879b83','#b5bfa6'][j%3];c.fill();c.restore();
      }
    }c.restore();
  }
  tree(102,253,.9);tree(461,242,1.05);house(122,215,64,39,14,4);house(360,199,68,59,12,4);house(425,220,72,48,18,4);
  // Clock tower, its belfry and copper spire.
  rect(231,126,37,110,paper);rect(260,127,11,101,pale);
  for(let y=149;y<225;y+=7)line([[262,y],[270,y-1]],dark,.7);
  rect(227,127,47,5,pale);rect(230,107,39,20,paper);
  for(let k=0;k<3;k++)arch(234+k*11,109,7,14,dark);
  polygon([[224,107],[233,99],[239,88],[244,87],[250,60],[256,87],[261,90],[266,100],[277,107]],roof);
  line([[250,53],[250,61]]);circle(250,52,1.7,ink);
  line([[251,67],[253,91],[263,104]],paper,1);
  circle(249,148,12,paper,ink);circle(249,148,9.3,null,ink);
  for(let k=0;k<12;k++){let a=k*Math.PI/6;line([[249+7*Math.sin(a),148+7*Math.cos(a)],[249+8.5*Math.sin(a),148+8.5*Math.cos(a)]],ink,.85);}
  line([[244,145],[249,148],[251,141]],ink,1.5);
  win(244,169,10,20);rect(226,195,48,5,pale);
  house(174,217,58,47,12,3);
  house(277,202,73,62,15,4);
  polygon([[270,202],[312,176],[354,202]],paper);polygon([[277,199],[312,178],[346,199]],pale);
  circle(312,192,3,paper,ink);
  house(66,244,64,26,12,4);
  house(337,234,60,37,13,3);
  // Street-level arcade and fountain.
  rect(204,214,78,53,paper);polygon([[200,214],[215,194],[265,194],[286,214]],roof);roofTiles(218,198,45,13);
  for(let i=0;i<5;i++){win(209+i*15,220,8,12);arch(207+i*15,242,12,24,pale);}
  line([[199,215],[285,215]]);line([[204,237],[282,237]]);
  tree(397,276,.76);tree(87,276,.68);
  for(let i=0;i<34;i++){let xx=68+random()*420, yy=270+random()*18;line([[xx,yy],[xx+random()*24+3,yy]],'#9ba88f',.75);}
  for(const x of [153,318,437]){line([[x,275],[x,242]],ink,1.6);polygon([[x-3,241],[x-4,234],[x+4,234],[x+3,241]],paper);polygon([[x-5,234],[x,230],[x+5,234]],ink);}
  line([[50,274],[82,274],[101,275],[166,272],[241,273],[313,270],[386,273],[459,272],[507,274]],ink,.9);
  // Broken ink contours of the cobbled foreground.
  for(let i=0;i<58;i++){let x=130+random()*330,y=279+random()*19;line([[x,y],[x+4,y-.6],[x+7,y]],'#a7b199',.65);}
}
