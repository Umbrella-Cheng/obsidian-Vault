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
function constraints(dv){
 const u=ui(dv,"不等式约束与值域损失","虚线正方形为独立取值区域，绿色为真实可行域。"),e=u.slider("容许偏差 ε",0,2,.05,.5);
 u.bind(()=>{
 const v=e.read(),lo=2-v,hi=2+v,X=x=>75+100*x,Y=y=>235-100*y;
 for(let k=0;k<=2;k+=.5){u.line(X(k),Y(0),X(k),Y(2),u.color.grid);u.line(X(0),Y(k),X(2),Y(k),u.color.grid);u.text(X(k),253,k,u.color.axis,10,"middle");if(k)u.text(65,Y(k)+4,k,u.color.axis,10,"end");}
 u.draw("rect",{x:75,y:35,width:200,height:200,fill:u.color.one,"fill-opacity":.06,stroke:u.color.one,"stroke-dasharray":"4 4"});
 if(v===0)u.line(X(0),Y(2),X(2),Y(0),u.color.two,3);
 else u.draw("polygon",{points:[[0,lo],[lo,0],[2,0],[2,v],[v,2],[0,2]].map(([x,y])=>[X(x),Y(y)].join(",")).join(" "),fill:u.color.two,"fill-opacity":.22,stroke:u.color.two,"stroke-width":1.6});
 u.line(65,235,288,235);u.line(75,245,75,23);u.text(290,248,"x");u.text(62,23,"y");u.text(180,16,"0 ≤ x,y ≤ 2",u.color.axis,12,"middle");
 const bx=s=>75+50*s;u.line(bx(0),280,bx(4),280,u.color.one,8);u.line(bx(lo),280,bx(hi),280,u.color.two,8);if(v===0)u.point(bx(2),280,u.color.two);u.text(75,296,"0",u.color.axis,10,"middle");u.text(275,296,"4",u.color.axis,10,"middle");
 u.output.textContent="独立区间相加：[0, 4]\n真实值域："+(v===0?"{2}":"["+u.fmt(lo)+", "+u.fmt(hi)+"]")+"\n上界高估 = 下界低估 = "+u.fmt(lo);
 });
}
constraints(dv);
