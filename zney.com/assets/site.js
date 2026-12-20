(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const setupNav = () => {
    const toggle = document.querySelector(".nav-toggle");
    const nav = document.getElementById("site-nav");
    if (!toggle || !nav) {
      return;
    }

    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
      nav.classList.toggle("is-open", open);
    };

    toggle.addEventListener("click", (event) => {
      event.stopPropagation();
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    document.addEventListener("click", (event) => {
      if (toggle.getAttribute("aria-expanded") !== "true") {
        return;
      }
      if (!nav.contains(event.target) && !toggle.contains(event.target)) {
        setOpen(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 960) {
        setOpen(false);
      }
    });
  };

  const setupReveal = () => {
    const items = Array.from(document.querySelectorAll(".reveal"));
    if (items.length === 0) {
      return;
    }

    if (reducedMotion.matches || !("IntersectionObserver" in window)) {
      items.forEach((item) => item.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -6% 0px" }
    );

    items.forEach((item) => observer.observe(item));
  };

  const copyText = async (text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Ниже используется запасной способ через скрытое поле.
    }

    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.left = "0";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    area.remove();
    return copied;
  };

  const setupCopy = () => {
    const buttons = Array.from(document.querySelectorAll("[data-copy]"));
    if (buttons.length === 0) {
      return;
    }

    const status = document.getElementById("copy-status");

    buttons.forEach((button) => {
      if (!button.dataset.label) {
        button.dataset.label = button.textContent.trim();
      }
      let timer = 0;

      button.addEventListener("click", async () => {
        const ok = await copyText(button.dataset.copy || "");
        window.clearTimeout(timer);
        button.textContent = ok ? "Скопировано" : "Не удалось";
        button.classList.toggle("is-copied", ok);
        if (status) {
          status.textContent = ok ? "Текст скопирован в буфер обмена" : "Не удалось скопировать текст";
        }
        timer = window.setTimeout(() => {
          button.textContent = button.dataset.label;
          button.classList.remove("is-copied");
        }, 2000);
      });
    });
  };

  const setupDust = () => {
    const canvas = document.getElementById("dust");
    if (!(canvas instanceof HTMLCanvasElement)) {
      return;
    }

    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }

    let width = 0;
    let height = 0;
    let particles = [];
    let frameId = 0;
    let lastTime = 0;

    const makeParticles = () => {
      const total = Math.max(34, Math.min(66, Math.round((width * height) / 24000)));
      particles = Array.from({ length: total }, () => {
        const warm = Math.random() < 0.62;
        const radius = 0.7 + Math.random() * 1.7;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          radius,
          vx: (Math.random() - 0.5) * 7,
          vy: -1.2 - Math.random() * 6.5,
          alpha: 0.17 + Math.random() * 0.3,
          color: warm ? "254, 253, 189" : "214, 242, 205",
          phase: Math.random() * Math.PI * 2,
          wobbleSpeed: 0.25 + Math.random() * 0.55,
          twinkleSpeed: 0.4 + Math.random() * 0.9
        };
      });
    };

    const draw = (time, delta) => {
      context.clearRect(0, 0, width, height);

      for (const particle of particles) {
        if (delta > 0) {
          particle.x += (particle.vx + Math.sin(time * 0.001 * particle.wobbleSpeed + particle.phase) * 2.2) * delta;
          particle.y += particle.vy * delta;
        }

        if (particle.y < -12) {
          particle.y = height + 12;
          particle.x = Math.random() * width;
        }
        if (particle.y > height + 12) {
          particle.y = -12;
        }
        if (particle.x < -12) {
          particle.x = width + 12;
        }
        if (particle.x > width + 12) {
          particle.x = -12;
        }

        const twinkle = 0.74 + 0.26 * Math.sin(time * 0.001 * particle.twinkleSpeed + particle.phase);
        const alpha = particle.alpha * twinkle;

        if (particle.radius > 1.85) {
          context.beginPath();
          context.arc(particle.x, particle.y, particle.radius * 2.8, 0, Math.PI * 2);
          context.fillStyle = `rgba(${particle.color}, ${alpha * 0.16})`;
          context.fill();
        }

        context.beginPath();
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(${particle.color}, ${alpha})`;
        context.fill();
      }
    };

    const tick = (time) => {
      const delta = lastTime === 0 ? 0 : Math.min(0.05, (time - lastTime) / 1000);
      lastTime = time;
      draw(time, delta);
      frameId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (frameId || reducedMotion.matches || document.hidden) {
        return;
      }
      lastTime = 0;
      frameId = window.requestAnimationFrame(tick);
    };

    const stop = () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };

    const resize = () => {
      stop();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      makeParticles();
      draw(0, 0);
      start();
    };

    let resizeTimer = 0;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 120);
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stop();
      } else if (reducedMotion.matches) {
        draw(0, 0);
      } else {
        start();
      }
    });

    reducedMotion.addEventListener("change", () => {
      stop();
      draw(0, 0);
      start();
    });

    resize();
  };

  const setupVideos = () => {
    const videos = Array.from(document.querySelectorAll(".video-player"));
    if (videos.length === 0) {
      return;
    }

    const playVideo = (video) => {
      if (reducedMotion.matches || document.hidden) {
        return;
      }
      const promise = video.play();
      if (promise && typeof promise.catch === "function") {
        promise.catch(() => {});
      }
    };

    videos.forEach((video) => {
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.addEventListener("canplay", () => playVideo(video));
      playVideo(video);
    });

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && !reducedMotion.matches) {
        videos.forEach(playVideo);
      }
    });

    reducedMotion.addEventListener("change", () => {
      if (reducedMotion.matches) {
        videos.forEach((video) => video.pause());
      } else {
        videos.forEach(playVideo);
      }
    });
  };

  setupNav();
  setupReveal();
  setupCopy();
  setupDust();
  setupVideos();
})();
