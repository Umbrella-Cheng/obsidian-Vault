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
function mixture(dv){
 const u=ui(dv,"三元混合气体的组成反推","整数近似摩尔质量 N₂O=44、H₂=2、N₂=28（g/mol）。");
 const z=u.slider("N₂ 摩尔分数",0,1,.01,.3),r=u.slider("剩余气体中 N₂O 的比例",0,1,.01,.6),m=u.slider("目标平均摩尔质量（g/mol）",2,44,.5,28),follow=u.slider("沿目标等值线取点（0关闭，1开启）",0,1,1,0),s=u.slider("沿线位置",0,1,.01,.5);
 u.bind(()=>{
 const M=m.read(),Ms=[44,2,28],vertices=[[62,242],[298,242],[180,242-118*Math.sqrt(3)]],ends=[];
 function add(w){if(!ends.some(a=>a.every((v,i)=>Math.abs(v-w[i])<1e-9)))ends.push(w);}
 for(let i=0;i<3;i++)if(M===Ms[i]){const w=[0,0,0];w[i]=1;add(w);}
 for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)if(M>Math.min(Ms[i],Ms[j])&&M<Math.max(Ms[i],Ms[j])){const f=(M-Ms[j])/(Ms[i]-Ms[j]),w=[0,0,0];w[i]=f;w[j]=1-f;add(w);}
 const on=follow.read()===1;z.input.disabled=on;r.input.disabled=on;s.input.disabled=!on;let w=[(1-z.read())*r.read(),(1-z.read())*(1-r.read()),z.read()];if(on){const a=ends[0],b=ends[ends.length-1],v=s.read();w=a.map((x,i)=>(1-v)*x+v*b[i]);}
 const pos=w=>[w.reduce((sum,x,i)=>sum+x*vertices[i][0],0),w.reduce((sum,x,i)=>sum+x*vertices[i][1],0)];
 u.draw("polygon",{points:vertices.map(v=>v.join(",")).join(" "),fill:u.color.one,"fill-opacity":.04,stroke:u.color.axis});
 for(let i=0;i<3;i++)for(let j=1;j<5;j++){const p=[0,0,0],q=[0,0,0];p[i]=q[i]=j/5;p[(i+1)%3]=1-j/5;q[(i+2)%3]=1-j/5;u.line(...pos(p),...pos(q),u.color.grid);}
 u.text(180,25,"N₂（28）",u.color.axis,12,"middle");u.text(48,260,"N₂O（44）",u.color.axis,11,"middle");u.text(312,260,"H₂（2）",u.color.axis,11,"middle");const a=pos(ends[0]),b=pos(ends[ends.length-1]);u.line(...a,...b,u.color.two,3);u.point(...a,u.color.two,3);u.point(...b,u.color.two,3);u.point(...pos(w),u.color.one,6);
 const actual=w.reduce((sum,x,i)=>sum+x*Ms[i],0);u.text(180,285,"绿色：目标等值线；主题色：当前组成",u.color.axis,11,"middle");
 u.output.textContent="N₂O："+u.fmt(w[0]*100)+"%；H₂："+u.fmt(w[1]*100)+"%；N₂："+u.fmt(w[2]*100)+"%\n平均摩尔质量："+u.fmt(actual)+" g/mol；目标："+u.fmt(M)+" g/mol\n"+(Math.abs(actual-M)<1e-8?"当前组成满足目标条件":"当前组成偏离目标 "+u.fmt(actual-M)+" g/mol")+"\n"+(w.every(x=>x>1e-9)?"三种组分均存在":"边界组成：至少一种组分为零")+(M===28?"\n目标为28时，若 N₂O 与 H₂ 均存在且满足目标，其摩尔比为13:8。":"");
 });
}
mixture(dv);
