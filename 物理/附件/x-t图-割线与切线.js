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
  graphic.setAttribute("viewBox","0 0 360 300");graphic.setAttribute("role","img");graphic.setAttribute("aria-label",title);
  Object.assign(graphic.style,{width:"100%",height:"auto",display:"block",maxWidth:"640px",margin:"0 auto"});root.appendChild(graphic);
  function draw(tag,attrs={},text=""){const e=doc.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!=="")e.textContent=String(text);graphic.appendChild(e);return e;}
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
function motion(dv){
 const u=ui(dv,"位置—时间图：割线与切线","x(t)=ct²；绿色割线，橙色切线，主题色为位置函数。"),c=u.slider("c（m·s⁻²）",.5,2,.25,1),t=u.slider("起始时刻 t₁（s）",0,4,.25,2),dt=u.slider("时间间隔 Δt（s）",0,2,.05,1);
 u.bind(()=>{
 const C=c.read(),T=t.read(),D=dt.read(),T2=T+D,avg=C*(2*T+D),inst=2*C*T,X=v=>48+46*v,Y=v=>249-3*v;
 for(let k=0;k<=6;k++){u.line(X(k),Y(0),X(k),Y(72),u.color.grid);u.text(X(k),265,k,u.color.axis,10,"middle");}for(let k=0;k<=72;k+=12){u.line(X(0),Y(k),X(6),Y(k),u.color.grid);u.text(40,Y(k)+3,k,u.color.axis,10,"end");}
 u.line(X(0),Y(0),X(6)+10,Y(0));u.line(X(0),Y(0),X(0),Y(72)-7);u.text(331,264,"t / s");u.text(7,19,"x / m");
 u.draw("polyline",{points:Array.from({length:121},(_,i)=>[X(i/20),Y(C*(i/20)**2)].join(",")).join(" "),fill:"none",stroke:u.color.one,"stroke-width":2.4});
 const tan=v=>C*T*T+inst*(v-T),a=inst>0?Math.max(0,T-C*T*T/inst):0,b=inst>0?Math.min(6,T+(72-C*T*T)/inst):6;u.line(X(a),Y(tan(a)),X(b),Y(tan(b)),"var(--color-orange, #ba7028)",1.8,"5 3");
 if(D>0){u.line(X(T),Y(C*T*T),X(T2),Y(C*T2*T2),u.color.two,2.8);u.point(X(T2),Y(C*T2*T2),u.color.two);}u.point(X(T),Y(C*T*T));u.text(180,290,"Δt → 0：割线趋于切线",u.color.axis,11,"middle");
 u.output.textContent="t₁ = "+u.fmt(T)+" s；t₂ = "+u.fmt(T2)+" s\n平均速度 = "+(D===0?"无定义（两点重合）":u.fmt(avg)+" m/s")+"\n起点瞬时速度 = "+u.fmt(inst)+" m/s\n"+(D===0?"割线斜率的极限 = "+u.fmt(inst)+" m/s":"斜率差 = "+u.fmt(C*D)+" m/s");
 });
}
motion(dv);
