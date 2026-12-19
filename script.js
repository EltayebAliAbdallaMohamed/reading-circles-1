let slides = [];
let currentIndex = 0;
let activeLoadToken = 0;
let els = {};

function cacheElements() {
  els = {
    deckSelect: document.getElementById("deck-select"),
    counter: document.getElementById("slide-counter"),
    title: document.getElementById("slide-title"),
    phase: document.getElementById("slide-phase"),
    keywordBox: document.getElementById("keyword-box"),
    keywordTerm: document.getElementById("keyword-term"),
    keywordDef: document.getElementById("keyword-def"),
    bullets: document.getElementById("slide-bullets"),
    coreBadge: document.getElementById("core-prompt-badge"),
    question: document.getElementById("slide-question"),
    details: document.getElementById("answer-details"),
    answer: document.getElementById("slide-answer"),
    refer: document.getElementById("slide-refer"),
    imageCol: document.getElementById("image-col"),
    image: document.getElementById("slide-image"),
    imageCaption: document.getElementById("image-caption"),
    prevBtn: document.getElementById("prev-btn"),
    nextBtn: document.getElementById("next-btn"),
    jumpInput: document.getElementById("jump-input"),
    jumpBtn: document.getElementById("jump-btn"),
    jumpStatus: document.getElementById("jump-status"),
    progressTrack: document.getElementById("progress-track"),
    progressFill: document.getElementById("progress-fill"),
  };
}

function setJumpStatus(message) {
  if (els.jumpStatus) els.jumpStatus.textContent = message || "";
}

function setJumpEnabled(enabled) {
  if (els.jumpInput) els.jumpInput.disabled = !enabled;
  if (els.jumpBtn) els.jumpBtn.disabled = !enabled;
}

function extractSlides(data) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  if (Array.isArray(data["slide-Contents"])) return data["slide-Contents"];
  if (Array.isArray(data.slideContents)) return data.slideContents;
  if (Array.isArray(data.slides)) return data.slides;
  return [];
}

function getSlideContentValue(slide) {
  if (!slide || typeof slide !== "object") return "";
  const dynamicKey = Object.keys(slide).find((k) => /^Slide-\d+-Content$/i.test(k));
  return dynamicKey ? slide[dynamicKey] : "";
}

function renderBullets(rawContent) {
  if (!els.bullets) return;
  els.bullets.innerHTML = "";
  const items = Array.isArray(rawContent)
    ? rawContent
    : typeof rawContent === "string"
      ? rawContent.split("|").map((s) => s.trim()).filter(Boolean)
      : [];

  items.forEach((text) => {
    const li = document.createElement("li");
    li.textContent = String(text);
    els.bullets.appendChild(li);
  });
}

function renderSlide(index) {
  if (!slides.length) return;
  const slide = slides[index] || {};
  const total = slides.length;
  const slideNum = index + 1;

  if (els.counter) els.counter.textContent = `Slide ${slideNum} / ${total}`;
  if (els.title) els.title.textContent = String(slide["title-of-Slide"] || "");

  if (els.phase) {
    const phaseText = slide.phase == null ? "" : String(slide.phase).trim();
    els.phase.textContent = phaseText;
    els.phase.hidden = !phaseText;
  }

  if (els.keywordBox) {
    const kw = slide.keyWord == null ? "" : String(slide.keyWord).trim();
    const def = slide.definition == null ? "" : String(slide.definition).trim();
    els.keywordBox.hidden = !(kw || def);
    if (els.keywordTerm) els.keywordTerm.textContent = kw ? `${kw}:` : "";
    if (els.keywordDef) els.keywordDef.textContent = def;
  }

  renderBullets(getSlideContentValue(slide));

  if (els.question) els.question.textContent = String(slide.Question || "");
  if (els.coreBadge) els.coreBadge.hidden = !slide.isCorePrompt;

  if (els.details) {
    els.details.open = false;
    const ans = slide.answer == null ? "" : String(slide.answer).trim();
    els.details.hidden = !ans;
    if (els.answer) els.answer.textContent = ans;
    if (els.refer) {
      const ref = slide.refer_to == null ? "" : String(slide.refer_to).trim();
      els.refer.textContent = ref ? `Refer to: ${ref}` : "";
      els.refer.hidden = !ref;
    }
  }

  if (els.imageCol) {
    const imgValue = slide.Image == null ? "" : String(slide.Image).trim();
    const isImagePath = /\.(png|jpe?g|gif|webp|svg)$/i.test(imgValue) || /^https?:\/\//i.test(imgValue);
    if (!imgValue) {
      els.imageCol.hidden = true;
    } else if (isImagePath && els.image) {
      els.imageCol.hidden = false;
      els.image.hidden = false;
      els.image.src = imgValue;
      els.image.alt = String(slide["title-of-Slide"] || "Article graphic");
      if (els.imageCaption) els.imageCaption.textContent = String(slide.refer_to || "");
    } else {
      els.imageCol.hidden = false;
      if (els.image) els.image.hidden = true;
      if (els.imageCaption) els.imageCaption.textContent = imgValue;
    }
  }

  if (els.prevBtn) els.prevBtn.disabled = index === 0;
  if (els.nextBtn) els.nextBtn.disabled = index === total - 1;

  setJumpEnabled(true);
  if (els.jumpInput) {
    els.jumpInput.min = "1";
    els.jumpInput.max = String(total);
    els.jumpInput.value = String(slideNum);
  }

  if (els.progressFill) els.progressFill.style.width = `${(slideNum / total) * 100}%`;
  if (els.progressTrack) {
    els.progressTrack.setAttribute("aria-valuemax", String(total));
    els.progressTrack.setAttribute("aria-valuenow", String(slideNum));
  }
}

function jumpToSlide() {
  if (!slides.length || !els.jumpInput) return;
  const target = Number(els.jumpInput.value.trim());
  if (!Number.isInteger(target) || target < 1 || target > slides.length) {
    setJumpStatus(`Enter 1–${slides.length}`);
    els.jumpInput.value = String(currentIndex + 1);
    els.jumpInput.focus();
    els.jumpInput.select();
    return;
  }
  setJumpStatus("");
  currentIndex = target - 1;
  renderSlide(currentIndex);
}

function loadDeck(filename) {
  const token = ++activeLoadToken;
  setJumpStatus("Loading...");

  fetch(filename, { cache: "no-store" })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${filename}`);
      return res.json();
    })
    .then((data) => {
      if (token !== activeLoadToken) return;
      slides = extractSlides(data);
      currentIndex = 0;
      setJumpStatus("");

      if (!slides.length) {
        if (els.title) els.title.textContent = "No slides found";
        if (els.bullets) els.bullets.innerHTML = `<li>${filename} has no slides under "slide-Contents".</li>`;
        setJumpEnabled(false);
        setJumpStatus("Empty deck");
        if (els.counter) els.counter.textContent = "Slide 0 / 0";
        if (els.progressFill) els.progressFill.style.width = "0%";
        return;
      }
      renderSlide(currentIndex);
    })
    .catch((err) => {
      if (token !== activeLoadToken) return;
      slides = [];
      currentIndex = 0;
      if (els.title) els.title.textContent = `Could not load ${filename}`;
      if (els.bullets) {
        els.bullets.innerHTML =
          "<li>Check filename/path in &lt;select&gt;, JSON syntax, and that you are running a local server (e.g., VS Code Live Server).</li>";
      }
      if (els.prevBtn) els.prevBtn.disabled = true;
      if (els.nextBtn) els.nextBtn.disabled = true;
      setJumpEnabled(false);
      setJumpStatus("Load error");
      if (els.counter) els.counter.textContent = "Slide 0 / 0";
      if (els.progressFill) els.progressFill.style.width = "0%";
      console.error(err);
    });
}

function init() {
  cacheElements();

  if (els.prevBtn) {
    els.prevBtn.addEventListener("click", () => {
      if (currentIndex > 0) {
        setJumpStatus("");
        currentIndex--;
        renderSlide(currentIndex);
      }
    });
  }

  if (els.nextBtn) {
    els.nextBtn.addEventListener("click", () => {
      if (currentIndex < slides.length - 1) {
        setJumpStatus("");
        currentIndex++;
        renderSlide(currentIndex);
      }
    });
  }

  if (els.jumpBtn) els.jumpBtn.addEventListener("click", jumpToSlide);
  if (els.jumpInput) {
    els.jumpInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        jumpToSlide();
      }
    });
  }

  document.addEventListener("keydown", (event) => {
    if (document.activeElement === els.jumpInput || document.activeElement === els.deckSelect) return;
    if (event.key === "ArrowRight" && currentIndex < slides.length - 1) {
      setJumpStatus("");
      currentIndex++;
      renderSlide(currentIndex);
    } else if (event.key === "ArrowLeft" && currentIndex > 0) {
      setJumpStatus("");
      currentIndex--;
      renderSlide(currentIndex);
    }
  });

  if (els.deckSelect) {
    els.deckSelect.addEventListener("change", (event) => loadDeck(event.target.value));
    loadDeck(els.deckSelect.value);
  } else {
    loadDeck("data5.json");
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}