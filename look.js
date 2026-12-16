// ===== Look "Notte da stadio" (dic 2026) =====
// Solo grafica, nessuna funzione cambia. Caricato per ultimo, così si appoggia sopra gli stili esistenti.
// - intestazione dello stesso colore dello sfondo, senza stacco: il contenuto sfuma sotto di lei (Manu non vuole l'alone colorato)
// - barra in basso fissa com'era (scelta di Manu, 16 dic 2026)
// - titoli condensati in corsivo, da tabellone; carte giocatore lucide con riflesso; scheda Prossima partita con trama e bagliore
// - funziona con tema scuro, chiaro e colori squadra; computer e tablet larghi tengono la barra laterale
(function(){const st=document.createElement('style');st.id='look';st.textContent=`
:root{--glow:var(--bg);--line:color-mix(in srgb,var(--tx) 9%,transparent);--sf2:color-mix(in srgb,var(--tx) 3%,var(--sf));--sh:0 10px 28px -18px rgba(0,0,0,.55)}
html[style*="color-scheme: light"]{--sh:0 8px 24px -16px rgba(15,23,42,.28)}

/* --- sfondo: alone del colore squadra che parte dall'intestazione e sfuma scorrendo --- */
.view,html.rv-push #app>.view,.rv-snap>.view{background:linear-gradient(180deg,var(--glow) 0,var(--bg) 420px) no-repeat,var(--bg);background-attachment:scroll}
.bar{position:relative;z-index:4;background:var(--glow);border-bottom:0;box-shadow:none}
/* sotto l'intestazione il contenuto sfuma invece di essere tagliato di netto */
.bar::after{content:"";position:absolute;left:0;right:0;top:100%;height:22px;background:linear-gradient(180deg,var(--glow),color-mix(in srgb,var(--glow) 0%,transparent));pointer-events:none}
.bar .tn{font:italic 800 23px/1 var(--num);letter-spacing:.01em;text-transform:uppercase}
.bar:not(.mbar) .crest{border-radius:50%;padding:2px;background:#fff;box-shadow:0 0 0 2px var(--acf),0 4px 14px -4px color-mix(in srgb,var(--acf) 70%,transparent)}
.bar:not(.mbar) .ib{background:color-mix(in srgb,var(--tx) 6%,transparent);border-color:transparent}
/* matita: spenta come gli altri tasti ma ben leggibile, accesa piena nel giallo di Modifica (prima restava scura su fondo scuro) */
.bar:not(.mbar) .ib.edt{color:var(--tx)}
.bar:not(.mbar) .ib.edt.on{background:var(--hl,#f5b81c);border-color:var(--hl,#f5b81c);color:var(--hlx,#14171f);box-shadow:0 0 0 3px color-mix(in srgb,var(--hl,#f5b81c) 28%,transparent)}
.mbar{background:var(--glow)}
.mtabs{border-top:1px solid var(--line)}
.mtabs .on{box-shadow:inset 0 -3px 0 var(--acf)}
.mscore .sc2{font-style:italic;text-shadow:0 0 28px color-mix(in srgb,var(--acf) 55%,transparent)}
.mscore .tm .crest{border-radius:50%}

/* --- titoli da tabellone --- */
h1{font:italic 800 38px/.95 var(--num);letter-spacing:.005em}
h2{font-style:italic;letter-spacing:.04em;display:flex;align-items:center;gap:8px}
h2::before{content:"";flex:none;width:5px;height:16px;border-radius:2px;background:var(--acf);transform:skewX(-14deg)}
.tool h2::before{height:14px}

/* --- schede --- */
.card,.hero2{background:linear-gradient(180deg,var(--sf2),var(--sf));border-color:var(--line);border-radius:20px;box-shadow:var(--sh)}
:root:root:root .card{box-shadow:var(--sh)}
.add .card{box-shadow:none;background:none}
.card:has(>.fut){box-shadow:none!important;background:none}
.tl,.rv-tiles>*{background:linear-gradient(180deg,color-mix(in srgb,var(--tx) 5%,var(--sf)),var(--sf));border-color:var(--line)}

/* --- pulsanti --- */
button.p{background:linear-gradient(180deg,color-mix(in srgb,var(--acf) 88%,#fff),var(--acf) 55%,color-mix(in srgb,var(--acf) 82%,#000));box-shadow:0 8px 20px -10px color-mix(in srgb,var(--acf) 85%,transparent),inset 0 1px 0 rgba(255,255,255,.25)}
.seg{border-radius:14px;background:color-mix(in srgb,var(--tx) 7%,var(--bg))}
.seg .on{background:var(--acf);color:var(--on);box-shadow:0 4px 12px -6px color-mix(in srgb,var(--acf) 90%,transparent)}
.chip{border-color:var(--line);background:var(--sf2)}

/* --- Prossima partita: trama a righe, riflesso e bagliore nel colore squadra --- */
.nxt,.rn-hero{background:
  linear-gradient(160deg,rgba(255,255,255,.22),rgba(255,255,255,0) 42%),
  repeating-linear-gradient(120deg,rgba(255,255,255,.045) 0 14px,transparent 14px 28px),
  linear-gradient(180deg,var(--acf),color-mix(in srgb,var(--acf) 72%,#000));
  box-shadow:0 22px 40px -22px color-mix(in srgb,var(--acf) 90%,transparent),inset 0 1px 0 rgba(255,255,255,.3)}
.rn-time,.rn-x{font-style:italic}
.rn-lg{box-shadow:0 0 0 3px color-mix(in srgb,var(--on) 22%,transparent)}

/* --- carte giocatore: lucide, con trama e riflesso; le oro hanno un lampo che passa ogni tanto --- */
.fut{background:
  linear-gradient(155deg,rgba(255,255,255,.3) 0,rgba(255,255,255,0) 36%),
  repeating-linear-gradient(135deg,rgba(255,255,255,.05) 0 2px,transparent 2px 9px),
  radial-gradient(120% 70% at 50% 0,color-mix(in srgb,var(--acf) 80%,#fff),transparent 70%),
  linear-gradient(180deg,var(--acf),color-mix(in srgb,var(--acf) 76%,#000));
  box-shadow:0 16px 30px -18px color-mix(in srgb,var(--acf) 95%,transparent),inset 0 1px 0 rgba(255,255,255,.35)}
.fut.staff{background:
  linear-gradient(155deg,rgba(255,255,255,.2) 0,rgba(255,255,255,0) 36%),
  repeating-linear-gradient(135deg,rgba(255,255,255,.04) 0 2px,transparent 2px 9px),
  linear-gradient(160deg,color-mix(in srgb,var(--acf) 62%,#000),color-mix(in srgb,var(--acf) 30%,#000))}
.fut .ov{font-style:italic;text-shadow:0 2px 10px rgba(0,0,0,.18)}
.fut .nk{font-style:italic}
.fut .ph{box-shadow:0 8px 18px -8px rgba(0,0,0,.45)}
.fut.t-g,.fut.t-x{border-color:#ffd54a;box-shadow:0 0 0 1px rgba(255,213,74,.55),0 16px 34px -16px rgba(255,200,40,.75),inset 0 1px 0 rgba(255,255,255,.4)}
.fut.t-g::after,.fut.t-x::after{content:"";position:absolute;top:-20%;bottom:-20%;left:-60%;width:40%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.38),transparent);transform:skewX(-18deg);pointer-events:none;animation:lkshine 5.5s ease-in-out infinite}
.fut.t-x::after{animation-duration:3.8s}
@keyframes lkshine{0%,62%{left:-60%}100%{left:130%}}

/* --- partite --- */
.mlist .crest.sm,.crest.sm{border-radius:50%}
.rs .sp{font-style:italic;border-radius:9px}
.db b{font-style:italic}
.big b{font-style:italic}
.fmx{box-shadow:inset 0 1px 0 rgba(255,255,255,.2)}
.fmx b{font-style:italic}

/* --- scheda Io --- */
.ioband{background:
  linear-gradient(160deg,rgba(255,255,255,.2),rgba(255,255,255,0) 42%),
  repeating-linear-gradient(120deg,rgba(255,255,255,.045) 0 14px,transparent 14px 28px),
  linear-gradient(180deg,var(--acf),color-mix(in srgb,var(--acf) 72%,#000));
  box-shadow:0 22px 40px -22px color-mix(in srgb,var(--acf) 90%,transparent)}
.ioid b,.ioov b{font-style:italic}


/* --- schede dal basso e finestre --- */
.pm{border-top:1px solid var(--line)}

@media (prefers-reduced-motion:reduce){.fut.t-g::after,.fut.t-x::after{animation:none;display:none}}
`;document.head.append(st)})();
