// The prototype's fitRail(). The side column stays where it starts, under the menu, so its title is always in view.
// It is fitted to the screen, never moved. When the screen is too short for the whole column, in this order:
// 1. the contents list packs its lines closer, only as much as needed; 2. then the illustration gets smaller;
// 3. then the illustration is dropped, before anything is cut; 4. on a very short screen the column scrolls with the page.
//
// site: the function refers to nothing outside itself, because it is also written into the page as text (RailFit),
// where it runs while the page is read, before the first paint. The prototype's constants are therefore inside it.
//
// site: the packed list eases its top margin (8 px) to 0. The prototype measures the column at the moment that easing
// starts, so its packed measurements include those 8 px, except where nothing eases (reduced motion).
// A page that is fitted before its first paint, and again when its script starts, cannot rely on that: the first
// time nothing eases, and every later time the easing would replay and the list would hop. So the easing is held
// off while the column is measured, and the 8 px are counted in so many words. The results are the prototype's.
export function fitRail() {
  const RAIL_GAP = 24, ART_RATIO = 360 / 559, ART_MIN = 140, TICK_MIN = 8, TICK_MAX = 22;
  const r = document.querySelector<HTMLElement>(".rail"); if (!r) return;
  const art = r.querySelector(":scope > .art"), toc = r.querySelector<HTMLElement>(".toc");
  r.classList.remove("tight", "noart", "free"); r.style.removeProperty("--art-h"); r.style.removeProperty("--tick");
  if (!art || getComputedStyle(r).position !== "sticky") return;
  const margin = toc ? parseFloat(getComputedStyle(toc).marginTop) || 0 : 0;
  let eased = 0;
  // called once the column is packed: does the list ease its margin here? If so, count the margin and hold the easing off
  const hold = () => {
    if (!toc) return;
    const cs = getComputedStyle(toc), props = cs.transitionProperty.split(", "), times = cs.transitionDuration.split(", ");
    const i = props.findIndex((p) => p === "margin-top" || p === "all");
    eased = i >= 0 && parseFloat(times[i % times.length] || "0") > 0 ? margin : 0;
    toc.style.transition = "none";
  };
  const packed = () => r.offsetHeight + eased;
  const room = innerHeight - parseFloat(getComputedStyle(r).top) - RAIL_GAP;
  const full = Math.floor(Math.min(r.clientWidth, 559) * ART_RATIO);
  const size = (h: number) => r.style.setProperty("--art-h", Math.floor(Math.min(full, h)) + "px");
  const rows = Math.max(1, (toc ? toc.children.length : 1) - 1);
  const loosen = (spare: number) => r.style.setProperty("--tick", Math.min(TICK_MAX, TICK_MIN + Math.floor(spare / rows)) + "px");
  const fit = () => {
    size(full);
    if (r.offsetHeight <= room) return;
    r.classList.add("tight"); hold();
    let spare = room - packed();
    if (spare >= 0) return loosen(spare);
    if (full + spare >= ART_MIN) return size(full + spare);
    r.classList.add("noart");
    spare = room - packed();
    if (spare >= 0) return loosen(spare);
    r.classList.remove("tight", "noart"); r.classList.add("free"); r.style.removeProperty("--art-h");
  };
  fit();
  // the list's own easing (on hover and focus) comes back once the fitted column has been laid out
  if (toc) { void r.offsetHeight; toc.style.transition = ""; }
}
