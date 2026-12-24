const entries = rawDiary
  .trim()
  .split(/\n\s*\n/)
  .map((block) => {
    const lines = block.trim().split("\n");
    const [date, ...titleParts] = lines[0].split(" — ");
    return {
      date: date.trim(),
      title: titleParts.join(" — ").trim() || "Untitled",
      content: lines.slice(1).join("\n").trim(),
    };
  });

const grid = document.getElementById("diary-grid");
const searchInput = document.getElementById("diary-search");
searchInput.placeholder = `Search ${entries.length} entries...`;
const sortToggle = document.getElementById("diary-sort");
const diarySection = document.getElementById("tab-notebook");
const entryPane = document.getElementById("entry-pane");
const entryPaneHeader = document.querySelector(".entry-pane-header");
const entryStickyTitle = document.getElementById("entry-sticky-title");
const entryDate = document.getElementById("entry-date");
const entryTitle = document.getElementById("entry-title");
const entryContent = document.getElementById("entry-content");
const closeBtn = document.getElementById("close-entry");
let activeEntryRow = null;
let sortOrder = "newest";

function parseDate(dateStr) {
  // Turns ranges like "December 10-11, 2026" into "December 10, 2026"
  const normalized = dateStr.replace(/(\d+)\s*[-–—]\s*\d+/, "$1");
  return Date.parse(normalized) || 0;
}

function renderEntries() {
  const query = searchInput.value.trim().toLowerCase();

  const filtered = entries
    .filter((entry) => {
      const inTitle = entry.title.toLowerCase().includes(query);
      const inContent = entry.content.toLowerCase().includes(query);
      return inTitle || inContent;
    })
    .sort((a, b) => {
      const timeA = parseDate(a.date);
      const timeB = parseDate(b.date);
      return sortOrder === "newest" ? timeB - timeA : timeA - timeB;
    });

  grid.innerHTML = "";

  if (filtered.length === 0) {
    grid.innerHTML = `<p class="empty-state">No entries match "${searchInput.value}".</p>`;
    return;
  }

  filtered.forEach((entry) => {
    const row = document.createElement("button");
    row.className = "diary-row";
    row.setAttribute("aria-controls", "entry-pane");
    row.setAttribute("aria-expanded", "false");
    row.innerHTML = `
      <span class="row-title">${entry.title}</span>
      <span class="row-date">${entry.date}</span>
    `;

    row.addEventListener("click", () => {
      entryDate.textContent = entry.date;
      entryTitle.textContent = entry.title;
      entryStickyTitle.textContent = entry.title;
      entryContent.textContent = entry.content;
      entryPane.setAttribute("aria-hidden", "false");
      entryPane.scrollTop = 0;
      entryPaneHeader.classList.remove("show-sticky-title");

      if (activeEntryRow) {
        activeEntryRow.classList.remove("active");
        activeEntryRow.setAttribute("aria-expanded", "false");
      }

      activeEntryRow = row;
      row.classList.add("active");
      row.setAttribute("aria-expanded", "true");
      diarySection.classList.remove("is-closing");
      diarySection.classList.add("entry-open");
      document.body.classList.add("entry-open");

      requestAnimationFrame(() => {
        entryPane.scrollTop = 0;
        closeBtn.focus({ preventScroll: true });
      });
    });

    grid.appendChild(row);
  });
}

// Re-render whenever the user types or changes the sort order
searchInput.addEventListener("input", renderEntries);
sortToggle.addEventListener("click", () => {
  sortOrder = sortOrder === "newest" ? "oldest" : "newest";
  const isNewest = sortOrder === "newest";

  sortToggle.textContent = isNewest ? "Newest first" : "Oldest first";
  sortToggle.setAttribute("aria-label", `Sort entries ${isNewest ? "oldest" : "newest"} first`);
  sortToggle.setAttribute("aria-pressed", String(!isNewest));
  grid.classList.remove("is-resorting-in");
  grid.classList.add("is-resorting-out");

  setTimeout(() => {
    renderEntries();
    grid.classList.remove("is-resorting-out");
    void grid.offsetWidth;
    grid.classList.add("is-resorting-in");
  }, 110);
});

// Initial render
renderEntries();

function finishClosingEntry(restoreFocus = true) {
  diarySection.classList.remove("entry-open", "is-closing");
  document.body.classList.remove("entry-open");
  entryPane.setAttribute("aria-hidden", "true");

  if (activeEntryRow) {
    activeEntryRow.classList.remove("active");
    activeEntryRow.setAttribute("aria-expanded", "false");
    if (restoreFocus) activeEntryRow.focus({ preventScroll: true });
  }

  activeEntryRow = null;
}

function closeEntry() {
  if (!diarySection.classList.contains("entry-open") ||
      diarySection.classList.contains("is-closing")) return;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    finishClosingEntry();
    return;
  }

  diarySection.classList.add("is-closing");
}

entryPane.addEventListener("animationend", (event) => {
  if (event.target !== entryPane || event.animationName !== "entry-disappear") return;

  finishClosingEntry();
});

closeBtn.addEventListener("click", closeEntry);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeEntry();
});

const tabBtns = document.querySelectorAll(".tab-btn");
const tabPanels = document.querySelectorAll(".tab-panel");
const aboutToggle = document.getElementById("about-toggle");
const siteTitle = document.querySelector(".site-title");
const themeToggle = document.getElementById("theme-toggle");
const siteHeader = document.getElementById("site-header");
const titleWord = document.getElementById("title-word");
const titleWordNext = document.getElementById("title-word-next");
const titleWordSlot = document.getElementById("title-word-slot");
const titleSuffix = document.getElementById("title-suffix");
let titleCycleInterval;
let titleCycleTimeout;
let lastFinalWord = "";

function getTimeAwareFinalWord() {
  const hour = new Date().getHours();
  const isNight = hour >= 22 || hour < 5;

  let candidate;

  if (Math.random() < 1 / 12) {
    candidate = "insane";
  } else if (isNight && Math.random() < 0.8) {
    candidate = nightTitleWords[
      Math.floor(Math.random() * nightTitleWords.length)
    ];
  } else {
    candidate = titleWords[Math.floor(Math.random() * titleWords.length)];
  }

  if (candidate === lastFinalWord) {
    const alternatives = titleWords.filter((word) => word !== lastFinalWord);
    candidate = alternatives[Math.floor(Math.random() * alternatives.length)];
  }

  lastFinalWord = candidate;
  return candidate;
}

function updateTitleWordStyle(word) {
  const availableWidth = siteTitle.clientWidth;
  const titleStyle = window.getComputedStyle(siteTitle);
  const temp = document.createElement("span");
  temp.style.cssText = `
    position:absolute;
    visibility:hidden;
    white-space:nowrap;
    font-family:${titleStyle.fontFamily};
    font-size:${titleStyle.fontSize};
    font-weight:${titleStyle.fontWeight};
  `;
  temp.textContent = `ifeel${word}.com`;
  document.body.appendChild(temp);

  const measuredWidth = temp.getBoundingClientRect().width;
  const isTooLong = measuredWidth > availableWidth;
  temp.remove();

  if (!isTooLong) {
    siteTitle.style.removeProperty("font-size");
    siteTitle.style.removeProperty("font-family");
    siteTitle.style.removeProperty("font-weight");
    return;
  }

  const baseFontSize = parseFloat(titleStyle.fontSize);
  const fittedSize = Math.max(
    14,
    baseFontSize * availableWidth / measuredWidth
  );
  siteTitle.style.fontSize = `${fittedSize}px`;
  siteTitle.style.fontFamily = "system-ui, -apple-system, sans-serif";
  siteTitle.style.fontWeight = "700";
}

function positionTitleSuffix() {
  const slotLeft = titleWordSlot.offsetLeft;
  const wordWidth = titleWord.offsetWidth;
  titleSuffix.style.left = `${slotLeft + wordWidth}px`;
}

function setTitleWord(word) {
  titleWordNext.textContent = word;
  titleWord.classList.remove("is-changing");
  titleWordNext.classList.remove("is-changing");
  void titleWord.offsetWidth;
  titleWord.classList.add("is-changing");
  titleWordNext.classList.add("is-changing");

  titleWord.addEventListener("animationend", () => {
    titleWord.textContent = titleWordNext.textContent;
    titleWord.classList.remove("is-changing");
    titleWordNext.classList.remove("is-changing");
  }, { once: true });
}

function animateTitle() {
  clearInterval(titleCycleInterval);
  clearTimeout(titleCycleTimeout);

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    titleWordSlot.classList.remove("is-ticking");
    titleWord.textContent = "insane";
    titleWord.classList.remove("is-changing");
    titleWordNext.textContent = "";
    titleWordNext.classList.remove("is-changing");
    positionTitleSuffix();
    titleSuffix.classList.remove("is-hidden");
    return;
  }

  let wordIndex = 0;

  titleWordSlot.classList.add("is-ticking");
  titleSuffix.classList.add("is-hidden");
  setTitleWord("insane");

  titleCycleInterval = setInterval(() => {
    setTitleWord(titleWords[wordIndex % titleWords.length]);
    wordIndex += 1;
  }, 110);

  titleCycleTimeout = setTimeout(() => {
    clearInterval(titleCycleInterval);
    const finalWord = getTimeAwareFinalWord();
    updateTitleWordStyle(finalWord);
    setTitleWord(finalWord);
    titleWord.addEventListener("animationend", () => {
      titleWordSlot.classList.remove("is-ticking");
      positionTitleSuffix();
      titleSuffix.classList.remove("is-hidden");
    }, { once: true });
  }, 600);
}

tabBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (btn.classList.contains("active")) return;

    const target = btn.dataset.tab;

    if (target === "pictures" &&
        diarySection.classList.contains("entry-open")) {
      finishClosingEntry(false);
    }

    tabBtns.forEach((b) => {
      const isActive = b === btn;
      b.classList.toggle("active", isActive);
      b.toggleAttribute("aria-current", isActive);
    });
    tabPanels.forEach((panel) => {
      panel.classList.toggle("active", panel.id === `tab-${target}`);
    });
    aboutToggle.setAttribute("aria-pressed", "false");

    window.scrollTo(0, 0);
    animateTitle();
  });
});

animateTitle();

siteTitle.addEventListener("click", animateTitle);
siteTitle.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;

  event.preventDefault();
  animateTitle();
});

function setTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = theme;
  themeToggle.textContent = isDark ? "Light mode" : "Dark mode";
  themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
  themeToggle.setAttribute("aria-pressed", String(isDark));
  localStorage.setItem("theme", theme);
}

const savedTheme = localStorage.getItem("theme");
const preferredTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
  ? "dark"
  : "light";
setTheme(savedTheme || preferredTheme);

themeToggle.addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

const siteFooter = document.querySelector(".site-footer");
let lastWindowScrollY = window.scrollY;
let lastEntryScrollTop = entryPane.scrollTop;

function updateFooterState(source = "window") {
  if (!siteFooter) return;

  let currentPosition;
  let maxPosition;
  let lastPosition;

  if (source === "entry") {
    currentPosition = entryPane.scrollTop;
    maxPosition = entryPane.scrollHeight - entryPane.clientHeight;
    lastPosition = lastEntryScrollTop;
    lastEntryScrollTop = currentPosition;
  } else {
    const doc = document.documentElement;
    currentPosition = window.scrollY;
    maxPosition = doc.scrollHeight - window.innerHeight;
    lastPosition = lastWindowScrollY;
    lastWindowScrollY = currentPosition;
  }

  const pageMaxPosition =
    document.documentElement.scrollHeight - window.innerHeight;
  const atBottom = source === "entry"
    ? window.scrollY >= pageMaxPosition - 4
    : maxPosition <= 4 || currentPosition >= maxPosition - 4;
  const scrollingDown = currentPosition > lastPosition &&
    currentPosition > 20;

  siteFooter.classList.toggle("at-bottom", atBottom);

  if (atBottom) {
    siteFooter.classList.remove("is-hidden");
  } else if (scrollingDown) {
    siteFooter.classList.add("is-hidden");
  } else {
    siteFooter.classList.remove("is-hidden");
  }
}

window.addEventListener("scroll", updateFooterState, { passive: true });
window.addEventListener("resize", updateFooterState, { passive: true });
entryPane.addEventListener("scroll", () => updateFooterState("entry"), {
  passive: true,
});

entryPane.addEventListener("scroll", () => {
  entryPaneHeader.classList.toggle(
    "show-sticky-title",
    entryPane.scrollTop > entryTitle.offsetTop + entryTitle.offsetHeight
  );
}, { passive: true });

window.addEventListener("scroll", () => {
  const isCompact = window.scrollY > 40;

  siteHeader.classList.toggle("is-compact", isCompact);
  document.documentElement.style.setProperty(
    "--header-height",
    isCompact ? "2.75rem" : "7.25rem"
  );

  if (window.matchMedia("(max-width: 900px)").matches) {
    const headerBottom = siteHeader.getBoundingClientRect().bottom;
    entryPaneHeader.classList.toggle(
      "show-sticky-title",
      entryTitle.getBoundingClientRect().top < headerBottom
    );
  }
}, { passive: true });

window.addEventListener("resize", () => {
  const initiallyCompact = window.scrollY > 40;
  siteHeader.classList.toggle("is-compact", initiallyCompact);
  document.documentElement.style.setProperty(
    "--header-height",
    initiallyCompact ? "2.75rem" : "7.25rem"
  );
}, { passive: true });

document.documentElement.style.setProperty(
  "--header-height",
  window.scrollY > 40 ? "2.75rem" : "7.25rem"
);
updateFooterState();

const galleryPosts = Object.values(
  galleryImages.reduce((collections, image) => {
    const collection = collections[image.collection] || {
      title: image.collection,
      images: [],
    };
    collection.images.push(image);
    collections[image.collection] = collection;
    return collections;
  }, {})
);

const galleryFeed = document.getElementById("gallery-feed");
const imageViewer = document.getElementById("image-viewer");
const imageViewerImage = document.getElementById("image-viewer-image");
const imageViewerClose = document.getElementById("image-viewer-close");
const imageViewerDate = document.getElementById("image-viewer-date");
const imageViewerLocation = document.getElementById("image-viewer-location");
const imageViewerTitle = document.getElementById("image-viewer-title");
const imageViewerCaption = document.getElementById("image-viewer-caption");

function renderGallery() {
  if (!galleryFeed) return;
  galleryFeed.innerHTML = "";

  galleryPosts.forEach((post) => {
    const article = document.createElement("article");
    article.className = "gallery-post";

    const isCollection = post.images.length > 1;

    const mediaHTML = post.images
      .map(
        (img) => `
        <div class="gallery-slide">
          <img
            src="gallery-preview/${img.src}"
            data-full-src="${img.src}"
            alt="${img.alt}"
            loading="lazy"
          />
        </div>`
      )
      .join("");

    article.innerHTML = `
      <div class="gallery-media ${isCollection ? "is-collection" : ""}">
        ${mediaHTML}
      </div>
      <div class="gallery-meta">
        <div class="gallery-meta-top">
          <div class="gallery-title-group">
            <h2 class="gallery-title"></h2>
            <p class="gallery-location"></p>
          </div>
          <span class="gallery-date"></span>
        </div>
        <p class="gallery-caption"></p>
        ${
          isCollection
            ? `<p class="gallery-count">${post.images.length} pictures</p>`
            : ""
        }
      </div>
    `;

    galleryFeed.appendChild(article);

    const media = article.querySelector(".gallery-media");
    const metaTitle = article.querySelector(".gallery-title");
    const metaDate = article.querySelector(".gallery-date");
    const metaLocation = article.querySelector(".gallery-location");
    const metaCaption = article.querySelector(".gallery-caption");

    const updateMeta = (image) => {
      metaTitle.textContent = image.title;
      metaDate.textContent = image.date;
      metaLocation.textContent = image.location;
      metaCaption.textContent = image.description;
    };

    const updateActiveSlide = () => {
      const mediaRect = media.getBoundingClientRect();
      const mediaCenter = mediaRect.left + mediaRect.width / 2;
      const slides = [...media.querySelectorAll(".gallery-slide")];
      const activeSlide = slides.reduce((closest, slide) => {
        const rect = slide.getBoundingClientRect();
        const distance = Math.abs(
          rect.left + rect.width / 2 - mediaCenter
        );
        return !closest || distance < closest.distance
          ? { slide, distance }
          : closest;
      }, null)?.slide;

      const activeImage = galleryImages.find(
        (image) => image.src === activeSlide?.querySelector("img")?.dataset.fullSrc
      );
      if (activeImage) updateMeta(activeImage);
    };

    updateMeta(post.images[0]);
    media.addEventListener("scroll", updateActiveSlide, { passive: true });
    updateActiveSlide();
  });

  galleryFeed.querySelectorAll(".gallery-slide img").forEach((image) => {
    image.addEventListener("click", () => {
      const imageRecord = galleryImages.find(
        (item) => item.src === image.dataset.fullSrc
      );
      imageViewerImage.src = image.dataset.fullSrc;
      imageViewerImage.alt = image.alt;
      imageViewerDate.textContent = imageRecord?.date || "";
      imageViewerLocation.textContent = imageRecord?.location || "";
      imageViewerTitle.textContent = imageRecord?.title || "";
      imageViewerCaption.textContent = imageRecord?.description || "";
      imageViewer.showModal();
      imageViewerImage.focus({ preventScroll: true });
    });
  });

  galleryFeed.querySelectorAll(".gallery-media").forEach((media) => {
    media.scrollLeft = 0;
  });
}

function closeImageViewer() {
  if (!imageViewer.open || imageViewer.classList.contains("is-closing")) return;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    imageViewer.close();
    return;
  }

  imageViewer.classList.add("is-closing");
}

imageViewer.addEventListener("animationend", (event) => {
  if (event.target !== imageViewer || event.animationName !== "image-viewer-exit") return;

  imageViewer.classList.remove("is-closing");
  imageViewer.close();
});

imageViewerClose.addEventListener("click", closeImageViewer);
imageViewer.addEventListener("click", (event) => {
  if (event.target === imageViewer) closeImageViewer();
});

renderGallery();