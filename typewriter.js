const output = document.querySelector("#tagline");
const taglines = window.TLON_TAGLINES;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const holdTime = 5000;
const emptyPause = 350;
const eraseSpeed = 50;
const typeSpeed = 90;

if (output && Array.isArray(taglines) && taglines.length > 1 && !reduceMotion) {
  let taglineIndex = 0;
  let characterIndex = taglines[0].length;
  let deleting = true;

  function type() {
    const tagline = taglines[taglineIndex];
    output.textContent = tagline.slice(0, characterIndex);

    if (!deleting && characterIndex === tagline.length) {
      deleting = true;
      setTimeout(type, holdTime);
      return;
    }

    if (deleting && characterIndex === 0) {
      deleting = false;
      taglineIndex = (taglineIndex + 1) % taglines.length;
      setTimeout(type, emptyPause);
      return;
    }

    characterIndex += deleting ? -1 : 1;
    setTimeout(type, deleting ? eraseSpeed : typeSpeed);
  }

  setTimeout(type, holdTime);
}
