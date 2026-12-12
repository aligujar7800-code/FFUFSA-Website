(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,92619,e=>{"use strict";
var t=e.i(43476),r=e.i(71645),o=e.i(31462);
const CSS_TEXT=`
.ffufsa-pd-page{min-height:100vh;background:#040508;color:#f4f4f4;padding:140px 24px 120px;position:relative;z-index:2;font-family:var(--font-neuehaas,system-ui,-apple-system,sans-serif);}
.ffufsa-pd-wrap{max-width:1280px;margin:0 auto;}
.ffufsa-pd-topbar{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-bottom:28px;border-bottom:1px solid #2F323B;margin-bottom:44px;}
.ffufsa-pd-back{display:inline-flex;align-items:center;gap:10px;color:#d8d8d8;text-decoration:none;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;padding:10px 18px;border:1px solid #2F323B;border-radius:999px;transition:border-color .25s,color .25s,background .25s;}
.ffufsa-pd-back:hover{border-color:#f4f4f4;color:#ffffff;background:rgba(255,255,255,0.06);}
.ffufsa-pd-year{font-size:13px;letter-spacing:0.12em;text-transform:uppercase;color:#9aa0ad;border:1px solid #2F323B;padding:8px 16px;border-radius:999px;}
.ffufsa-pd-hero{display:grid;grid-template-columns:1.25fr 0.75fr;gap:36px;align-items:end;margin-bottom:48px;}
.ffufsa-pd-title{font-size:clamp(2.4rem,5.5vw,4.75rem);line-height:1.02;letter-spacing:-0.03em;margin:0 0 18px;color:#ffffff;font-weight:500;}
.ffufsa-pd-subtitle{font-size:clamp(1.05rem,1.6vw,1.35rem);line-height:1.5;color:#b8bec9;margin:0;max-width:680px;}
.ffufsa-pd-meta{display:flex;flex-direction:column;align-items:flex-end;gap:20px;}
.ffufsa-pd-cats{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;}
.ffufsa-pd-cat{font-size:12px;letter-spacing:0.05em;text-transform:uppercase;color:#d8d8d8;background:rgba(255,255,255,0.05);border:1px solid #2F323B;padding:6px 14px;border-radius:999px;}
.ffufsa-pd-cta{display:inline-flex;align-items:center;gap:10px;background:#ffffff;color:#040508;text-decoration:none;font-size:13px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;padding:13px 24px;border-radius:999px;transition:transform .2s,background .2s;}
.ffufsa-pd-cta:hover{transform:translateY(-2px);background:#e6e8ee;}
.ffufsa-pd-showcase{width:100%;border:1px solid #2F323B;border-radius:16px;overflow:hidden;background:#0b0d14;margin-bottom:64px;}
.ffufsa-pd-showcase img{display:block;width:100%;height:auto;max-height:760px;object-fit:cover;}
.ffufsa-pd-case{display:grid;grid-template-columns:280px 1fr;gap:40px;padding:48px 0;border-top:1px solid #2F323B;border-bottom:1px solid #2F323B;margin-bottom:56px;}
.ffufsa-pd-tabs{display:flex;flex-direction:column;gap:10px;}
.ffufsa-pd-tab{text-align:left;background:transparent;border:1px solid #2F323B;color:#9aa0ad;padding:14px 18px;border-radius:10px;cursor:pointer;font-size:14px;letter-spacing:0.04em;text-transform:uppercase;transition:all .2s;}
.ffufsa-pd-tab:hover{border-color:#646a78;color:#ffffff;}
.ffufsa-pd-tab.is-active{background:#ffffff;color:#040508;border-color:#ffffff;font-weight:600;}
.ffufsa-pd-panel{background:rgba(255,255,255,0.025);border:1px solid #2F323B;border-radius:14px;padding:32px;min-height:200px;}
.ffufsa-pd-panel-heading{font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#8e95a5;margin:0 0 16px;}
.ffufsa-pd-panel-body{font-size:1.125rem;line-height:1.72;color:#e5e7eb;}
.ffufsa-pd-panel-body p{margin:0;}
.ffufsa-pd-panel-body ul{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:12px;}
.ffufsa-pd-panel-body li{line-height:1.6;}
.ffufsa-pd-gallery{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;margin-bottom:64px;}
.ffufsa-pd-gallery-item{border:1px solid #2F323B;border-radius:14px;overflow:hidden;background:#0b0d14;}
.ffufsa-pd-gallery-item.is-single{grid-column:1 / -1;}
.ffufsa-pd-gallery-item img{display:block;width:100%;height:auto;object-fit:cover;}
.ffufsa-pd-nav{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;}
.ffufsa-pd-nav-card{display:flex;align-items:center;gap:18px;padding:20px;border:1px solid #2F323B;border-radius:14px;text-decoration:none;color:#f4f4f4;background:rgba(255,255,255,0.02);transition:border-color .25s,background .25s;}
.ffufsa-pd-nav-card:hover{border-color:#f4f4f4;background:rgba(255,255,255,0.06);}
.ffufsa-pd-nav-card.is-next{justify-content:flex-end;text-align:right;}
.ffufsa-pd-nav-thumb{width:96px;height:66px;border-radius:8px;object-fit:cover;flex-shrink:0;border:1px solid #2F323B;}
.ffufsa-pd-nav-label{display:block;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#8e95a5;margin-bottom:6px;}
.ffufsa-pd-nav-title{display:block;font-size:1.15rem;font-weight:500;color:#ffffff;}
.ffufsa-pd-empty{max-width:640px;margin:80px auto;text-align:center;padding:48px 24px;border:1px solid #2F323B;border-radius:16px;}
@media (max-width:900px){
  .ffufsa-pd-page{padding:110px 16px 80px;}
  .ffufsa-pd-hero{grid-template-columns:1fr;gap:24px;}
  .ffufsa-pd-meta{align-items:flex-start;}
  .ffufsa-pd-cats{justify-content:flex-start;}
  .ffufsa-pd-case{grid-template-columns:1fr;gap:24px;}
  .ffufsa-pd-tabs{flex-direction:row;flex-wrap:wrap;}
  .ffufsa-pd-gallery{grid-template-columns:1fr;}
  .ffufsa-pd-nav{grid-template-columns:1fr;}
}
`;

function ProjectDetailPage({project,prevProject,nextProject}){
  const tabs=Array.isArray(project?.tabs)?project.tabs:[];
  const [activeTab,setActiveTab]=(0,r.useState)(tabs[0]?.id||"challenge");

  (0,r.useEffect)(()=>{
    window.scrollTo(0,0);
    setActiveTab(tabs[0]?.id||"challenge");
  },[project?.slug]);

  if(!project){
    return (0,t.jsxs)("div",{className:"ffufsa-pd-page",children:[
      (0,t.jsx)("style",{id:"ffufsa-pd-styles",children:CSS_TEXT}),
      (0,t.jsxs)("div",{className:"ffufsa-pd-empty",children:[
        (0,t.jsx)("h1",{className:"ffufsa-pd-title",style:{fontSize:"2rem"},children:"Project Not Found"}),
        (0,t.jsx)("p",{className:"ffufsa-pd-subtitle",style:{margin:"0 auto 24px"},children:"The requested project details could not be located."}),
        (0,t.jsx)(o.TransitionLink,{href:"/work",transitionLabel:"Work",className:"ffufsa-pd-back",children:"← Back to Work"})
      ]})
    ]});
  }

  const currentTab=tabs.find(item=>item.id===activeTab)||tabs[0]||null;
  const extraMedia=Array.isArray(project.content)?project.content.filter(item=>item&&item.image&&item.image!==project.image):[];
  const cats=Array.isArray(project.category)?project.category:[];

  return (0,t.jsxs)("div",{className:"ffufsa-pd-page",children:[
    (0,t.jsx)("style",{id:"ffufsa-pd-styles",children:CSS_TEXT}),
    (0,t.jsxs)("div",{className:"ffufsa-pd-wrap",children:[
      (0,t.jsxs)("div",{className:"ffufsa-pd-topbar",children:[
        (0,t.jsx)(o.TransitionLink,{href:"/work",transitionLabel:"Work",className:"ffufsa-pd-back",children:"← Back to Work"}),
        project.year?(0,t.jsx)("span",{className:"ffufsa-pd-year",children:project.year}):null
      ]}),
      (0,t.jsxs)("div",{className:"ffufsa-pd-hero",children:[
        (0,t.jsxs)("div",{children:[
          (0,t.jsx)("h1",{className:"ffufsa-pd-title",children:project.title}),
          project.subTitle?(0,t.jsx)("p",{className:"ffufsa-pd-subtitle",children:project.subTitle}):null
        ]}),
        (0,t.jsxs)("div",{className:"ffufsa-pd-meta",children:[
          cats.length>0?(0,t.jsx)("div",{className:"ffufsa-pd-cats",children:cats.map((c,idx)=>(0,t.jsx)("span",{className:"ffufsa-pd-cat",children:c},idx))}):null,
          project.buttonUrl?(0,t.jsxs)("a",{href:project.buttonUrl,target:"_blank",rel:"noopener noreferrer",className:"ffufsa-pd-cta",children:[
            project.buttonText||"View Live",
            (0,t.jsx)("span",{"aria-hidden":"true",children:"↗"})
          ]}):null
        ]})
      ]}),
      project.image?(0,t.jsx)("div",{className:"ffufsa-pd-showcase",children:
        (0,t.jsx)("img",{src:project.image,alt:project.title})
      }):null,
      tabs.length>0?(0,t.jsxs)("div",{className:"ffufsa-pd-case",children:[
        (0,t.jsx)("div",{className:"ffufsa-pd-tabs",role:"tablist",children:tabs.map(tab=>(0,t.jsx)("button",{
          type:"button",
          role:"tab",
          "aria-selected":currentTab?.id===tab.id,
          className:`ffufsa-pd-tab${currentTab?.id===tab.id?" is-active":""}`,
          onClick:()=>setActiveTab(tab.id),
          children:tab.label
        },tab.id))}),
        currentTab?(0,t.jsxs)("div",{className:"ffufsa-pd-panel",role:"tabpanel",children:[
          (0,t.jsx)("p",{className:"ffufsa-pd-panel-heading",children:currentTab.label}),
          typeof currentTab.content==="string"&&currentTab.content.includes("<")
            ?(0,t.jsx)("div",{className:"ffufsa-pd-panel-body",dangerouslySetInnerHTML:{__html:currentTab.content}})
            :(0,t.jsx)("div",{className:"ffufsa-pd-panel-body",children:(0,t.jsx)("p",{children:currentTab.content})})
        ]}):null
      ]}):null,
      extraMedia.length>0?(0,t.jsx)("div",{className:"ffufsa-pd-gallery",children:extraMedia.map((item,idx)=>(0,t.jsx)("div",{
        className:`ffufsa-pd-gallery-item${"grid"===item.layout?"":" is-single"}`,
        children:(0,t.jsx)("img",{
          src:item.image,
          alt:`${project.title} preview ${idx+1}`,
          loading:"lazy",
          onError:ev=>{
            const box=ev.currentTarget.parentElement;
            if(box)box.style.display="none";
          }
        })
      },item.image||idx))}):null,
      (prevProject||nextProject)?(0,t.jsxs)("div",{className:"ffufsa-pd-nav",children:[
        prevProject?(0,t.jsxs)(o.TransitionLink,{href:`/work/${prevProject.slug}`,transitionLabel:prevProject.title,className:"ffufsa-pd-nav-card",children:[
          prevProject.image?(0,t.jsx)("img",{src:prevProject.image,alt:prevProject.title,className:"ffufsa-pd-nav-thumb"}):null,
          (0,t.jsxs)("div",{children:[
            (0,t.jsx)("span",{className:"ffufsa-pd-nav-label",children:"← Previous Project"}),
            (0,t.jsx)("span",{className:"ffufsa-pd-nav-title",children:prevProject.title})
          ]})
        ]}):(0,t.jsx)("div",{}),
        nextProject?(0,t.jsxs)(o.TransitionLink,{href:`/work/${nextProject.slug}`,transitionLabel:nextProject.title,className:"ffufsa-pd-nav-card is-next",children:[
          (0,t.jsxs)("div",{children:[
            (0,t.jsx)("span",{className:"ffufsa-pd-nav-label",children:"Next Project →"}),
            (0,t.jsx)("span",{className:"ffufsa-pd-nav-title",children:nextProject.title})
          ]}),
          nextProject.image?(0,t.jsx)("img",{src:nextProject.image,alt:nextProject.title,className:"ffufsa-pd-nav-thumb"}):null
        ]}):(0,t.jsx)("div",{})
      ]}):null
    ]})
  ]});
}
e.s(["default",()=>ProjectDetailPage]);
}]);
