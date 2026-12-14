(() => {
  // Paste the Site Code endpoint from GoatCounter here to enable analytics.
  const GOATCOUNTER_ENDPOINT = "https://meberlein.goatcounter.com/count";
  const endpointPattern = /^https:\/\/[^/]+\/count\/?$/;

  if (!endpointPattern.test(GOATCOUNTER_ENDPOINT)) return;

  const pendingEvents = [];
  const trackedSections = new Set();
  const startedVideos = new WeakSet();

  window.goatcounter = window.goatcounter || {};

  function sendEvent(name, title) {
    const event = {
      path: name,
      title,
      event: true,
      no_session: true
    };
    if (typeof window.goatcounter.count === "function") {
      window.goatcounter.count(event);
    } else {
      pendingEvents.push(event);
    }
  }

  function flushPendingEvents() {
    if (typeof window.goatcounter.count !== "function") return;
    while (pendingEvents.length) window.goatcounter.count(pendingEvents.shift());
  }

  function slug(value) {
    return value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 70) || "content";
  }

  function sectionTitle(section) {
    const heading = section.querySelector("h1, h2, h3");
    return (heading?.textContent || section.getAttribute("aria-label") || section.id || "Section").trim();
  }

  function recordSection(section) {
    if (!section.id || trackedSections.has(section.id)) return;
    trackedSections.add(section.id);
    sendEvent(`section-${slug(section.id)}`, `Section viewed: ${sectionTitle(section)}`);
  }

  function isVisible(section) {
    const rect = section.getBoundingClientRect();
    const visibleHeight = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
    const referenceHeight = Math.min(rect.height, window.innerHeight);
    return referenceHeight > 0 && visibleHeight / referenceHeight >= 0.35;
  }

  function recordVisibleSections() {
    document.querySelectorAll("main > section.screen").forEach(section => {
      if (isVisible(section)) recordSection(section);
    });
  }

  const sectionElements = [...document.querySelectorAll("main > section.screen")];
  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const referenceHeight = Math.min(entry.boundingClientRect.height, window.innerHeight);
        if (referenceHeight > 0 && entry.intersectionRect.height / referenceHeight >= 0.35) {
          recordSection(entry.target);
        }
      });
    }, { threshold: [0, 0.35, 0.6] });
    sectionElements.forEach(section => sectionObserver.observe(section));
  } else {
    window.addEventListener("scroll", recordVisibleSections, { passive: true });
  }

  document.querySelectorAll("details").forEach(group => {
    group.addEventListener("toggle", () => {
      if (!group.open) return;
      const summary = group.querySelector(":scope > summary");
      sendEvent(`group-${slug(summary?.textContent || "content")}`, `Opened content group: ${(summary?.textContent || "Content").trim()}`);
    });
  });

  document.addEventListener("click", event => {
    const projectButton = event.target.closest(".project-toggle");
    const projectMark = event.target.closest(".project-feature-mark");
    if (projectButton && projectButton.getAttribute("aria-expanded") !== "true") {
      const name = projectButton.dataset.projectName || projectButton.querySelector(".project-toggle-label")?.textContent || "Project";
      sendEvent(`project-${slug(name)}`, `Opened project: ${name.trim()}`);
    } else if (projectMark) {
      sendEvent("project-metasuit", "Opened project: MetaSuit");
    }

    const hobbyTab = event.target.closest(".hobby-tab");
    if (hobbyTab) {
      const name = hobbyTab.dataset.label || hobbyTab.getAttribute("aria-label") || "Hobby";
      sendEvent(`hobby-${slug(name)}`, `Selected hobby: ${name}`);
    }
  }, true);

  document.querySelectorAll("video").forEach(video => {
    video.addEventListener("play", () => {
      if (startedVideos.has(video)) return;
      startedVideos.add(video);
      const caption = video.closest("figure")?.querySelector("figcaption")?.textContent;
      const title = (video.getAttribute("aria-label") || caption || "Video").trim();
      sendEvent(`video-${slug(title)}`, `Started video: ${title}`);
    });
  });

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://gc.zgo.at/count.js";
  script.setAttribute("data-goatcounter", GOATCOUNTER_ENDPOINT);
  script.addEventListener("load", () => {
    flushPendingEvents();
    recordVisibleSections();
  });
  document.head.append(script);
})();
