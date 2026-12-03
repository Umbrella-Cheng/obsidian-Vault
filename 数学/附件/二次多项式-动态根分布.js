// 本地数学交互模型：只计算与绘制自身界面。
function ui(dv,title,description){
  const root=dv.el("div","");
  Object.assign(root.style,{border:"1px solid var(--background-modifier-border)",borderRadius:"12px",padding:"12px",margin:"12px 0",color:"var(--text-normal)",background:"var(--background-primary)"});
  const doc=root.ownerDocument;
  const el=(tag,txt="",parent=root)=>{const n=doc.createElement(tag);n.textContent=txt;parent.appendChild(n);return n;};
  const h=el("div",title);h.style.fontWeight="600";h.style.fontSize="1.05em";
  const desc=el("div",description);desc.style.color="var(--text-muted)";desc.style.fontSize="0.9em";desc.style.margin="6px 0";
  const controls=el("div");const sliders=[];
  function slider(name,min,max,step,initial){
    const label=el("label","",controls);label.style.display="block";label.style.margin="10px 0";
    const text=el("span","",label);const input=el("input","",label);
    input.type="range";input.min=String(min);input.max=String(max);input.step=String(step);input.value=String(initial);
    input.setAttribute("aria-label",name);input.style.width="100%";input.style.display="block";
    const entry={input,initial,read:()=>Number(input.value),sync:()=>{text.textContent=name+"："+fmt(Number(input.value));}};
    sliders.push(entry);return entry;
  }
  function fmt(n){return String(Number(n.toFixed(4)));}
  const graphic=doc.createElementNS("http://www.w3.org/2000/svg","svg");
  graphic.setAttribute("viewBox","0 0 360 270");graphic.setAttribute("role","img");graphic.setAttribute("aria-label",title);
  Object.assign(graphic.style,{width:"100%",height:"auto",display:"block",maxWidth:"640px",margin:"0 auto"});root.appendChild(graphic);
  function draw(tag,attrs={},text=""){const e=doc.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text)e.textContent=text;graphic.appendChild(e);return e;}
  const color={axis:"var(--text-muted)",grid:"var(--background-modifier-border)",one:"var(--text-accent)",two:"var(--color-green, #268456)"};
  function line(x1,y1,x2,y2,stroke=color.axis,width=1,dash=""){return draw("line",{x1,y1,x2,y2,stroke,"stroke-width":width,"stroke-dasharray":dash});}
  function text(x,y,label,fill="currentColor",size=12,anchor="start"){return draw("text",{x,y,fill,"font-size":size,"text-anchor":anchor},label);}
  function point(x,y,fill=color.one,r=5){return draw("circle",{cx:x,cy:y,r,fill,stroke:"var(--background-primary)","stroke-width":1.5});}
  function circle(x,y,r,stroke=color.axis,dash=""){return draw("circle",{cx:x,cy:y,r,stroke,fill:"none","stroke-width":1.5,"stroke-dasharray":dash});}
  const output=el("div");output.style.whiteSpace="pre-line";output.style.fontVariantNumeric="tabular-nums";output.setAttribute("aria-live","polite");
  const reset=el("button","重置");reset.type="button";reset.style.marginTop="8px";
  function bind(render){
    const update=()=>{sliders.forEach(s=>s.sync());graphic.replaceChildren();render();};
    sliders.forEach(s=>s.input.addEventListener("input",update));
    reset.addEventListener("click",()=>{sliders.forEach(s=>s.input.value=String(s.initial));update();});update();
  }
  return {slider,fmt,draw,line,text,point,circle,color,output,bind};
}
function quadratic(dv){
  const u=ui(dv,"二次多项式根的动态分布","拖动 b、c，研究 x² + bx + c 的两个根。初始值为 x² + 1。");
  const b=u.slider("一次项系数 b",-4,4,0.25,0), c=u.slider("常数项 c",-4,4,0.25,1);
  u.bind(()=>{
    const B=b.read(),C=c.read(),D=B*B-4*C;
    const roots=D>=0?[[-B/2+Math.sqrt(D)/2,0],[-B/2-Math.sqrt(D)/2,0]]:[[-B/2,Math.sqrt(-D)/2],[-B/2,-Math.sqrt(-D)/2]];
    const X=x=>180+27*x,Y=y=>128-27*y;
    for(let k=-5;k<=5;k++){u.line(X(k),25,X(k),236,u.color.grid);if(k)u.text(X(k),Y(0)+16,String(k),u.color.axis,10,"middle");}
    for(let k=-3;k<=3;k++){u.line(27,Y(k),333,Y(k),u.color.grid);if(k)u.text(X(0)-7,Y(k)+4,k+"i",u.color.axis,10,"end");}
    u.line(22,Y(0),338,Y(0));u.line(X(0),24,X(0),238);
    u.text(330,117,"实轴",u.color.axis,11,"end");u.text(189,21,"虚轴",u.color.axis,11);
    u.line(X(roots[0][0]),Y(roots[0][1]),X(roots[1][0]),Y(roots[1][1]),u.color.one,1.5,"4 4");
    roots.forEach(([a,im],i)=>{u.point(X(a),Y(im));if(D!==0)u.text(X(a),Y(im)+(i===0?-12:26),i===0?"z₁":"z₂",u.color.one,12,"middle");});
    if(D===0)u.text(X(roots[0][0]),Y(0)-12,"二重根",u.color.one,12,"middle");
    const format=([a,im])=>u.fmt(a)+(im===0?"":im>0?" + "+u.fmt(im)+"i":" − "+u.fmt(-im)+"i");
    u.output.textContent="Δ = "+u.fmt(D)+"\nz₁ = "+format(roots[0])+"；z₂ = "+format(roots[1])+"\n"+(D>0?"两个不同实根":D===0?"一个二重实根":"一对共轭非实根")+"\n实数域："+(D>=0?"可约":"不可约")+"；复数域：可约";
  });
}
quadratic(dv);
