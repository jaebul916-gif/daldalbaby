// 달달베이비 정적 사이트 빌드 (Node 18+, 추가 설치 없음)
//   node build.mjs            → dist/ 에 페이지별 HTML, sitemap.xml, robots.txt 생성
//   node build.mjs --single   → dist/preview.html 한 파일 미리보기도 함께 생성
// 사이트 주소는 SITE_URL 환경변수 또는 site.config.json 의 siteUrl 에서 읽어요.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const here = path.dirname(new URL(import.meta.url).pathname);
const src = f => fs.readFileSync(path.join(here, "src", f), "utf8");
const cfg = JSON.parse(fs.readFileSync(path.join(here, "site.config.json"), "utf8"));
const SITE = (process.env.SITE_URL || cfg.siteUrl || "http://localhost:8000").replace(/\/+$/, "");
const OUT = path.join(here, "dist");
const TODAY = new Date().toISOString().slice(0, 10);

// 브라우저와 같은 화면 함수를 Node 안에서 실행해서 HTML을 미리 만들어요.
// 애드센스: site.config.json 의 adsenseClient(ca-pub-...)가 있을 때만 켜져요.
const ADS = cfg.adsenseClient ? { client: cfg.adsenseClient.trim(), slot: (cfg.adsenseSlot || "").trim() } : null;
const ctx = vm.createContext({ console, location: { hostname: "build", hash: "" }, window: ADS ? { ADS } : {} });
for (const f of ["data.js", "core.js"]) vm.runInContext(src(f), ctx, { filename: f });
const run = expr => vm.runInContext(expr, ctx);
const STAGES = run("STAGES");
const WHEN = run("WHEN");
const HOTCATS = run("Object.keys(HOT)");
const HOT_UPDATED_AT = run("HOT_UPDATED_AT");

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1).trim() + "…" : s);

// 페이지 목록과 검색용 문구
const pages = [
  { page: "home", path: "", priority: "1.0",
    title: "국민 육아템 리스트 · 조리원 퇴소 준비물 · 신생아 통잠·수유텀 · 아기 열날때 | 달달베이비",
    ogTitle: "달달베이비 · 국민 육아템·조리원 퇴소 준비물·신생아 통잠 가이드",
    desc: "조리원 퇴소 준비물과 국민 육아템 리스트, 신생아 통잠·수유텀, 아기 열날때 응급처치까지 초보 엄빠가 가장 많이 찾는 육아 정보를 한곳에 모았어요. 0~36개월 육아용품은 당근 중고 시세와 새상품 가격으로 비교하고, 이유식·간식 몇 개월부터인지도 정리했어요." },
  ...STAGES.map(s => ({
    page: s.id, path: `month/${s.slug}/`, priority: "0.9",
    title: `${s.kw}${s.kw.includes("당근") ? "" : " · 당근 vs 새상품"} | 달달베이비`,
    ogTitle: `${s.label} · ${s.title}`,
    desc: clip(`${s.kw}. ${s.label} 아기 필수템 ${s.products.length}개를 당근 중고 시세와 새상품 가격으로 비교하고, ${s.feed.main}, 먹어도 되는 것과 안전 수칙까지 정리했어요.`, 160),
    crumb: s.label,
  })),
  { page: "checklist", path: "checklist/", priority: "0.9",
    title: "조리원 퇴소 준비물 · 출산가방 · 국민 육아템 리스트 체크리스트 | 달달베이비",
    ogTitle: "조리원 퇴소 준비물·출산가방 체크리스트, 당근으로 아낄 것",
    desc: "조리원 퇴소 준비물과 출산가방, 국민 육아템 리스트를 한 장 체크리스트로 정리했어요. 젖병·카시트는 새상품으로, 아기침대·바운서는 당근 중고로, 아기 베개·범퍼는 안 사도 돼요. 준비물 개수와 예상 예산, 언제부터 사면 되는지까지 확인하세요.",
    crumb: "출산준비물 리스트" },
  { page: "when", path: "when/", priority: "0.9",
    title: "아기 통잠·원더윅스 시기, 분유량·뒤집기·이유식 언제부터? | 달달베이비",
    ogTitle: "아기 통잠·원더윅스 시기부터 이유식까지, 언제부터 총정리",
    desc: clip(`이유식·떡뻥 언제부터, 아기 통잠·원더윅스 시기, 분유량과 수유텀, 뒤집기·생우유·꿀·보행기·배변훈련까지. 엄빠들이 가장 많이 검색하는 ${WHEN.length}가지 시기를 답과 함께 한눈에 정리했어요. 아기마다 다를 수 있으니 소아과 기준도 함께 확인하세요.`, 160),
    crumb: "아기 언제부터" },
  { page: "sos", path: "emergency/", priority: "0.9",
    title: "아기 열 38도 해열제 교차복용 · 영아 하임리히법 응급처치 | 달달베이비",
    ogTitle: "아기 열 38도, 숨을 못 쉴 때 응급처치",
    desc: "아기 열이 38도 이상일 때 응급실에 가야 하는 경우와 해열제 교차복용 간격, 음식이 목에 걸렸을 때 영아 하임리히법(등 두드리기·가슴 압박), 영아 심폐소생술을 단계별로 정리했어요. 응급 상황이 오기 전에 미리 읽어두세요.", crumb: "아기 응급처치" },
  { page: "snacks", path: "snacks/", priority: "0.9",
    title: "아기 치즈·요거트 몇개월부터? 쌀떡뻥·간식 시기 총정리 | 달달베이비",
    ogTitle: "아기 치즈·요거트·쌀떡뻥 몇 개월부터? 개월수별 총정리",
    desc: "아기 치즈·요거트는 7개월 무렵, 쌀떡뻥은 6~7개월부터. 아기 과자 하루 몇 번, 주스는 언제부터인지 6개월 떡뻥부터 두 돌 간식까지 개월수별 간식·음료와 나트륨·당 성분 기준을 비교했어요. 시판 간식 고르는 기준도 함께.", crumb: "아기 간식" },
  { page: "babyfood", path: "babyfood/", priority: "0.8",
    title: "초기 이유식 준비물 · 시판 이유식 브랜드 비교·가격 | 달달베이비",
    ogTitle: "초기 이유식 준비물부터 시판 이유식 브랜드 비교까지",
    desc: "초기 이유식 준비물부터 시판 이유식 브랜드 비교, 한 끼 가격까지. 배달 이유식·상온 이유식·직접 만들기의 비용과 장단점을 비교하고 많이 쓰는 이유식 브랜드와 단계별 선택 기준을 모았어요. 재료 늘리는 방법도 정리했어요.", crumb: "시판 이유식 비교" },
  { page: "hot", path: "hot/", priority: "0.7",
    title: "요즘 육아템 추천 · 이번 주 핫템 TOP 3 (젖병·기저귀·장난감) | 달달베이비",
    ogTitle: "이번 주 육아 핫템 TOP 3",
    desc: `요즘 엄빠들이 많이 사는 육아템 추천. 매주 일요일 갱신(${HOT_UPDATED_AT.replace(/-/g, ".")} 기준). 쿠팡 육아 인기 상품·리뷰를 바탕으로 ${HOTCATS.join(", ")} 카테고리별 1~3위를 브랜드·가격과 함께 골랐어요.`, crumb: "이번 달 핫템" },
  { page: "community", path: "community/", priority: "0.6",
    title: "엄빠 커뮤니티 · 자유게시판·육아 질문답변·사고팔아요 | 달달베이비",
    ogTitle: "달달베이비 엄빠 커뮤니티",
    desc: "초보 엄마 아빠들이 육아 고민을 나누는 곳. 자유게시판, 개월수별 육아 질문답변, 육아용품 중고 사고팔아요 게시판.", crumb: "엄빠 커뮤니티" },
];

function jsonLd(p) {
  const url = SITE + "/" + p.path;
  const items = [];
  if (p.page === "home") items.push({ "@context": "https://schema.org", "@type": "WebSite", name: "달달베이비", url: SITE + "/", inLanguage: "ko-KR", description: p.desc });
  if (p.crumb) items.push({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "달달베이비", item: SITE + "/" },
    { "@type": "ListItem", position: 2, name: /개월$/.test(p.crumb) ? `${p.crumb} 가이드` : p.crumb, item: url }] });
  if (p.page === "sos") {
    const infant = run('SOS.find(x=>x.id==="infant")');
    items.push({ "@context": "https://schema.org", "@type": "HowTo", name: "돌 전 아기(영아) 기도폐쇄 응급처치, 하임리히법",
      step: infant.steps.map(([n, t], i) => ({ "@type": "HowToStep", position: i + 1, name: n, text: t })) });
  }
  // 화면 맨 아래 '자주 묻는 질문'과 같은 목록이에요.
  const faqList = run(`pageFaq(${JSON.stringify(p.page)})`);
  if (faqList) items.push({ "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: faqList.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
  return items.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`).join("\n");
}

function verifyMeta() {
  let m = "";
  if (cfg.naverVerification) m += `<meta name="naver-site-verification" content="${esc(cfg.naverVerification)}">\n`;
  if (cfg.googleVerification) m += `<meta name="google-site-verification" content="${esc(cfg.googleVerification)}">\n`;
  if (ADS) m += `<meta name="google-adsense-account" content="${esc(ADS.client)}">\n<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ADS.client)}" crossorigin="anonymous"></script>\n`;
  return m;
}

function renderPage(p, { single = false, root: rootOverride } = {}) {
  const depth = p.path.split("/").filter(Boolean).length;
  const root = single ? "" : rootOverride ?? "../".repeat(depth);
  if (single) run("MPA=false;ROOT='';PAGE=null;");
  else run(`setPage(${JSON.stringify(p.page)}, ${JSON.stringify(root)})`);
  const view = p.page === "community" ? "free" : p.page;
  const fill = {
    TITLE: esc(p.title), OG_TITLE: esc(p.ogTitle), DESC: esc(p.desc),
    URL: SITE + "/" + p.path, OG_IMAGE: SITE + "/assets/og.png", ROOT: root, VERIFY: verifyMeta(),
    CSS: single ? `<style>\n${src("style.css")}</style>` : `<link rel="stylesheet" href="${root}assets/style.css?v=${TODAY}">`,
    JSONLD: single ? "" : jsonLd(p),
    TOP: run(`layoutTop(${JSON.stringify(view)})`),
    APP: run(`renderStatic(${JSON.stringify(view)})`),
    TABS: run(`layoutTabs(${JSON.stringify(view)})`),
    FOOTER: run("layoutFooter()"),
    DD: (single ? "" : `<script>window.DD=${JSON.stringify({ page: p.page, root })}</script>`) + (ADS ? `\n<script>window.ADS=${JSON.stringify(ADS)}</script>` : ""),
    SCRIPTS: single
      ? ["data.js", "core.js", "client.js"].map(f => `<script>\n${src(f)}</script>`).join("\n")
      : ["data.js", "core.js", "client.js"].map(f => `<script src="${root}assets/${f}?v=${TODAY}"></script>`).join("\n"),
  };
  return src("page.html").replace(/\{\{(\w+)\}\}/g, (_, k) => (k in fill ? fill[k] : ""));
}

// 출력
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "assets"), { recursive: true });
for (const p of pages) {
  const dir = path.join(OUT, p.path);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), renderPage(p));
}
fs.writeFileSync(path.join(OUT, "404.html"), renderPage(pages[0], { root: new URL(SITE + "/").pathname }).replace("<title>", '<meta name="robots" content="noindex">\n<title>'));
for (const f of ["style.css", "data.js", "core.js", "client.js"]) fs.copyFileSync(path.join(here, "src", f), path.join(OUT, "assets", f));
for (const f of fs.readdirSync(path.join(here, "assets"))) fs.copyFileSync(path.join(here, "assets", f), path.join(OUT, "assets", f));
// 브라우저·검색로봇이 루트에서 바로 찾는 /favicon.ico (SVG 파비콘과 같은 하트)
const ico = path.join(here, "assets", "favicon.ico");
if (fs.existsSync(ico)) fs.copyFileSync(ico, path.join(OUT, "favicon.ico"));
fs.writeFileSync(path.join(OUT, ".nojekyll"), "");
// 직접 산 도메인이면 GitHub Pages 용 CNAME 파일을 만들어요.
const host = new URL(SITE).hostname;
if (!/localhost|github\.io$/.test(host)) fs.writeFileSync(path.join(OUT, "CNAME"), host + "\n");

fs.writeFileSync(path.join(OUT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  pages.map(p => `  <url><loc>${SITE}/${p.path}</loc><lastmod>${p.page === "hot" ? HOT_UPDATED_AT : TODAY}</lastmod><priority>${p.priority}</priority></url>`).join("\n") +
  `\n</urlset>\n`);
// 애드센스 판매자 확인용 ads.txt
if (ADS) fs.writeFileSync(path.join(OUT, "ads.txt"), `google.com, ${ADS.client.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0\n`);
fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

if (process.argv.includes("--single")) {
  const html = renderPage(pages[0], { single: true })
    .replace(/<!doctype html>\s*<html lang="ko"[^>]*>\s*<head>\s*<meta charset="utf-8">\s*<meta name="viewport"[^>]*>\s*/i, "")
    .replace(/<\/head>\s*<body>/, "").replace(/<\/body>\s*<\/html>\s*$/, "");
  fs.writeFileSync(path.join(OUT, "preview.html"), html);
}
console.log(`빌드 완료: ${pages.length}개 페이지 → dist/ (사이트 주소 ${SITE})`);
