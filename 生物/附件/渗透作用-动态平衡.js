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
function osmose(dv){
 const u=ui(dv,"渗透作用：封闭 U 形管","两侧各 0.5 L；298.15 K；膜只透水。时间及传导系数仅为示例。");
 const ca=u.slider("A 初始溶质粒子浓度（mmol/L）",0,2,.1,.4),cb=u.slider("B 初始溶质粒子浓度（mmol/L）",0,2,.1,1.6),p=u.slider("B 相对 A 外加压力（kPa）",-3,3,.25,0),k=u.slider("水力传导系数（L/(kPa·s)）",0,.02,.002,.01),t=u.slider("经过时间（s）",0,60,1,20);
 u.bind(()=>{
 const na=.5*ca.read(),nb=.5*cb.read(),P=p.read(),K=k.read(),T=t.read(),R=8.314462618*298.15/1000,force=b=>R*(nb/b-na/(1-b))-(P+9.81*(2*b-1));
 function bisect(fn){let lo=1e-10,hi=1-1e-10;for(let i=0;i<60;i++){const m=(lo+hi)/2;if(fn(m)>0)lo=m;else hi=m;}return (lo+hi)/2;}
 const eq=bisect(force);let B=.5;for(let i=0;i<T&&K>0;i++){const before=B;B=bisect(b=>before+K*force(b)-b);}
 const A=1-B,C1=na/A,C2=nb/B,hydro=9.81*(B-A),pi=R*(C2-C1),drive=force(B),flux=K*drive,y=h=>224-186*h;
 const rect=(x,y,width,height,opacity)=>u.draw("rect",{x,y,width,height,fill:u.color.one,"fill-opacity":opacity});
 rect(65,y(A),60,224-y(A),.18);rect(235,y(B),60,224-y(B),.32);rect(65,224,230,17,.15);
 u.draw("path",{d:"M65 30V241H295V30 M125 30V224H235V30",fill:"none",stroke:u.color.axis,"stroke-width":2});
 const orange="var(--color-orange, #ba7028)";u.line(180,224,180,241,orange,2.5,"3 2");u.text(180,254,"只透水的膜",orange,10,"middle");
 u.line(65,y(A),125,y(A),u.color.one,2);u.line(235,y(B),295,y(B),u.color.one,2);u.line(65,y(1-eq),125,y(1-eq),u.color.two,1.7,"4 3");u.line(235,y(eq),295,y(eq),u.color.two,1.7,"4 3");
 u.text(95,19,"A",u.color.axis,13,"middle");u.text(265,19,"B",u.color.axis,13,"middle");u.text(95,267,A.toFixed(3)+" L","currentColor",10,"middle");u.text(265,267,B.toFixed(3)+" L","currentColor",10,"middle");
 const arrow=Math.abs(flux)<1e-8?"净流量近零":flux>0?"A → B":"B → A";u.text(180,207,arrow,orange,12,"middle");u.text(180,290,"绿色虚线：可透水时的理论平衡液面",u.color.two,10,"middle");
 u.output.textContent="A：V="+A.toFixed(6)+" L；浓度="+C1.toFixed(5)+" mmol/L\nB：V="+B.toFixed(6)+" L；浓度="+C2.toFixed(5)+" mmol/L\n溶质总量："+u.fmt(na+nb)+" mmol；总体积：1 L\n渗透压差="+pi.toFixed(5)+" kPa；总压力差="+(P+hydro).toFixed(5)+" kPa\n驱动力="+drive.toFixed(6)+" kPa；净体积流率="+flux.toFixed(8)+" L/s（"+arrow+"）\n理论平衡 B 体积="+eq.toFixed(6)+" L；平衡浓度 A/B="+(na/(1-eq)).toFixed(5)+"/"+(nb/eq).toFixed(5)+" mmol/L"+(K===0?"\n膜不透水：当前体积不会向理论平衡演化。":"");
 });
}
osmose(dv);
