document.documentElement.classList.remove("no-js");

const toggle = document.querySelector(".menu-toggle");
const nav = document.querySelector("nav");

if (toggle && nav) {
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function setupPlayer(root) {
  const video = root.querySelector("video");
  const play = root.querySelector(".player-play");
  const seek = root.querySelector(".player-seek");
  const time = root.querySelector(".player-time");
  if (!video || !play || !seek || !time) return;

  const max = Number(seek.max) || 1000;
  let dragging = false;
  let resumeAfterSeek = false;

  const duration = () => {
    const d = video.duration;
    return Number.isFinite(d) && d > 0 ? d : 0;
  };

  const syncTime = () => {
    const d = duration();
    time.textContent = `${formatTime(video.currentTime)} / ${formatTime(d)}`;
    if (!dragging && d > 0) {
      seek.value = String(Math.round((video.currentTime / d) * max));
    }
  };

  const seekTo = (value) => {
    const d = duration();
    if (d <= 0) return;
    video.currentTime = (Number(value) / max) * d;
  };

  const setPlaying = () => {
    play.textContent = video.paused ? "Play" : "Pause";
    play.setAttribute("aria-label", video.paused ? "Play" : "Pause");
    root.classList.toggle("is-playing", !video.paused);
  };

  play.addEventListener("click", () => {
    if (video.paused) video.play();
    else video.pause();
  });

  video.addEventListener("click", () => {
    if (video.paused) video.play();
    else video.pause();
  });

  video.addEventListener("play", setPlaying);
  video.addEventListener("pause", setPlaying);
  video.addEventListener("ended", setPlaying);
  video.addEventListener("timeupdate", syncTime);
  video.addEventListener("loadedmetadata", syncTime);
  video.addEventListener("durationchange", syncTime);
  video.addEventListener("progress", syncTime);

  const beginSeek = () => {
    dragging = true;
    resumeAfterSeek = !video.paused;
    video.pause();
  };

  const applySeek = (event) => {
    seekTo(event.target.value);
    syncTime();
  };

  const endSeek = (event) => {
    seekTo(event.target.value);
    dragging = false;
    syncTime();
    if (resumeAfterSeek) video.play();
  };

  seek.addEventListener("pointerdown", beginSeek);
  seek.addEventListener("input", applySeek);
  seek.addEventListener("change", endSeek);
  seek.addEventListener("pointerup", endSeek);

  setPlaying();
  syncTime();
}

document.querySelectorAll("[data-player]").forEach(setupPlayer);

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const revealItems = document.querySelectorAll(".reveal");

if (reduceMotion) {
  revealItems.forEach((el) => el.classList.add("is-in"));
} else {
  document.querySelectorAll(".project-card.reveal").forEach((el, i) => {
    el.style.transitionDelay = `${i * 90}ms`;
  });
  document.querySelectorAll(".about-block.reveal").forEach((el, i) => {
    el.style.transitionDelay = `${i * 90}ms`;
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.16, rootMargin: "0px 0px -8% 0px" }
  );

  revealItems.forEach((el) => observer.observe(el));
}
