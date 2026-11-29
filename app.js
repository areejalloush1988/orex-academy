"use strict";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const icon = (name, className = "icon") => '<svg class="' + className + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
const levels = {beginner: "مبتدئ", intermediate: "متوسط"};
const courseById = new Map(curriculum.map(course => [course.id, course]));
const reader = $("#reader");
const readerContent = $("#reader-content");
const storageKey = "orex-academy.learning.v1";
const lessonKey = (course, index) => course.id + "/" + (index + 1);
const totalLessons = curriculum.reduce((sum, course) => sum + course.lessons.length, 0);
const validLessonKeys = new Set(curriculum.flatMap(course => course.lessons.map((_, index) => lessonKey(course, index))));

function readProgress() {
  let stored;
  try { stored = JSON.parse(localStorage.getItem(storageKey) || "{}"); } catch { stored = {}; }
  const done = Array.isArray(stored?.done) ? [...new Set(stored.done.filter(key => validLessonKeys.has(key)))] : [];
  return {done, last: validLessonKeys.has(stored?.last) ? stored.last : null};
}
let progress = readProgress();
let persistent = true;

function saveProgress(key, completed = false) {
  const fresh = readProgress();
  progress.done = [...new Set([...progress.done, ...fresh.done])];
  if (completed && !progress.done.includes(key)) progress.done.push(key);
  progress.last = key;
  try { localStorage.setItem(storageKey, JSON.stringify(progress)); persistent = true; } catch { persistent = false; }
}
function completedCount(course) {
  return course.lessons.filter((_, index) => progress.done.includes(lessonKey(course, index))).length;
}
function resumeKey(course) {
  const last = progress.last;
  if (last?.startsWith(course.id + "/") && !progress.done.includes(last)) return last;
  const nextIndex = course.lessons.findIndex((_, index) => !progress.done.includes(lessonKey(course, index)));
  return lessonKey(course, nextIndex >= 0 ? nextIndex : 0);
}
function levelBars(level) {
  return '<span class="bars ' + level + '" aria-hidden="true"><i></i><i></i><i></i></span>';
}
function renderCourseCards(filter = "all") {
  const chosen = curriculum.filter(course => filter === "all" || course.level === filter);
  $("#course-grid").innerHTML = chosen.map(course => `
    <a href="#course/${course.id}" class="course-card" data-course="${course.id}" aria-label="استكشف دورة ${course.title}">
      <div class="course-cover"><img src="assets/${course.image}.webp" alt="" width="768" height="512" loading="lazy"><span class="level-tag">${levelBars(course.level)}${levels[course.level]}</span></div>
      <div class="course-content"><h3>${course.title}</h3><p>${course.summary}</p><div class="course-foot"><span>${icon("layers")}${course.lessons.length} دروس</span><span class="course-go">استكشف الدورة</span></div></div>
    </a>`).join("");
  $$(".filters button").forEach(btn => {
    const selected = btn.dataset.filter === filter;
    btn.classList.toggle("active", selected);
    btn.setAttribute("aria-pressed", String(selected));
  });
  $("#filter-status").textContent = "عدد الدورات المعروضة " + chosen.length;
}
$$(".filters button").forEach(button => button.addEventListener("click", () => renderCourseCards(button.dataset.filter)));
renderCourseCards();

function meter(done, total) {
  return '<span class="progress-track" role="progressbar" aria-label="الدروس المكتملة" aria-valuenow="' + done + '" aria-valuemin="0" aria-valuemax="' + total + '"><span style="width:' + (done / total * 100) + '%"></span></span>';
}
function renderWorkspace() {
  const done = progress.done.length;
  const recentCourse = progress.last ? courseById.get(progress.last.split("/")[0]) : null;
  return `<p class="eyebrow"><span></span>أكاديمية أوركس</p><h2 id="reader-title" tabindex="-1">مساحة التعلّم</h2>
    <p class="reader-intro">${persistent ? "تُحفظ الدروس التي تكمل تمارينها على هذا المتصفح. يمكنك العودة إلى موضعك في أي وقت." : "هذه الجلسة تحفظ تقدّمك مؤقتاً لأن المتصفح يمنع التخزين المحلي."}</p>
    <div class="progress-wide"><p class="muted-meta">أنجزت ${done} من أصل ${totalLessons} درساً</p>${meter(done,totalLessons)}</div>
    ${recentCourse ? '<div class="course-start"><a class="btn btn-primary btn-small" href="#lesson/' + resumeKey(recentCourse) + '">' + icon("book") + (completedCount(recentCourse) === recentCourse.lessons.length ? "راجع آخر دورة" : "تابع آخر دورة") + '</a></div>' : ""}
    <div class="workspace-list">${curriculum.map(course => {
      const count = completedCount(course);
      return `<a class="workspace-row" href="#course/${course.id}"><img src="assets/${course.image}.webp" alt="" width="65" height="55"><span><b>${course.title}</b><span class="muted-meta"> · ${count}/${course.lessons.length}</span>${meter(count,course.lessons.length)}</span><strong class="action">${count === course.lessons.length ? "مراجعة" : "افتح الدورة"}</strong></a>`;
    }).join("")}</div>`;
}
function renderCourse(course) {
  const count = completedCount(course);
  return `<img class="reader-cover" src="assets/${course.image}.webp" alt="" width="768" height="512">
    <p class="eyebrow"><span></span>دورة تدريبية · ${levels[course.level]}</p><h2 id="reader-title" tabindex="-1">${course.title}</h2>
    <p class="reader-intro">${course.intro}</p>
    <div class="course-start"><a class="btn btn-primary btn-small" href="#lesson/${resumeKey(course)}">${icon("book")}${count === course.lessons.length ? "راجع الدروس" : count ? "تابع التعلّم" : "ابدأ الدورة"}</a><span class="muted-meta">أنجزت ${count} من ${course.lessons.length} دروس</span></div>
    <h3 class="subhead">دروس الدورة</h3><div class="lesson-list">${course.lessons.map((lesson, index) => {
      const complete = progress.done.includes(lessonKey(course,index));
      return `<a class="lesson-row" href="#lesson/${lessonKey(course,index)}"><span class="lesson-icon">${icon(complete ? "check" : "note")}</span><b>${lesson.title}</b><small>${complete ? "مكتمل" : "الدرس " + (index + 1)}</small></a>`;
    }).join("")}</div><div class="reader-buttons"><a href="#workspace" class="text-link">تقدّمي في كل الدورات</a></div>`;
}
function nextAction(course,index) {
  if (index + 1 < course.lessons.length) return '<a class="btn btn-primary btn-small" href="#lesson/' + lessonKey(course,index + 1) + '">الدرس التالي</a>';
  return '<a class="btn btn-primary btn-small" href="#course/' + course.id + '">' + (completedCount(course) === course.lessons.length ? "مراجعة الدورة المكتملة" : "العودة إلى دروس الدورة") + '</a>';
}
function renderLesson(course,index) {
  const lesson = course.lessons[index];
  const key = lessonKey(course,index);
  saveProgress(key);
  const complete = progress.done.includes(key);
  const source = sources[lesson.source];
  const prev = index ? '<a href="#lesson/' + lessonKey(course,index-1) + '" class="text-link">الدرس السابق</a>' : '';
  return `<p class="eyebrow"><span></span>${course.title} · الدرس ${index+1} من ${course.lessons.length}</p>
    <h2 id="reader-title" tabindex="-1">${lesson.title}</h2>
    <div class="lesson-text">${lesson.paragraphs.map(line => '<p>' + line + '</p>').join("")}</div>
    <div class="example"><b>مثال تطبيقي</b><p>${lesson.example}</p></div>
    <a class="source-link" href="${source[1]}" target="_blank" rel="noopener noreferrer">للقراءة · ${source[0]}</a>
    <div class="quiz"><h3>${lesson.question}</h3><div class="answer-list" role="group" aria-label="إجابات تمرين الدرس">
    ${lesson.options.map((option,i) => '<button class="answer-line' + (complete && i === lesson.answer ? ' chosen' : '') + '" data-lesson-answer="' + i + '" aria-pressed="' + (complete && i === lesson.answer) + '" type="button"><span class="choice-circle" aria-hidden="true"></span>' + option + '</button>').join("")}</div>
    <p class="quiz-feedback${complete ? " correct" : ""}" id="quiz-feedback" role="status">${complete ? "أكملت هذا الدرس. " + lesson.explanation : ""}</p></div>
    <div class="reader-buttons"><span id="next-action">${complete ? nextAction(course,index) : ""}</span>${prev}<a href="#course/${course.id}" class="text-link">محتوى الدورة</a></div>`;
}
function parseReader(hash) {
  if (hash === "#workspace") return {type:"workspace"};
  const match = /^#(course|lesson)\/([a-z]+)(?:\/(\d+))?$/.exec(hash);
  if (!match) return null;
  const course = courseById.get(match[2]);
  if (!course) return {type:"missing"};
  if (match[1] === "course" && !match[3]) return {type:"course",course};
  const index = Number(match[3]) - 1;
  return match[1] === "lesson" && Number.isInteger(index) && course.lessons[index] ? {type:"lesson",course,index} : {type:"missing"};
}
let activeRoute = null;
let openedBy = null;
let lastReaderHash = "";
function closeVisualReader() {
  if (!reader.open) return;
  reader.close();
  document.body.classList.remove("reader-open");
  activeRoute = null;
  lastReaderHash = "";
  if (openedBy?.isConnected) openedBy.focus({preventScroll:true});
  openedBy = null;
}
function syncRoute(force = false) {
  const route = parseReader(location.hash);
  if (!route) { closeVisualReader(); return; }
  if (!force && reader.open && lastReaderHash === location.hash) return;
  lastReaderHash = location.hash;
  activeRoute = route;
  setMenu(false);
  if (!reader.open) {
    document.body.classList.add("reader-open");
    reader.showModal();
  }
  if (route.type === "workspace") readerContent.innerHTML = renderWorkspace();
  else if (route.type === "course") readerContent.innerHTML = renderCourse(route.course);
  else if (route.type === "lesson") readerContent.innerHTML = renderLesson(route.course, route.index);
  else readerContent.innerHTML = '<h2 id="reader-title" tabindex="-1">تعذّر العثور على الدرس</h2><a href="#workspace" class="btn btn-primary btn-small">اعرض الدورات</a>';
  reader.scrollTop = 0;
  $("#reader-title").focus({preventScroll:true});
}
function dismissReader() {
  if (history.state?.orexOverlay) { history.back(); return; }
  history.replaceState(null,"","#courses");
  syncRoute();
  $("#courses").scrollIntoView();
}
reader.addEventListener("cancel", event => { event.preventDefault(); dismissReader(); });
$("#reader-close").addEventListener("click",dismissReader);
reader.addEventListener("click",event => {
  if (event.target === reader) {
    const r = reader.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dismissReader();
  }
  const button = event.target.closest("[data-lesson-answer]");
  if (!button || activeRoute?.type !== "lesson") return;
  const {course,index} = activeRoute;
  const lesson = course.lessons[index];
  const isCorrect = Number(button.dataset.lessonAnswer) === lesson.answer;
  const key = lessonKey(course,index);
  const feedback = $("#quiz-feedback");
  $$(".answer-line").forEach(el => {
    el.classList.toggle("chosen",el === button);
    el.setAttribute("aria-pressed",String(el === button));
  });
  feedback.classList.toggle("correct",isCorrect);
  if (isCorrect) {
    saveProgress(key,true);
    feedback.textContent = "صحيح. " + lesson.explanation + (persistent ? " تمّ تسجيل إكمال الدرس." : " اكتمل الدرس في هذه الجلسة.");
    $("#next-action").innerHTML = nextAction(course,index);
  } else {
    feedback.textContent = "جرّب مرة أخرى. " + lesson.hint;
  }
});

const nav = $("#main-nav");
const menuButton = $("#menu-button");
function setMenu(open) {
  nav.classList.toggle("open",open);
  menuButton.setAttribute("aria-expanded",String(open));
  menuButton.setAttribute("aria-label",open ? "إغلاق القائمة" : "فتح القائمة");
  menuButton.querySelector("use").setAttribute("href", open ? "#i-close" : "#i-menu");
}
menuButton.addEventListener("click",() => setMenu(!nav.classList.contains("open")));
document.addEventListener("keydown",event => {
  if(event.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menuButton.focus(); }
});
document.addEventListener("click",event => {
  if (!event.target.closest(".site-header") && nav.classList.contains("open")) setMenu(false);
  const link = event.target.closest("a[href]");
  if (!link || event.defaultPrevented || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey || event.button > 0) return;
  if (link.closest(".site-header")) setMenu(false);
  if (link.dataset.marketJump) chooseMarket(link.dataset.marketJump);
  const hash = link.getAttribute("href");
  if (!parseReader(hash)) return;
  event.preventDefault();
  if (reader.open) {
    history.replaceState(history.state,"",hash);
  } else {
    openedBy = link;
    history.pushState({orexOverlay:true},"",hash);
  }
  syncRoute();
});
window.addEventListener("hashchange",() => syncRoute());
window.addEventListener("popstate",() => syncRoute());
window.addEventListener("storage",event => {
  if (event.key !== storageKey) return;
  progress = readProgress();
  if (reader.open && activeRoute?.type !== "lesson") syncRoute(true);
});
const navSections = ["home","courses","lab","about"].map(id => document.getElementById(id));
function refreshNav() {
  const threshold = Math.min(window.innerHeight * .36, 220);
  let current = "home";
  for (const section of navSections) if (section.getBoundingClientRect().top <= threshold) current = section.id;
  if (Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 2) current = "about";
  $$(".nav-link").forEach(link => {
    const active = link.hash === "#" + current;
    link.classList.toggle("current",active);
    if (active) link.setAttribute("aria-current","location"); else link.removeAttribute("aria-current");
  });
}
let navFrame = 0;
function scheduleNav() {
  if (navFrame) return;
  navFrame = requestAnimationFrame(() => { navFrame = 0; refreshNav(); });
}
window.addEventListener("scroll",scheduleNav,{passive:true});
window.addEventListener("resize",() => { if (window.innerWidth > 700) setMenu(false); scheduleNav(); });

const markets = {
  gold: {name:"الذهب", symbol:"XAU/USD", start:2350, step:1.4, digits:1, changes:[4,-2,5,2,-3,5,3,-4,2,5,-1,4,-5,-2,4,3,0,2]},
  forex: {name:"اليورو مقابل الدولار", symbol:"EUR/USD", start:1.092, step:.0004, digits:4, changes:[-2,3,1,-2,-4,2,-3,0,4,-2,3,-5,2,1,-2,-3,1,3]},
  oil: {name:"خام غرب تكساس", symbol:"WTI", start:73, step:.22, digits:2, changes:[2,3,-1,4,-3,2,-4,1,-3,2,3,-2,0,3,-2,-5,1,2]},
  index: {name:"مؤشر الأسهم", symbol:"S&P 500", start:5100, step:5, digits:0, changes:[2,-1,3,2,-2,0,1,-3,5,2,-1,4,-2,5,-4,1,2,-1]}
};
let selectedMarket = "gold";
let candles = [];
let selectedIndex = 11;
const range = $("#candle-range");
const chartWrap = $("#chart-wrap");
function makeCandles(market) {
  let previous = market.start;
  return market.changes.map((change,i) => {
    const open = previous, close = open + change * market.step;
    previous = close;
    return {open,close,high:Math.max(open,close) + (1 + (i*7)%4)*market.step, low:Math.min(open,close) - (1 + (i*5)%3)*market.step};
  });
}
function valueLabel(number) { return number.toLocaleString("en-US",{minimumFractionDigits:markets[selectedMarket].digits,maximumFractionDigits:markets[selectedMarket].digits}); }
function candleDirection(candle) {
  if (candle.close === candle.open) return "flat";
  return candle.close > candle.open ? "up" : "down";
}
function drawChart() {
  const width=530, height=196, left=10, plotRight=464, top=12, bottom=166;
  const min=Math.min(...candles.map(c=>c.low)), max=Math.max(...candles.map(c=>c.high));
  const y = value => top + (max-value)/(max-min)*(bottom-top);
  const spacing=(plotRight-left)/candles.length;
  let marks = '';
  for(let i=0;i<5;i++){
    const yy=top+(bottom-top)*i/4;
    marks += `<line x1="${left}" x2="${plotRight}" y1="${yy}" y2="${yy}" stroke="var(--line)" stroke-width=".8" stroke-dasharray="3 4"/><text x="${plotRight+8}" y="${yy+3.5}" class="tick">${valueLabel(max-(max-min)*i/4)}</text>`;
  }
  candles.forEach((c,i) => {
    const mid=left+spacing*(i+.5), selected=i===selectedIndex;
    const direction = candleDirection(c);
    const bodyTop=Math.min(y(c.open),y(c.close)), bodyHeight=Math.max(1.8,Math.abs(y(c.open)-y(c.close)));
    marks += `<g class="hit candle-${direction}" data-candle="${i}" aria-hidden="true"><rect x="${mid-spacing/2+.5}" y="2" width="${spacing-1}" height="${bottom+4}" rx="3" fill="${selected?"var(--gold-light)":"transparent"}" fill-opacity="${selected?".10":"1"}"/><line x1="${mid}" x2="${mid}" y1="${y(c.high)}" y2="${y(c.low)}" stroke="currentColor" stroke-width="1.35"/><rect x="${mid-5}" y="${bodyTop}" width="10" height="${bodyHeight}" fill="currentColor" stroke="currentColor" stroke-width="1.3" rx=".7"/></g>`;
    if ([0,5,11,17].includes(i)) marks += `<text x="${mid}" y="187" text-anchor="middle" class="tick">${i+1}</text>`;
  });
  chartWrap.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="رسم شموع تدريبي من 18 جلسة. يمكن تغيير الجلسة أيضاً من المؤشر أسفله.">${marks}</svg>`;
}
function selectCandle(index) {
  selectedIndex = Math.min(candles.length-1,Math.max(0,index));
  const c=candles[selectedIndex];
  range.value=String(selectedIndex+1);
  range.setAttribute("aria-valuetext","الجلسة " + (selectedIndex+1) + " من " + candles.length);
  $("#session-number").textContent=String(selectedIndex+1);
  $("#quotes").innerHTML=[["الافتتاح",c.open],["الأعلى",c.high],["الأدنى",c.low],["الإغلاق",c.close]].map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+valueLabel(value)+'</dd></div>').join("");
  $("#lab-feedback").classList.remove("correct");
  $("#lab-feedback").textContent="قارن بين القيم الظاهرة أسفل الرسم.";
  $$("[data-lab-answer]").forEach(button=>{button.classList.remove("chosen");button.setAttribute("aria-pressed","false");});
  drawChart();
}
function chooseMarket(id) {
  if (!Object.hasOwn(markets,id)) return;
  selectedMarket=id;
  const market=markets[id];
  $("#market-select").value=id;
  $("#chart-instrument").replaceChildren(document.createTextNode(market.name+" "));
  const code=document.createElement("bdi");
  code.dir="ltr";code.lang="en";code.textContent=market.symbol;$("#chart-instrument").append(code);
  candles=makeCandles(market);
  selectCandle(11);
}
$("#market-select").addEventListener("change",event=>chooseMarket(event.target.value));
range.addEventListener("input",()=>selectCandle(Number(range.value)-1));
chartWrap.addEventListener("click",event=>{const hit=event.target.closest("[data-candle]");if(hit)selectCandle(Number(hit.dataset.candle));});
$$("[data-lab-answer]").forEach(button=>button.addEventListener("click",()=>{
  const c=candles[selectedIndex];
  const direction=candleDirection(c);
  const right=direction===button.dataset.labAnswer;
  $$("[data-lab-answer]").forEach(el=>{el.classList.toggle("chosen",el===button);el.setAttribute("aria-pressed",String(el===button));});
  const feedback=$("#lab-feedback");
  feedback.classList.toggle("correct",right);
  feedback.textContent=right ? "صحيح. الافتتاح " + valueLabel(c.open) + " والإغلاق " + valueLabel(c.close) + "." : "جرّب مرة أخرى. سعر الافتتاح " + valueLabel(c.open) + "، وسعر الإغلاق " + valueLabel(c.close) + ".";
}));
chooseMarket("gold");
refreshNav();
syncRoute();

function initCompanyTicker() {
  const viewport = $("#company-ticker");
  const group = viewport.querySelector(".company-group");
  const control = $("#ticker-control");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const copy = group.cloneNode(true);
  copy.classList.add("company-copy");
  copy.setAttribute("aria-hidden", "true");
  copy.querySelectorAll("a").forEach(link => { link.tabIndex = -1; });
  group.after(copy);
  control.hidden = false;
  function setPaused(paused) {
    viewport.classList.toggle("is-moving", !paused);
    control.setAttribute("aria-pressed", String(paused));
    control.querySelector("span").textContent = paused ? "تشغيل الحركة" : "إيقاف الحركة";
    control.querySelector("use").setAttribute("href", paused ? "#i-play" : "#i-pause");
  }
  setPaused(reduceMotion.matches);
  control.addEventListener("click", () => setPaused(viewport.classList.contains("is-moving")));
  reduceMotion.addEventListener("change", event => setPaused(event.matches));
}
initCompanyTicker();
