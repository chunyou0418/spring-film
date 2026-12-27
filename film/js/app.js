import { createFilmShow } from "./film.js?v=w41";
import { createGestureController } from "./gestures.js?v=w41";
import { createSpringScore } from "./music.js?v=w41";
import { createMaker } from "./maker.js?v=w41";
import { createTheater } from "./theater.js?v=w41";
import { setupContact } from "./contact.js?v=w41";

setupContact();

const playBtn = document.getElementById("playBtn");
const recordBtn = document.getElementById("recordBtn");
const sloganInput = document.getElementById("slogan");
const closingInput = document.getElementById("closing");

const show = createFilmShow(document.getElementById("stage"));
window.__yearShow = show;

const maker = createMaker({
  onChange(count) {
    playBtn.disabled = count === 0;
    recordBtn.disabled = count === 0;
  },
});

const score = createSpringScore();
show.setCueHandler((name) => score.sfx(name));

const theater = createTheater({
  show,
  score,
  createGestures: createGestureController,
  exportName: document.body.dataset.exportName,
  onToast: maker.toast,
});

function prepare() {
  const items = maker.getItems();
  show.setImages(
    items.map((item) => item.card),
    items.map((item) => item.caption),
    items.map((item) => ({ img: item.frame, inner: item.inner }))
  );
  show.setSlogan(sloganInput.value.trim());
  show.setClosing(closingInput.value.trim());
}

playBtn.addEventListener("click", () => {
  prepare();
  theater.open();
});

recordBtn.addEventListener("click", () => {
  prepare();
  theater.open({ record: true });
});

if (location.protocol === "file:") {
  maker.toast("请用本地服务器打开（双击 打开A.command），不要直接双击 html");
}
