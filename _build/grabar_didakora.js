// Graba el vídeo de la ficha de Didákora con la plantilla del porfolio (normas en CLAUDE.md). Sustituye al guion de grabar_ficha.js:
// desde el 21-11-2026 Didákora va en la raíz de su dominio, así que aquí se sirven juntas las dos webs (Didákora en «/» y el porfolio en «/__p/»).
// PW=<ruta a playwright> node _build/grabar_didakora.js <169|916> <carpeta de salida> [planos]   («planos»: solo una captura de cada cartel)
const { chromium } = require(process.env.PW), http = require("http"), fs = require("fs"), path = require("path");
const FMT = process.argv[2] === "916" ? "916" : "169", OUT = process.argv[3], PLANOS = process.argv[4] === "planos";
const [W, H] = FMT === "916" ? [1080, 1920] : [1280, 720];
const PORT = path.join(__dirname, ".."), DK = path.join(PORT, "..", "didakora");
const TIPO = { html: "text/html; charset=utf-8", css: "text/css", js: "text/javascript", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml", woff2: "font/woff2", json: "application/json", webm: "video/webm" };
const srv = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split("?")[0]); if (u.endsWith("/")) u += "index.html";
  const raiz = u.startsWith("/__p/") ? PORT : DK, f = path.join(raiz, u.replace(/^\/__p/, ""));
  if (!f.startsWith(raiz) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": TIPO[f.split(".").pop()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
}).listen(0, "127.0.0.1");
// la web sobre navy: lo que va suelto sobre el fondo, en claro
const CSS = "body{background:#061033!important}" +
  "main h2:not(.fb h2):not(.se-p h2):not(.se-x h2):not(.al-n h2):not(.bento h2):not(.fh h1),.mc-h,.lcount,#lcount,.sec-head p,.faq>p{color:#fff!important}" +
  ".sem-p p,.sem-p a,.sem-s h2,.sem-s p,.sem-l a,.sem-s i+*{color:#fff!important}.sem-s{border-color:rgba(159,179,255,.35)!important}.fin,.ft{display:none!important}.xa-f,.xa-f label,.xa .lab,.xa-n,.xa-n *,.cp-f label,.cp-f span,.cp-fr b,.cp-co,.cp-co b{color:#fff!important}.xa-n button{border-color:#fff!important}" +
  "#lcats [aria-pressed=true],.pg>.go .btn.solid,.mc-a .btn.solid{background:#9FB3FF!important;color:#061033!important;border-color:#9FB3FF!important}.mc-a .btn.line,.pg>.go .btn.line,.fq~*{border-color:#fff}.mc-a .btn.line,.pg .go .btn.line{color:#fff!important;border-color:#fff!important}.se-a{background:#1B2C6B!important}.co-gr>*:first-child{box-shadow:inset 0 0 0 1.5px #9FB3FF}.co-gr>*:first-child *{color:#fff}.fa *{border-color:inherit}";
(async () => {
  if (!srv.listening) await new Promise(r => srv.once("listening", r));
  const B = "http://127.0.0.1:"+ srv.address().port;
  const browser = await chromium.launch({ channel: "chrome" });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, colorScheme: "light", reducedMotion: "no-preference" });
  await ctx.route("**/agentation-local.js", r => r.abort()); await ctx.route("**/gc.zgo.at/**", r => r.abort());
  const page = await ctx.newPage(); page.on("pageerror", e => console.log("ERROR", e.message));
  await page.route("**/plantilla-video/proyectos.js*", async r => {  // textos del cierre al día aunque no se haya generado la web
    let t = fs.readFileSync(path.join(__dirname, "plantilla-video", "proyectos.js"), "utf8");
    await r.fulfill({ contentType: "text/javascript; charset=utf-8", body: t + `\n;(function(){var d=window.PROYECTOS.didakora;d.sub="150 herramientas digitales para docentes, revisadas a mano, con su ficha y su fecha.";d.afirmar=d.afirmar.map(function(a){return /13[56] fichas/.test(a[2])?[a[0],a[1],"Las 150 fichas están revisadas a mano y fechadas: noviembre de 2026."]:/datos de visitas/.test(a[2])?[a[0],a[1],"Medir cuánto se usa: el contador de visitas lleva pocos días."]:a})})();` });
  });
  await page.route("**/plantilla-video/?*", async r => {
    let t = fs.readFileSync(path.join(__dirname, "plantilla-video", "index.html"), "utf8").replace('src: "../../../didakora/"', 'src: "/"');
    await r.fulfill({ contentType: "text/html; charset=utf-8", body: t });
  });
  await page.goto(`${B}/__p/_build/plantilla-video/?f=${FMT}&p=didakora&grabar=1`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const el = await page.$("iframe"); const frame = await el.contentFrame(); await frame.waitForLoadState("load");
  await page.evaluate(css => { const i = document.querySelector("iframe"), f = () => { const s = i.contentDocument.createElement("style"); s.textContent = css; i.contentDocument.head.appendChild(s); }; i.addEventListener("load", f); f(); }, CSS);
  // Mi caja empieza con dos herramientas guardadas
  await frame.evaluate(() => { localStorage.setItem("dk-caja", JSON.stringify({ h: ["kahoot", "padlet", "kinovea"], s: ["predice-y-comprueba-fracciones"] })); });
  const wait = ms => page.waitForTimeout(ms); let np = 0, T0 = Date.now();
  const sc = (s, ms, a) => page.evaluate(([s, m, a]) => window.__scroll(s, m, a), [s, PLANOS ? 50 : ms, a]);
  const cap = async (l, t) => { if (l) console.log(((Date.now() - T0) / 1000).toFixed(1) + " s · " + l); await page.evaluate(([l, t]) => window.__cap(l, t), [l, t]); };
  const foto = async () => { if (PLANOS) { await wait(700); await page.screenshot({ path: path.join(OUT, `plano-${FMT}-${++np}.png`) }); } };
  const a = async (url, accion) => {
    await page.evaluate(() => window.__fundido(true)); await wait(260);
    await Promise.all([frame.waitForNavigation({ waitUntil: "load" }), frame.evaluate(u => { location.href = u; }, url)]);
    await wait(250); if (accion) await accion(); await page.evaluate(() => window.__fundido(false));
  };
  // las seis primeras escenas son las del vídeo de octubre (mismos planos y carteles); después, lo nuevo
  const guion = async () => {
    await cap("La portada", "<b>150 herramientas</b>, revisadas a mano por mí"); await wait(2600); await foto();
    await cap("Buscar", "Por el nombre o <b>por lo que quieres hacer</b>");
    await frame.click("#hq"); await wait(200); await frame.type("#hq", "repasar", { delay: 120 }); await wait(500);
    await page.evaluate(() => window.__fundido(true)); await wait(260);
    await Promise.all([frame.waitForNavigation({ waitUntil: "load" }), frame.press("#hq", "Enter")]); await wait(350); await page.evaluate(() => window.__fundido(false));
    await cap("Los resultados", "Ordenados por relevancia y <b>filtrables por etapa</b>"); await wait(900); await sc(420, 1800); await wait(900); await foto();
    await a("/notebooklm/"); await cap("Cada ficha", "Qué es, <b>para qué usarla</b> y qué necesita"); await wait(2200); await foto();
    await sc(".fq", 1600, 90); await cap("Ficha rápida", "Etapa, dispositivos, cuenta y <b>la fecha de revisión</b>"); await wait(2400); await foto();
    await sc(0, 1200); await cap("Afirmaciones con fuente", "Lo que puede cambiar, <b>con su enlace oficial y la fecha</b>"); await wait(2500); await foto();
    // lo nuevo (noviembre de 2026)
    await a("/sesion/"); await cap("Elige tu sesión", "<b>34 sesiones</b> para llevar a clase"); await wait(900); await sc(".xa", 1400, 90).catch(() => sc(300, 1400)); await wait(1500); await foto();
    await a("/sesion/predice-y-comprueba-fracciones/"); await cap("Cada sesión", "Minuto a minuto y en PDF, <b>con su rúbrica</b>"); await wait(1200); await sc(".se-g", 1400, 90); await wait(1600); await foto();
    await a("/comparar/?c=kahoot,wayground"); await cap("Comparar", "Dos o tres herramientas, <b>lado a lado</b>"); await wait(900); await sc("#cp", 1400, 100); await wait(1700); await foto();
    await a("/colecciones/"); await cap("Colecciones", "Herramientas reunidas <b>para una necesidad</b>"); await wait(2600); await foto();
    await a("/semaforo/"); await cap("Semáforo de privacidad", "Lo que dice <b>la guía del INTEF</b>"); await wait(900); await sc(".sem-s", 1400, 100); await wait(1500); await foto();
    await a("/mi-caja/"); await cap("Mi caja", "Guarda lo que usas, <b>sin registro</b>"); await wait(2800); await foto();
  };
  if (PLANOS) { fs.mkdirSync(OUT, { recursive: true }); await page.evaluate(() => window.__ir("cuerpo")); await wait(500); await guion(); await page.evaluate(() => { document.querySelector(".rotulo").classList.add("off"); window.__ir("cierre"); }); await foto(); await browser.close(); srv.close(); return; }
  await wait(800); T0 = Date.now();
  const frames = [], cdp = await ctx.newCDPSession(page);
  cdp.on("Page.screencastFrame", f => { frames.push({ t: f.metadata.timestamp, d: Buffer.from(f.data, "base64") }); cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  const bar = (p, ms) => page.evaluate(([a, b]) => window.__bar(a, b), [p, ms]);
  await bar(6, 2000); await wait(2000);
  await page.evaluate(() => window.__ir("cuerpo")); await bar(94, 50000); await wait(400);
  await guion();
  await cap(null, null); await page.evaluate(() => document.querySelector(".rotulo").classList.add("off")); await wait(300);
  await page.evaluate(() => window.__ir("cierre")); await bar(100, 400); await wait(2600);
  const FIN = Date.now() / 1000; await cdp.send("Page.stopScreencast"); await browser.close(); srv.close();
  fs.mkdirSync(OUT, { recursive: true });
  const fd = fs.openSync(path.join(OUT, "todo.mjpeg"), "w"); frames.sort((a, b) => a.t - b.t);
  const t0 = frames[0].t, t1 = Math.max(frames[frames.length - 1].t, FIN); let j = 0, n = 0;
  for (let t = t0; t <= t1; t += 1 / 30) { while (j + 1 < frames.length && frames[j + 1].t <= t) j++; fs.writeSync(fd, frames[j].d); n++; }
  fs.closeSync(fd); console.log(`${FMT}: ${(n / 30).toFixed(1)} s, ${frames.length} fotogramas reales`);
})();
