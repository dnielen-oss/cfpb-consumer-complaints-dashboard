globalThis.process||={env:{},platform:'browser',versions:{},argv:[],cwd:()=>'/'};
import{L as N,b as m,c as k,e as w,i}from"./chunk-5OWDBZAF.js";var v=m(k());var t=m(w()),S=`
.rb { position: relative; font-size: 13px; }
.rb-row { display: flex; align-items: center; cursor: pointer; }
.rb-label { flex: none; text-align: right; padding-right: 10px; box-sizing: border-box; color: ${i.text}; line-height: 1.2;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rb-plot { position: relative; flex: 1; height: 100%; }
.rb-grid { position: absolute; top: 0; bottom: 0; width: 1px; background: ${i.grid}; }
.rb-bar { position: absolute; left: 0; border-radius: 0 4px 4px 0; transition: opacity .15s; }
.rb-val { position: absolute; font-weight: 600; color: ${i.text}; white-space: nowrap; transform: translateY(-50%); top: 50%; pointer-events: none; }
.rb-ref { position: absolute; top: 0; bottom: 0; width: 0; border-left: 2px dashed ${i.ref}; pointer-events: none; }
.rb-axis { position: relative; height: 18px; color: ${i.sub}; font-size: 11px; margin-top: 4px; }
.rb-axis span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
.rb-title { text-align: center; color: ${i.sub}; font-size: 11px; }
.rb-reflabel { margin-top: 6px; font-size: 12px; color: ${i.sub}; display: flex; align-items: center; gap: 6px; }
.rb-reflabel i { display: inline-block; width: 18px; border-top: 2px dashed ${i.ref}; }
`;function R({rows:l,max:f,ticks:n=[],tickFormat:u=a=>a,axisTitle:b,refValue:s,refLabel:o,labelWidth:x=170,rowHeight:h=40,barHeight:g=24,valueSize:$=13}){let a=(0,v.useRef)(null),[r,y]=(0,v.useState)(null),M=f||Math.max(1e-9,...l.map(e=>e.value||0))*1.15,p=e=>`${Math.max(0,Math.min(1,(e||0)/M))*100}%`,z=e=>c=>{let d=a.current.getBoundingClientRect();y({i:e,x:c.clientX-d.left,y:c.clientY-d.top})};return(0,t.jsxs)("div",{className:"rb",ref:a,onMouseLeave:()=>y(null),children:[(0,t.jsx)("style",{children:S}),l.map((e,c)=>(0,t.jsxs)("div",{className:"rb-row",style:{height:h},onMouseMove:z(c),children:[(0,t.jsx)("div",{className:"rb-label",style:{width:x,fontSize:h<24?11:13},title:e.label,children:e.label}),(0,t.jsxs)("div",{className:"rb-plot",children:[n.map(d=>(0,t.jsx)("div",{className:"rb-grid",style:{left:p(d)}},d)),(0,t.jsx)("div",{className:"rb-bar",style:{top:(h-g)/2,height:g,width:`max(2px, ${p(e.value)})`,background:e.color||i.neutral,opacity:r&&r.i!==c?.4:1}}),e.valueLabel&&(0,t.jsx)("div",{className:"rb-val",style:{left:`calc(${p(e.value)} + 6px)`,fontSize:$},children:e.valueLabel}),s!=null&&(0,t.jsx)("div",{className:"rb-ref",style:{left:p(s)}})]})]},e.key)),n.length>0&&(0,t.jsxs)("div",{style:{marginLeft:x},children:[(0,t.jsx)("div",{className:"rb-axis",children:n.map(e=>(0,t.jsx)("span",{style:{left:p(e)},children:u(e)},e))}),b&&(0,t.jsx)("div",{className:"rb-title",children:b})]}),s!=null&&o&&(0,t.jsxs)("div",{className:"rb-reflabel",style:{marginLeft:x},children:[(0,t.jsx)("i",{}),o]}),r&&l[r.i]&&(0,t.jsx)(N,{lines:l[r.i].card,x:r.x,y:r.y,width:a.current?a.current.clientWidth:1e3,height:a.current?a.current.clientHeight:1e4})]})}function B(l,f=5){if(!(l>0))return[0];let n=l/f,u=Math.pow(10,Math.floor(Math.log10(n))),b=[1,2,2.5,5,10].map(o=>o*u).find(o=>o>=n),s=[];for(let o=0;o<=l+1e-9;o+=b)s.push(Math.round(o*1e9)/1e9);return s}export{R as a,B as b};
