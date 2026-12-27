/** 右下角「需要定制？」入口：点击问号弹出联系方式。 */

export function setupContact() {
  const root = document.getElementById("contact");
  const btn = document.getElementById("contactBtn");
  const pop = document.getElementById("contactPop");
  const qr = document.getElementById("contactQr");
  const qrEmpty = document.getElementById("contactQrEmpty");

  function setOpen(open) {
    pop.hidden = !open;
    root.classList.toggle("is-open", open);
  }

  function showEmpty() {
    qr.hidden = true;
    qrEmpty.hidden = false;
  }
  qr.addEventListener("error", showEmpty);
  if (qr.complete && qr.naturalWidth === 0) showEmpty();

  btn.addEventListener("click", (event) => {
    event.stopPropagation();
    setOpen(pop.hidden);
  });
  pop.addEventListener("click", (event) => event.stopPropagation());
  document.addEventListener("click", () => setOpen(false));
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });
}
