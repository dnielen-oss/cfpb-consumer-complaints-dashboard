globalThis.process||={env:{},platform:'browser',versions:{},argv:[],cwd:()=>'/'};
import{I as R,b as v,c as E,e as z,i as o,n as S,o as M,p as F,q as U,r as k,s as B,x as m,z as I}from"./chunk-7QTJCUBB.js";var Q=v(E());var Y=v(E());var t=v(z()),_=[{key:"monetary",label:"Money back",color:"#D48A00",text:"#fff"},{key:"fix",label:"A fix",color:"#F4CF86",text:o.text},{key:"no_relief",label:"No relief",color:"#E3E6EA",text:o.text}],L=7;function O(r){let a=_.map(i=>(r[`pct_${i.key}`]||0)*100),p=a.map(Math.floor),l=100-p.reduce((i,f)=>i+f,0);return a.map((i,f)=>[i-Math.floor(i),f]).sort((i,f)=>f[0]-i[0]).forEach(([,i])=>{l-- >0&&(p[i]+=1)}),p}var H=(r,a)=>`
.oh { position: relative; font-size: 13px; }
.oh-row { display: flex; align-items: flex-end; height: 54px; }
.oh-label { width: ${r}px; flex: none; padding: 0 12px 6px 0; box-sizing: border-box; text-align: right; color: ${o.text}; font-size: 14px; }
.oh-track { position: relative; flex: 1; height: 30px; }
.oh-bar { display: flex; height: 30px; border-radius: 4px; overflow: hidden; }
.oh-seg { height: 100%; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 650; white-space: nowrap; overflow: hidden; cursor: pointer; transition: opacity .15s; }
.oh-out { position: absolute; bottom: 32px; transform: translateX(-50%); font-size: 12px; font-weight: 700; color: #9A6300; white-space: nowrap; pointer-events: none; }
.oh-avg { position: absolute; top: -6px; bottom: -6px; width: 0; border-left: 2px dashed ${o.ref}; pointer-events: none; }
.oh-right { width: ${a}px; flex: none; padding: 0 0 6px 12px; box-sizing: border-box; font-size: 13px; color: ${o.text}; white-space: nowrap; }
.oh-legend { display: flex; gap: 18px; margin: 10px 0 0 ${r}px; font-size: 13px; color: ${o.sub}; flex-wrap: wrap; align-items: center; }
.oh-sw { display: inline-block; width: 12px; height: 12px; border-radius: 2px; margin-right: 6px; vertical-align: middle; }
.oh-dash { display: inline-block; width: 18px; border-top: 2px dashed ${o.ref}; margin-right: 6px; vertical-align: middle; }
.oh-card { position: absolute; z-index: 5; background: #fff; border: 1px solid ${o.border}; border-radius: 8px; box-shadow: 0 4px 14px rgba(11,37,69,.15);
  padding: 10px 12px; font-size: 13px; line-height: 1.5; pointer-events: none; width: 260px; }
.oh-card b { font-size: 14px; }
.oh-card .muted { color: ${o.sub}; }
`;function P({bars:r,avg:a,avgLabel:p,right:l,labelWidth:i=170,rightWidth:f=0}){let[n,C]=(0,Y.useState)(null),u=n&&r[n.bar],g=n&&_[n.part];return(0,t.jsxs)(t.Fragment,{children:[(0,t.jsx)("style",{children:H(i,l?f:0)}),(0,t.jsxs)("div",{className:"oh",onMouseLeave:()=>C(null),children:[r.map(({name:b,row:y},w)=>{let c=O(y),A=c.map((h,s)=>c.slice(0,s).reduce((x,d)=>x+d,0));return(0,t.jsxs)("div",{className:"oh-row",children:[(0,t.jsx)("div",{className:"oh-label",children:b}),(0,t.jsxs)("div",{className:"oh-track",children:[(0,t.jsx)("div",{className:"oh-bar",children:_.map((h,s)=>c[s]>0&&(0,t.jsx)("div",{className:"oh-seg",style:{width:`${c[s]}%`,background:h.color,color:h.text,opacity:n&&!(n.bar===w&&n.part===s)?.5:1},onMouseEnter:x=>C({bar:w,part:s,top:x.currentTarget.closest(".oh-row").offsetTop+58,left:i+x.currentTarget.offsetLeft}),children:c[s]>=L?c[s]:""},h.key))}),_.map((h,s)=>c[s]>0&&c[s]<L&&(0,t.jsx)("div",{className:"oh-out",style:{left:`${A[s]+c[s]/2}%`},children:c[s]},h.key)),a!=null&&(0,t.jsx)("div",{className:"oh-avg",style:{left:`${a*100}%`}})]}),l&&(0,t.jsx)("div",{className:"oh-right",children:l(y,c)})]},b)}),(0,t.jsxs)("div",{className:"oh-legend",children:[_.map(b=>(0,t.jsxs)("span",{children:[(0,t.jsx)("span",{className:"oh-sw",style:{background:b.color}}),b.label]},b.key)),a!=null&&(0,t.jsxs)("span",{children:[(0,t.jsx)("span",{className:"oh-dash"}),p]})]}),n&&(0,t.jsxs)("div",{className:"oh-card",style:{top:n.top,left:Math.min(n.left,760)},children:[(0,t.jsx)("b",{children:u.name})," \xB7 ",g.label,(0,t.jsx)("br",{}),(0,t.jsx)("b",{children:O(u.row)[n.part]})," out of 100 (",B(u.row[`pct_${g.key}`]),")",(0,t.jsx)("br",{}),(0,t.jsxs)("span",{className:"muted",children:[k(u.row[`${g.key}_count`])," of ",k(u.row.finished_count)," finished complaints"]})]})]})]})}var e=v(z()),T=100,J=M(["Checking or savings account","Credit card","Credit reporting or other personal consumer reports","Debt collection","Debt or credit management","Money transfer, virtual currency, or money service","Mortgage","Payday loan, title loan, personal loan, or advance loan","Prepaid card","Student loan","Vehicle loan or lease"],"All products"),W=M(["62 or older","Neither","Servicemember, veteran or military family"],"Optional");function N(r){return r==null||isNaN(r)?"\u2013":r>0&&r<.005?"<1%":r<1&&r>=.995?">99%":Math.round(r*100)+"%"}var G=`
.sf-answer { background: #fff; border: 1px solid ${o.border}; border-radius: 12px; padding: 26px 28px; }
.sf-big { display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap; }
.sf-big .num { font-size: 64px; font-weight: 800; line-height: 1; font-variant-numeric: tabular-nums; }
.sf-big .txt { font-size: 22px; color: ${o.text}; }
.sf-fix { font-size: 16px; color: ${o.sub}; margin-top: 8px; }
.sf-box { background: #fff; border: 1px solid ${o.border}; border-left: 6px solid ${o.neutral}; border-radius: 10px; padding: 16px 22px; }
.sf-box.good { border-left-color: #1B7F5B; }
.sf-box.low { border-left-color: ${o.accent}; }
.sf-box.none { border-left-color: #C9A227; }
.sf-box h2 { font-size: 30px; font-weight: 800; margin: 0 0 6px; color: ${o.text}; }
.sf-box.good h2 { color: #146C4C; }
.sf-box p { margin: 0; font-size: 18px; color: ${o.text}; }
.sf-box p .avg { color: ${o.sub}; }
.sf-chart .sub { margin: -4px 0 10px; font-size: 13px; color: ${o.sub}; }
.sf-verdict { font-size: 44px; font-weight: 800; line-height: 1.1; margin: 0 0 12px; }
.sf-verdict.good { color: #146C4C; }
.sf-verdict.low { color: ${o.text}; }
.sf-verdict.none { color: #7A5300; font-size: 34px; }
.sf-line { font-size: 22px; color: ${o.text}; }
.sf-line b { font-size: 26px; }
.sf-line .avg { color: ${o.sub}; }
.sf-chart { background: #fff; border: 1px solid ${o.border}; border-radius: 10px; padding: 16px 22px 18px; }
.sf-chart h3 { margin: 0 0 8px; font-size: 16px; font-weight: 700; }
.sf-label { display: inline-block; margin-top: 16px; font-size: 18px; font-weight: 700; padding: 6px 14px; border-radius: 999px; }
.sf-label.good { background: #E3F3EB; color: #146C4C; }
.sf-label.low { background: #EEF0F3; color: ${o.text}; }
.sf-label.none { background: #FFF4DC; color: #7A5300; }
.sf-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
.sf-tile { background: #fff; border: 1px solid ${o.border}; border-radius: 10px; padding: 16px 18px; }
.sf-tile .v { font-size: 30px; font-weight: 750; font-variant-numeric: tabular-nums; }
.sf-tile .l { font-size: 14px; color: ${o.sub}; margin-top: 2px; }
.sf-tip { background: #F1F7F4; border: 1px solid #CFE6DA; border-radius: 10px; padding: 12px 16px; font-size: 15px; }
.sf-rel { font-size: 14px; color: ${o.sub}; }
.sf-rel button { all: unset; cursor: pointer; color: ${o.navy}; text-decoration: underline; font-weight: 600; }
.sf-dim { opacity: .5; }
`;function V({rows:r}){let a=f=>r.find(n=>n.channel_group===f),p=a("Digital (Web/App)"),l=a("Phone & Mail");if(!p||!l||p.finished_count<T||l.finished_count<T)return null;let i=p.pct_relief-l.pct_relief;return Math.abs(i)<.05?null:i>0?(0,e.jsxs)("div",{className:"sf-tip",children:[(0,e.jsx)("b",{children:"Tip:"})," file online. ",N(p.pct_relief)," got relief online, ",N(l.pct_relief)," by phone or mail."]}):(0,e.jsxs)("div",{className:"sf-tip",children:[(0,e.jsx)("b",{children:"Tip:"})," file by phone or mail. ",N(l.pct_relief)," got relief that way, ",N(p.pct_relief)," online."]})}function D({givens:r}){let a=m("odds",r),p=m("all_complaints",r),l=m("by_category",r),i=m("by_channel",r),f=m("reliability",r),n=m("advice_label",r),C=S(),u=a.rows[0]||{},g=p.rows[0]||{},b=f.rows[0]||{},y=u.finished_count||0,w=y>=T,c=U("PRODUCT").length>0,A=(n.rows[0]||{}).advice_file_share,h=a.ready&&!a.loading&&n.ready&&!n.loading&&p.ready,s=d=>{let $=O(d);return $[0]+$[1]},x=null;if(c&&!h)x=(0,e.jsx)("section",{className:"sf-box",children:(0,e.jsx)("p",{children:"Loading\u2026"})});else if(c&&!w)x=(0,e.jsxs)("section",{className:"sf-box none",children:[(0,e.jsx)("h2",{children:"Not enough similar complaints"}),(0,e.jsxs)("p",{children:["Only ",k(y)," like yours since January 2025."]})]});else if(c){let d=A>=.5;x=(0,e.jsxs)("section",{className:"sf-box "+(d?"good":"low"),"aria-live":"polite",children:[(0,e.jsx)("h2",{children:d?"Better odds than most":"Lower odds, still free to try"}),(0,e.jsxs)("p",{children:[(0,e.jsxs)("b",{children:[s(u)," of 100"]})," people like you got relief ",(0,e.jsxs)("span",{className:"avg",children:["(average: ",s(g),")"]})]})]})}return(0,e.jsxs)(F,{current:"advice",title:"Should I file a complaint?",menus:["PRODUCT","ISSUE","COMPANY","ABOUT_YOU"],intro:"Pick your product and issue above to see what happened to people like you.",sortedMenus:{ISSUE:"All issues",COMPANY:"All companies"},labels:{PRODUCT:"Product",ABOUT_YOU:"About you"},fixedMenus:{PRODUCT:J,ABOUT_YOU:W},footer:(0,e.jsxs)(e.Fragment,{children:["Data: ",(0,e.jsx)("a",{href:"https://www.consumerfinance.gov/data-research/consumer-complaints/",target:"_blank",rel:"noreferrer",children:"CFPB Consumer Complaint Database"}),", January 2025 \u2013 October 2026."]}),children:[(0,e.jsx)("style",{children:G}),(0,e.jsx)(I,{error:a.error||l.error}),c?(0,e.jsxs)(e.Fragment,{children:[x,w&&h&&(0,e.jsxs)("section",{className:"sf-chart"+(a.loading?" cf-loading":""),children:[(0,e.jsx)("h3",{children:"Out of 100 people like you"}),(0,e.jsxs)("p",{className:"sub",children:["Based on ",k(y)," similar complaints, Jan 2025 \u2013 Oct 2026"]}),(0,e.jsx)(P,{bars:[{name:"Like you",row:u},{name:"All complaints",row:g}],labelWidth:140})]})]}):(0,e.jsxs)("section",{className:"sf-chart"+(l.loading?" cf-loading":""),children:[(0,e.jsx)("h3",{children:"Relief by product"}),l.rows.length>0&&p.ready?(0,e.jsx)(P,{bars:l.rows.filter(d=>d.finished_count>0).map(d=>({name:d.product_group,row:d})),avg:g.pct_relief,avgLabel:"Average relief rate",labelWidth:190,rightWidth:150,right:(d,$)=>(0,e.jsxs)(e.Fragment,{children:[(0,e.jsx)("b",{children:$[0]+$[1]})," of 100 got relief"]})}):(0,e.jsx)("p",{className:"sub",children:"Loading\u2026"})]}),w&&(0,e.jsx)(V,{rows:i.rows}),(0,e.jsxs)("p",{className:"sf-rel",children:["Our advice was right ",N(b.advice_file_precision)," of the time when it said \u201Cbetter odds\u201D (guessing: ",N(b.eval_relief_rate),")."," ",(0,e.jsx)("button",{onClick:()=>C("evaluation"),children:"How we chose this advice"})]})]})}R(D);
