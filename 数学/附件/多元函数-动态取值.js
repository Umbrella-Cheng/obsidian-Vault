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
function multivariate(dv){
  const u=ui(dv,"多元函数的动态取值","移动输入点 (x, y)，观察 2x + y 的等值线。坐标窗口显示 −4 至 4。");
  const x=u.slider("x",-4,4,0.5,1),y=u.slider("y",-4,4,0.5,2);
  u.bind(()=>{
    const a=x.read(),b=y.read(),t=2*a+b,X=v=>180+25*v,Y=v=>125-25*v;
    for(let k=-4;k<=4;k++){u.line(X(k),Y(-4),X(k),Y(4),u.color.grid);u.line(X(-4),Y(k),X(4),Y(k),u.color.grid);if(k){u.text(X(k),Y(0)+15,String(k),u.color.axis,10,"middle");u.text(X(0)-7,Y(k)+3,String(k),u.color.axis,10,"end");}}
    u.line(X(-4)-7,Y(0),X(4)+10,Y(0));u.line(X(0),Y(-4)+8,X(0),Y(4)-10);
    u.text(X(4)+13,Y(0)+4,"x",u.color.axis,12);u.text(X(0)+8,Y(4)-12,"y",u.color.axis,12);
    const lo=Math.max(-4,(t-4)/2),hi=Math.min(4,(t+4)/2);
    u.line(X(lo),Y(t-2*lo),X(hi),Y(t-2*hi),u.color.two,2.4);
    u.line(X(a),Y(0),X(a),Y(b),u.color.one,1.3,"4 4");u.line(X(0),Y(b),X(a),Y(b),u.color.one,1.3,"4 4");u.point(X(a),Y(b));
    u.text(180,256,"等值线：2x + y = "+u.fmt(t),u.color.two,13,"middle");
    u.output.textContent="输入节点 ("+u.fmt(a)+", "+u.fmt(b)+")\n2x + y = "+u.fmt(t)+"\n等值线斜率为 −2；窗口边界处可能仅显示一个点。";
  });
}
multivariate(dv);
