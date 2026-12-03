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
function composite(dv){
  const u=ui(dv,"复合函数的关系层次","g(x) = x²，f(u) = 2u + 1。轮的位置是嵌套依赖的示意，非实际函数图像。");
  const x=u.slider("自变量 x",-3,3,0.1,2);
  u.bind(()=>{
    const v=x.read(),g=v*v,f=2*g+1;
    const a=v*Math.PI/6-Math.PI/2,b=g*Math.PI/9-Math.PI/2;
    const p=[180+69*Math.cos(a),111+69*Math.sin(a)],q=[p[0]+36*Math.cos(b),p[1]+36*Math.sin(b)];
    u.circle(180,111,69);u.line(180,111,p[0],p[1],u.color.one,2);
    u.circle(p[0],p[1],36,u.color.two);u.line(p[0],p[1],q[0],q[1],u.color.two,2);
    u.point(180,111,u.color.axis,3);u.point(p[0],p[1]);u.point(q[0],q[1],u.color.two);
    u.text(12,16,"大轮角度由 x 决定",u.color.one,11);u.text(348,16,"小轮角度由 u 决定",u.color.two,11,"end");
    const vals=[["x",v],["g(x)",g],["f(g(x))",f]];
    vals.forEach(([label,num],i)=>{const cx=60+i*120;u.draw("rect",{x:cx-49,y:222,width:98,height:39,rx:7,fill:"none",stroke:u.color.grid});u.text(cx,237,label,"currentColor",11,"middle");u.text(cx,253,u.fmt(num),i===2?u.color.two:u.color.one,12,"middle");});
    u.text(120,245,"→",u.color.axis,13,"middle");u.text(240,245,"→",u.color.axis,13,"middle");
    u.output.textContent="x = "+u.fmt(v)+"；u = "+u.fmt(g)+"；f(u) = "+u.fmt(f)+"\n比较 x 和 −x：中间值和最终输出相同。";
  });
}
composite(dv);
