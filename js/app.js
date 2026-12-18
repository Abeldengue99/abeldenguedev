(() => {
  const profile = window.PORTFOLIO;
  const copy = window.PORTFOLIO_TEXT;
  let language = /\/en(?:\/|$)/i.test(window.location.pathname) ? "en" : "pt";
  let activeFilter = "all";
  let aboutExpanded = false;
  let revealObserver = null;
  let sectionAssemblyObserver = null;
  const sectionAssemblyTimes = new WeakMap();
  let introTimer = 0;
  let heroSequenceTimer = 0;
  let cinemaTimer = 0;
  let activeCinemaSection = null;
  let buildProgressFrame = 0;
  let animationSpeed = 1;
  let activeAssemblySection = null;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function escapeHtml(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }

  function safeUrl(value) {
    try {
      const url = new URL(value, window.location.href);
      return ["http:", "https:", "mailto:", "tel:"].includes(url.protocol) ? url.href : "#";
    } catch { return "#"; }
  }

  function assetUrl(value) {
    const cleanPath = String(value || "").replace(/^\.\//, "");
    const relativePath = /\/en(?:\/|$)/.test(window.location.pathname) ? `../${cleanPath}` : cleanPath;
    return new URL(relativePath, window.location.href).href;
  }

  function localized(value) {
    if (value && typeof value === "object") return value[language] || value.pt || "";
    return value || "";
  }

  function fillProfile() {
    $$('[data-profile="name"]').forEach(el => el.textContent = profile.name);
    const animatedName = $(".hero-copy h1 [data-profile='name']");
    animatedName.setAttribute("aria-label", profile.name);
    animatedName.innerHTML = [...profile.name].map((character, index) => `<span class="hero-letter" aria-hidden="true" style="--letter-delay:${(0.82 + index * 0.045).toFixed(2)}s">${escapeHtml(character === " " ? "\u00a0" : character)}</span>`).join("");
    $$('[data-profile="title"]').forEach(el => el.textContent = localized(profile.title));
    $$('[data-profile="location"]').forEach(el => el.textContent = profile.location);
    $$('[data-profile="intro"]').forEach(el => el.textContent = localized(profile.intro));
    const about = profile.about;
    $$('[data-profile="about"]').forEach(el => {
      if (about && typeof about === "object" && about.short) {
        el.innerHTML = `<span class="about-summary">${escapeHtml(localized(about.short))}</span><span class="about-more" id="about-more"${aboutExpanded ? "" : " hidden"}>${escapeHtml(localized(about.more))}</span>`;
      } else {
        el.textContent = localized(about);
      }
    });
    const aboutToggle = $("#about-toggle");
    if (aboutToggle) {
      aboutToggle.hidden = !(about && typeof about === "object" && localized(about.more));
      aboutToggle.setAttribute("aria-expanded", String(aboutExpanded));
      aboutToggle.querySelector("[data-about-toggle-label]").textContent = copy[language][aboutExpanded ? "aboutReadLess" : "aboutReadMore"];
      aboutToggle.querySelector("b").textContent = aboutExpanded ? "↗" : "↘";
    }
    $$('[data-profile-initials]').forEach(el => el.innerHTML = escapeHtml(profile.initials).replace(/\n/g, "<br>"));
    const email = safeUrl(`mailto:${profile.email}`);
    const emailLink = $("#email-link");
    const emailCta = $("#email-cta");
    emailLink.href = email; emailLink.textContent = profile.email;
    const whatsappNumber = String(profile.whatsapp || "").replace(/\D/g, "");
    const whatsappMessage = language === "pt"
      ? "Olá, Abel! Vi o teu portfólio e gostaria de conversar."
      : "Hello, Abel! I saw your portfolio and would like to get in touch.";
    emailCta.href = safeUrl(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`);
    emailCta.target = "_blank";
    emailCta.rel = "noopener noreferrer";
    document.title = `${profile.name} — ${localized(profile.title)}`;
  }

  function renderSkills() {
    $("#skill-list").innerHTML = profile.skills.map((skill, index) => `<span class="skill-chip" style="--skill-delay:${Math.min(index * 45, 420)}ms">${escapeHtml(localized(skill))}</span>`).join("");
  }

  function projectCategories() {
    return [...new Set(profile.projects.map(project => localized(project.category)).filter(Boolean))];
  }

  function renderFilters() {
    const filters = [{ key: "all", label: copy[language].all }, ...projectCategories().map(label => ({ key: label, label }))];
    $("#project-filters").innerHTML = filters.map(item => `<button class="filter-button${activeFilter === item.key ? " active" : ""}" type="button" data-filter="${escapeHtml(item.key)}" aria-pressed="${activeFilter === item.key}">${escapeHtml(item.label)}</button>`).join("");
  }

  function renderProjects() {
    const query = $("#project-search").value.trim().toLocaleLowerCase(language === "pt" ? "pt-AO" : "en");
    const projects = profile.projects.filter(project => {
      const category = localized(project.category);
      const haystack = [localized(project.title), localized(project.description), category, ...(project.tags || []).map(localized)].join(" ").toLocaleLowerCase(language === "pt" ? "pt-AO" : "en");
      return (activeFilter === "all" || category === activeFilter) && haystack.includes(query);
    });
    const palette = ["#f5a68c", "#9bb8ff", "#b9d76a", "#e5bdde", "#f0d166"];
    $("#project-grid").innerHTML = projects.map((project, index) => {
      const title = localized(project.title);
      const description = localized(project.description);
      const category = localized(project.category) || copy[language].category;
      const tags = (project.tags || []).map(tag => `<span class="project-tag">${escapeHtml(localized(tag))}</span>`).join("");
      const links = [project.url && `<a href="${escapeHtml(safeUrl(project.url))}" target="_blank" rel="noreferrer">${escapeHtml(copy[language].viewProject)} ↗</a>`, project.github && `<a href="${escapeHtml(safeUrl(project.github))}" target="_blank" rel="noreferrer">${escapeHtml(copy[language].sourceCode)} ↗</a>`, project.video && `<a href="${escapeHtml(safeUrl(project.video))}" target="_blank" rel="noreferrer">${escapeHtml(copy[language].watchDemo)} ↗</a>`].filter(Boolean).join("");
      const cover = project.image ? `<img class="project-cover" src="${escapeHtml(assetUrl(project.image))}" alt="${escapeHtml(title)}" loading="lazy" />` : "";
      return `<article class="project-card"><div class="project-visual" style="--card-bg:${escapeHtml(project.color || "#171423")};--card-accent:${escapeHtml(project.accent || palette[index % palette.length])}">${cover}<span class="project-art-index">${String(index + 1).padStart(2, "0")} / ${String(projects.length).padStart(2, "0")}</span><span class="project-art-stamp">${escapeHtml(project.stamp || "✳")}</span></div><div class="project-meta"><span class="project-category">${escapeHtml(category)}</span><span class="project-year">${escapeHtml(project.year || "")}</span></div><h3>${escapeHtml(title)}</h3><p class="project-description">${escapeHtml(description)}</p>${tags ? `<div class="project-tags">${tags}</div>` : ""}${links ? `<div class="project-links">${links}</div>` : ""}</article>`;
    }).join("");
    $("#no-projects").hidden = projects.length > 0;
    observeRevealNodes($$(".project-card", $("#project-grid")));
  }

  function renderTimeline(items) {
    return items.map((item, index) => {
      const responsibilities = (item.responsibilities || []).map(task => `<li>${escapeHtml(localized(task))}</li>`).join("");
      return `<article class="timeline-row"><span class="timeline-date">${escapeHtml(item.date || String(index + 1).padStart(2, "0"))}</span><div class="timeline-detail"><h3 class="timeline-title">${escapeHtml(localized(item.title))}</h3><span class="timeline-place">${escapeHtml(localized(item.place))}</span>${item.description ? `<p class="timeline-description">${escapeHtml(localized(item.description))}</p>` : ""}${responsibilities ? `<ul class="timeline-responsibilities">${responsibilities}</ul>` : ""}</div></article>`;
    }).join("");
  }

  function renderJourney() {
    $("#experience-list").innerHTML = renderTimeline(profile.experience || []);
    $("#education-list").innerHTML = renderTimeline(profile.education || []);
    $("#course-list").innerHTML = renderTimeline(profile.courses || []);
  }

  function renderSocial() {
    const phones = (profile.phones || []).map(phone => {
      const digits = phone.replace(/\D/g, "");
      const display = digits.length === 9 ? digits.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3") : phone;
      return `<a href="tel:${digits}">${escapeHtml(display)} ☎</a>`;
    });
    const socials = profile.social.map(link => `<a href="${escapeHtml(safeUrl(link.url))}" target="_blank" rel="noreferrer">${escapeHtml(link.label)} ↗</a>`);
    $("#social-links").innerHTML = [...phones, ...socials].join("");
  }

  function setLanguage(next) {
    language = next;
    document.documentElement.lang = next === "pt" ? "pt-AO" : "en";
    $$('[data-i18n]').forEach(el => {
      const value = copy[next][el.dataset.i18n];
      if (value) el.innerHTML = value;
    });
    $$('[data-i18n-placeholder]').forEach(el => el.placeholder = copy[next][el.dataset.i18nPlaceholder]);
    $(".language-switch").innerHTML = `${next === "pt" ? "EN" : "PT"} <span>↗</span>`;
    $(".language-switch").setAttribute("aria-label", next === "pt" ? "Mudar para inglês" : "Switch to Portuguese");
    fillProfile(); renderSkills(); renderFilters(); renderProjects(); renderJourney();
  }

  function observeRevealNodes(nodes) {
    nodes.forEach((node, index) => {
      node.classList.add("reveal-item");
      node.style.setProperty("--reveal-delay", `${Math.min(index * 90, 360)}ms`);
      if (revealObserver) revealObserver.observe(node);
    });
  }

  function setupScrollReveals() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) {
      $$(".work-section,.about-section,.journey-section,.contact-section,.timeline-row").forEach(node => node.classList.add("is-visible"));
      observeRevealNodes($$(".project-card"));
      $$(".reveal-item").forEach(node => node.classList.add("is-visible"));
      return;
    }
    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.01, rootMargin: "0px 0px -35px 0px" });
    observeRevealNodes($$(".work-section,.about-section,.journey-section,.contact-section,.timeline-row,.project-card"));
  }

  function triggerSectionAssembly(section) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const now = Date.now();
    if (now - (sectionAssemblyTimes.get(section) || 0) < 4800) return;
    sectionAssemblyTimes.set(section, now);
    startIntro(section);
  }

  function drawWireframes(section) {
    const layer = $("#build-wireframes");
    layer.replaceChildren();
    if (!section) return;
    const specs = {
      topo: [["header", ".site-header"], ["portfolio", ".hero-portfolio-label"], ["name", ".hero-copy h1"], ["portrait", ".hero-portrait"], ["introduction", ".hero-description"]],
      projetos: [["title", ".work-title-row"], ["filters", ".work-toolbar"], ["project1", ".project-card:nth-child(1)"], ["project2", ".project-card:nth-child(2)"], ["project3", ".project-card:nth-child(3)"], ["searchBox", ".search-box"]],
      sobre: [["title", ".about-main h2"], ["biography", ".about-copy"], ["skills", ".skill-list"]],
      trajetoria: [["journey", ".journey-heading"], ["experienceLabel", ".journey-group:nth-child(1)"], ["educationLabel", ".journey-group:nth-child(2)"], ["coursesLabel", ".journey-group:nth-child(3)"]],
      contato: [["contact", ".contact-top"], ["message", ".contact-content h2"], ["email", ".contact-side"], ["socials", ".contact-bottom"]]
    };
    (specs[section.id] || []).forEach(([labelKey, selector], index) => {
      const element = section.id === "topo" && selector === ".site-header" ? $(selector) : section.querySelector(selector);
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const left = Math.max(0, rect.left);
      const top = Math.max(0, rect.top);
      const right = Math.min(window.innerWidth, rect.right);
      const bottom = Math.min(window.innerHeight, rect.bottom);
      if (right - left < 28 || bottom - top < 20) return;
      const box = document.createElement("div");
      box.className = "build-wire-box";
      box.style.left = `${left}px`;
      box.style.top = `${top}px`;
      box.style.width = `${right - left}px`;
      box.style.height = `${bottom - top}px`;
      box.style.setProperty("--wire-delay", `${index * 85}ms`);
      const tag = document.createElement("span");
      tag.className = "wire-label";
      tag.textContent = copy[language][labelKey] || labelKey;
      const size = document.createElement("span");
      size.className = "wire-size";
      size.textContent = `${Math.round(right - left)} x ${Math.round(bottom - top)}`;
      box.append(tag, size);
      layer.appendChild(box);
    });
  }
  function animateBuildProgress(duration) {
    window.cancelAnimationFrame(buildProgressFrame);
    const start = performance.now();
    const update = now => {
      const progress = Math.min(1, (now - start) / duration);
      const layers = Math.max(1, Math.round(progress * 243));
      const agents = Math.round(18 + progress * 11);
      $(".layer-count").innerHTML = `<b id="layer-count">${layers}</b> / 243 ${copy[language].layerLabel}`;
      $("#agent-count").textContent = `${agents} ${copy[language].agentLabel}`;
      $("#hud-progress-fill").style.width = `${progress * 100}%`;
      $("#build-progress").style.width = `${progress * 100}%`;
      if (progress < 1 && !$("#build-intro").classList.contains("is-gone")) buildProgressFrame = window.requestAnimationFrame(update);
    };
    buildProgressFrame = window.requestAnimationFrame(update);
  }

  function getVisibleSection() {
    const candidates = [$("#projetos"), $("#sobre"), $("#trajetoria"), $("#contato")].filter(Boolean);
    return candidates.find(section => {
      const rect = section.getBoundingClientRect();
      return rect.top < window.innerHeight * 0.62 && rect.bottom > window.innerHeight * 0.3;
    }) || $("#topo");
  }

  function setupSectionAssemblyObserver() {
    if (sectionAssemblyObserver || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    sectionAssemblyObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) triggerSectionAssembly(entry.target);
      });
    }, { threshold: 0.01 });
    $$("#projetos,#sobre,#trajetoria,#contato").forEach(section => sectionAssemblyObserver.observe(section));
  }

  function setupScrollProgress() {
    const bar = $("#scroll-progress span");
    let framePending = false;
    const update = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
      bar.style.transform = `scaleX(${Math.max(0, Math.min(1, progress))})`;
      framePending = false;
    };
    window.addEventListener("scroll", () => {
      if (framePending) return;
      framePending = true;
      window.requestAnimationFrame(update);
    }, { passive: true });
    update();
  }

  function setupCinematicPointerMotion() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const hero = $(".hero");
    hero.addEventListener("pointermove", event => {
      const rect = hero.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      hero.style.setProperty("--pointer-x", `${x * 100}%`);
      hero.style.setProperty("--pointer-y", `${y * 100}%`);
      hero.style.setProperty("--parallax-x", `${(x - 0.5) * 12}px`);
      hero.style.setProperty("--parallax-y", `${(y - 0.5) * 9}px`);
      hero.style.setProperty("--photo-x", `${(0.5 - x) * 8}px`);
      hero.style.setProperty("--photo-y", `${(0.5 - y) * 8}px`);
    });
    hero.addEventListener("pointerleave", () => {
      ["--parallax-x", "--parallax-y", "--photo-x", "--photo-y"].forEach(name => hero.style.setProperty(name, "0px"));
      hero.style.setProperty("--pointer-x", "50%");
      hero.style.setProperty("--pointer-y", "44%");
    });

    const projectGrid = $("#project-grid");
    projectGrid.addEventListener("pointermove", event => {
      const card = event.target.closest(".project-card");
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      card.style.setProperty("--tilt-x", `${(x - 0.5) * 7}deg`);
      card.style.setProperty("--tilt-y", `${(0.5 - y) * 7}deg`);
      card.style.setProperty("--shine-x", `${x * 100}%`);
      card.style.setProperty("--shine-y", `${y * 100}%`);
      card.classList.add("tilt-active");
    });
    projectGrid.addEventListener("pointerout", event => {
      const card = event.target.closest(".project-card");
      if (!card || card.contains(event.relatedTarget)) return;
      card.classList.remove("tilt-active");
      card.style.removeProperty("--tilt-x");
      card.style.removeProperty("--tilt-y");
    });

    $$(".button-primary,.button-lime,.header-cta").forEach(button => {
      button.addEventListener("pointermove", event => {
        const rect = button.getBoundingClientRect();
        button.style.setProperty("--magnet-x", `${((event.clientX - rect.left) / rect.width - 0.5) * 5}px`);
        button.style.setProperty("--magnet-y", `${((event.clientY - rect.top) / rect.height - 0.5) * 5}px`);
      });
      button.addEventListener("pointerleave", () => {
        button.style.setProperty("--magnet-x", "0px");
        button.style.setProperty("--magnet-y", "0px");
      });
    });
  }

  function finishIntro() {
    window.clearTimeout(introTimer);
    window.cancelAnimationFrame(buildProgressFrame);
    const completedSection = activeAssemblySection;
    const homeWasBuilt = activeAssemblySection?.id === "topo";
    const intro = $("#build-intro");
    intro.classList.remove("is-running");
    intro.classList.add("is-gone");
    intro.setAttribute("aria-hidden", "true");
    document.body.classList.remove("intro-playing");
    document.body.classList.add("intro-finished");
    if (activeAssemblySection) activeAssemblySection.classList.remove("is-being-built");
    activeAssemblySection = null;
    window.clearTimeout(cinemaTimer);
    if (activeCinemaSection) activeCinemaSection.classList.remove("cinema-reveal");
    activeCinemaSection = null;
    if (completedSection && completedSection.id !== "topo") {
      completedSection.classList.remove("cinema-reveal");
      void completedSection.offsetWidth;
      completedSection.classList.add("cinema-reveal");
      activeCinemaSection = completedSection;
      cinemaTimer = window.setTimeout(() => {
        completedSection.classList.remove("cinema-reveal");
        activeCinemaSection = null;
        cinemaTimer = 0;
      }, 2200);
    }
    if (homeWasBuilt && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.body.classList.remove("hero-sequence");
      void document.body.offsetWidth;
      document.body.classList.add("hero-sequence");
      heroSequenceTimer = window.setTimeout(() => {
        document.body.classList.remove("hero-sequence");
        heroSequenceTimer = 0;
      }, 3700);
    }
    $("#replay-intro").hidden = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setupSectionAssemblyObserver();
  }

  function startIntro(section = null) {
    window.clearTimeout(introTimer);
    window.clearTimeout(heroSequenceTimer);
    window.clearTimeout(cinemaTimer);
    heroSequenceTimer = 0;
    cinemaTimer = 0;
    if (activeCinemaSection) activeCinemaSection.classList.remove("cinema-reveal");
    activeCinemaSection = null;
    window.cancelAnimationFrame(buildProgressFrame);
    if (activeAssemblySection) activeAssemblySection.classList.remove("is-being-built");
    activeAssemblySection = section;
    document.body.classList.remove("hero-sequence");
    if (activeAssemblySection) activeAssemblySection.classList.add("is-being-built");
    const buildLabels = {
      topo: "buildHome",
      projetos: "buildProjects",
      sobre: "buildAbout",
      trajetoria: "buildJourney",
      contato: "buildContact"
    };
    $("#build-message").textContent = copy[language][buildLabels[activeAssemblySection?.id] || "buildHome"];
    drawWireframes(activeAssemblySection || getVisibleSection());
    $("#layer-count").textContent = "1";
    $("#agent-count").textContent = `18 ${copy[language].agentLabel}`;
    $("#hud-progress-fill").style.width = "0%";
    $("#build-progress").style.width = "0%";
    const intro = $("#build-intro");
    document.body.classList.remove("intro-finished");
    document.body.classList.remove("intro-playing");
    void document.body.offsetWidth;
    document.body.classList.add("intro-playing");
    $("#replay-intro").hidden = true;
    intro.classList.remove("is-gone", "is-running");
    intro.setAttribute("aria-hidden", "false");
    void intro.offsetWidth;
    const baseDuration = window.matchMedia("(max-width:640px)").matches ? 2700 : 4300;
    const duration = baseDuration / animationSpeed;
    intro.style.setProperty("--build-duration", `${duration}ms`);
    intro.classList.add("is-running");
    animateBuildProgress(duration - 250);
    introTimer = window.setTimeout(finishIntro, duration);
  }

  $("#project-filters").addEventListener("click", event => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    activeFilter = button.dataset.filter; renderFilters(); renderProjects();
  });
  $("#project-search").addEventListener("input", renderProjects);
  $("#about-toggle").addEventListener("click", event => {
    aboutExpanded = !aboutExpanded;
    const more = $("#about-more");
    more.hidden = !aboutExpanded;
    event.currentTarget.setAttribute("aria-expanded", String(aboutExpanded));
    event.currentTarget.querySelector("[data-about-toggle-label]").textContent = copy[language][aboutExpanded ? "aboutReadLess" : "aboutReadMore"];
    event.currentTarget.querySelector("b").textContent = aboutExpanded ? "↗" : "↘";
  });
  $("#skip-intro").addEventListener("click", finishIntro);
  $("#replay-intro").addEventListener("click", () => startIntro(getVisibleSection()));
  $("#build-restart").addEventListener("click", () => startIntro(activeAssemblySection || getVisibleSection()));
  $("#build-speed").addEventListener("click", event => {
    const speeds = [1, 1.5, 2];
    animationSpeed = speeds[(speeds.indexOf(animationSpeed) + 1) % speeds.length];
    event.currentTarget.textContent = `${animationSpeed}×`;
    event.currentTarget.setAttribute("aria-label", `${copy[language].animationSpeed}: ${animationSpeed}×`);
    if (!$("#build-intro").classList.contains("is-gone")) startIntro(activeAssemblySection || getVisibleSection());
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !$("#build-intro").classList.contains("is-gone")) finishIntro();
  });
  function languageUrl(next) {
    const url = new URL(window.location.href);
    const englishPath = url.pathname.match(/^(.*\/)en(?:\/index\.html?)?\/?$/i);
    let rootPath = englishPath ? englishPath[1] : url.pathname.replace(/index\.html?$/i, "");
    if (!rootPath.endsWith("/")) rootPath += "/";
    url.pathname = `${rootPath}${next === "en" ? "en/" : ""}index.html`;
    return url.href;
  }
  $(".language-switch").addEventListener("click", () => {
    const next = language === "pt" ? "en" : "pt";
    window.location.assign(languageUrl(next));
  });
  $(".menu-toggle").addEventListener("click", event => {
    const open = document.body.classList.toggle("menu-open");
    event.currentTarget.setAttribute("aria-expanded", String(open));
    event.currentTarget.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
  });
  $$(".main-nav a").forEach(link => link.addEventListener("click", () => {
    document.body.classList.remove("menu-open");
    $(".menu-toggle").setAttribute("aria-expanded", "false");
  }));
  $$('a[href^="#"]').forEach(link => link.addEventListener("click", () => {
    const target = document.querySelector(link.getAttribute("href"));
    if (target && target.matches(".section-wrap")) window.setTimeout(() => triggerSectionAssembly(target), 420);
  }));
  const footerYear = $("#year");
  if (footerYear) footerYear.textContent = new Date().getFullYear();
  fillProfile(); renderSkills(); renderFilters(); renderProjects(); renderJourney(); renderSocial();
  setLanguage(/\/en(?:\/|$)/.test(window.location.pathname) ? "en" : "pt");
  setupScrollReveals();
  setupScrollProgress();
  setupCinematicPointerMotion();
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) {
    $("#build-intro").classList.add("is-gone");
    $("#build-intro").setAttribute("aria-hidden", "true");
  } else {
    startIntro($("#topo"));
  }
})();
