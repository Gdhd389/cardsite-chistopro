const toolNames = [
  "Инвентарь и средства",
  "Пылесос и насадки",
  "Спрей и микрофибра",
  "Чек-лист уборки",
];

function mountWorkflow(track) {
  const instructions = track.parentElement?.querySelector("[data-workflow-instructions]");
  const layout = track.querySelector(".workflow-layout");
  const stage = track.querySelector("[data-workflow-stage]");
  const sceneHost = track.querySelector("[data-workflow-scene]");
  const counter = track.querySelector("[data-workflow-count]");
  const instrument = track.querySelector("[data-workflow-tool]");
  const details = track.querySelector("[data-workflow-details]");
  const steps = [...track.querySelectorAll("[data-workflow-step]")];
  const segments = [...track.querySelectorAll(".workflow-segments > span")];
  const descriptions = steps.map((step) => step.querySelector(".workflow-step-text > span").textContent);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let scene;
  let pinned = false;
  let stickyTop = 0;
  let travel = 0;
  let frame = 0;
  let progress = 0;
  let phase = -1;

  function setFrame(value) {
    const nextProgress = Math.max(0, Math.min(value, 1));
    if (phase >= 0 && nextProgress === progress) return;
    progress = nextProgress;
    const scaled = progress * steps.length;
    const nextPhase = Math.min(Math.floor(scaled), steps.length - 1);
    stage.style.setProperty("--workflow-story-progress", progress.toFixed(4));
    stage.style.setProperty("--workflow-phase-progress", (scaled - nextPhase).toFixed(4));

    if (nextPhase !== phase) {
      phase = nextPhase;
      stage.dataset.phase = phase;
      counter.textContent = String(phase + 1).padStart(2, "0");
      instrument.textContent = toolNames[phase];
      details.textContent = descriptions[phase];

      steps.forEach((step, index) => {
        if (index === phase) step.setAttribute("aria-current", "step");
        else step.removeAttribute("aria-current");
      });
      segments.forEach((segment, index) => {
        segment.classList.toggle("is-complete", index < phase);
        segment.classList.toggle("is-current", index === phase);
      });
    }

    scene?.setProgress(progress, phase);
  }

  function updateFromScroll() {
    frame = 0;
    if (pinned) setFrame((stickyTop - track.getBoundingClientRect().top) / travel);
  }

  function onScroll() {
    if (pinned && !frame) frame = requestAnimationFrame(updateFromScroll);
  }

  function updateLayout() {
    stickyTop = Number.parseFloat(getComputedStyle(track).getPropertyValue("--workflow-sticky-top")) || 0;
    const height = layout.offsetHeight;
    pinned = !reduceMotion.matches && height + stickyTop + 8 <= window.innerHeight;
    track.style.setProperty("--workflow-layout-height", `${height}px`);
    track.classList.toggle("is-pinned", pinned);
    travel = Math.max(track.offsetHeight - height, 1);
    if (instructions) {
      const message = pinned
        ? "Прокрутите страницу или выберите этап, чтобы увидеть, как специалист работает у вас дома."
        : "Выберите этап, чтобы увидеть, как специалист работает у вас дома.";
      if (instructions.textContent !== message) instructions.textContent = message;
    }
    onScroll();
  }

  steps.forEach((step, index) => {
    step.addEventListener("click", () => {
      const selectedProgress = (index + 0.45) / steps.length;
      if (pinned) {
        const start = window.scrollY + track.getBoundingClientRect().top - stickyTop;
        window.scrollTo({ top: start + selectedProgress * travel, behavior: "smooth" });
      } else {
        setFrame(selectedProgress);
      }
    });
  });

  track.classList.add("is-enhanced");
  setFrame(0);
  updateLayout();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", updateLayout, { passive: true });
  reduceMotion.addEventListener("change", updateLayout);
  if ("ResizeObserver" in window) new ResizeObserver(updateLayout).observe(layout);

  let started = false;
  async function loadScene() {
    if (started) return;
    started = true;
    try {
      const { mountScene } = await import("./scene.js?v=2");
      scene = mountScene(sceneHost);
      scene?.setProgress(progress, phase);
    } catch (error) {
      console.warn("3D-сцену уборки заменяет упрощённая визуализация.", error);
    }
  }

  if ("IntersectionObserver" in window) {
    const preloader = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        preloader.disconnect();
        void loadScene();
      }
    }, { rootMargin: "400px 0px" });
    preloader.observe(track);
  } else {
    void loadScene();
  }
}

document.querySelectorAll("[data-workflow]").forEach(mountWorkflow);
