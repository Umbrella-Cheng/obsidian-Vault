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
function gas(dv){
 const u=ui(dv,"理想气体的状态约束","基准 273.15 K、101.325 kPa。绿色为基准等摩尔体积线，主题色为当前等摩尔体积线。");
 const a=u.slider("温度倍数",.5,3,.05,1),b=u.slider("绝对压强倍数",.5,3,.05,1),n=u.slider("物质的量 n（mol）",.5,3,.1,1),lock=u.slider("等摩尔体积约束（0关闭，1开启）",0,1,1,0);
 u.bind(()=>{
 const A=a.read();b.input.disabled=lock.read()===1;if(lock.read()===1){b.input.value=String(A);b.sync();}const B=b.read(),N=n.read(),T=273.15*A,P=101.325*B,Vm=8.314462618*T/P,V=N*Vm,X=t=>58+82*t,Y=p=>248-72*p;
 for(let k=0;k<=3;k+=.5){u.line(X(k),Y(0),X(k),Y(3),u.color.grid);u.line(X(0),Y(k),X(3),Y(k),u.color.grid);u.text(X(k),264,Math.round(k*273.15),u.color.axis,9,"middle");if(k)u.text(49,Y(k)+3,(k*101.325).toFixed(1),u.color.axis,9,"end");}
 u.line(X(0),Y(0),X(3)+10,Y(0));u.line(X(0),Y(0),X(0),Y(3)-9);u.text(307,280,"T / K");u.text(6,15,"P / kPa");
 const slope=B/A,end=Math.min(3,3/slope);u.line(X(0),Y(0),X(end),Y(slope*end),u.color.one,2.5);u.line(X(0),Y(0),X(3),Y(3),u.color.two,1.8,"4 3");u.draw("circle",{cx:X(0),cy:Y(0),r:4,fill:"var(--background-primary)",stroke:u.color.axis});u.point(X(1),Y(1),u.color.two);u.point(X(A),Y(B));u.line(X(A),Y(0),X(A),Y(B),u.color.one,1,"3 3");u.line(X(0),Y(B),X(A),Y(B),u.color.one,1,"3 3");
 u.text(180,294,"平衡状态组合；空心原点不属于模型",u.color.axis,10,"middle");
 u.output.textContent="T = "+u.fmt(T)+" K；P = "+u.fmt(P)+" kPa\n摩尔体积 = "+u.fmt(Vm)+" L/mol；总体积 = "+u.fmt(V)+" L\n"+(Math.abs(A-B)<1e-9?"与基准摩尔体积相同"+(Math.abs(A-1)<1e-9?"；处于传统标准状况":"；但不处于传统标准状况"):"摩尔体积为基准的 "+u.fmt(A/B)+" 倍");
 });
}
gas(dv);
