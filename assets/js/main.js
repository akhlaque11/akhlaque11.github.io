const header = document.querySelector("[data-header]");
const nav = document.querySelector("[data-nav]");
const navToggle = document.querySelector("[data-nav-toggle]");
const navLinks = Array.from(document.querySelectorAll(".site-nav a"));
const year = document.querySelector("[data-year]");

if (year) {
  year.textContent = new Date().getFullYear();
}

const setHeaderState = () => {
  if (!header) return;
  header.classList.toggle("is-scrolled", window.scrollY > 12);
};

setHeaderState();
window.addEventListener("scroll", setHeaderState, { passive: true });

if (navToggle && nav && header) {
  navToggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("is-open");
    document.body.classList.toggle("nav-open", isOpen);
    header.classList.toggle("is-open", isOpen);
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      document.body.classList.remove("nav-open");
      header.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });
}

const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

if ("IntersectionObserver" in window && sections.length) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const active = `.site-nav a[href="#${entry.target.id}"]`;
        navLinks.forEach((link) => link.classList.toggle("is-active", link.matches(active)));
      });
    },
    { rootMargin: "-45% 0px -45% 0px", threshold: 0.01 }
  );

  sections.forEach((section) => observer.observe(section));
}

const revealItems = document.querySelectorAll(
  ".section, .project-card, .skill-card, .service-card, .timeline-item, .about-panel, .review-card"
);

if ("IntersectionObserver" in window && revealItems.length) {
  document.body.classList.add("reveal-ready");

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.08 }
  );

  revealItems.forEach((item) => revealObserver.observe(item));
}

const reviewCarousel = document.querySelector("[data-review-carousel]");

if (reviewCarousel) {
  const track = reviewCarousel.querySelector("[data-review-track]");
  const prev = reviewCarousel.querySelector("[data-review-prev]");
  const next = reviewCarousel.querySelector("[data-review-next]");

  const updateReviewControls = () => {
    if (!track || !prev || !next) return;
    const maxScroll = track.scrollWidth - track.clientWidth - 2;
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= maxScroll;
  };

  const scrollReviews = (direction) => {
    if (!track) return;
    const firstCard = track.querySelector(".review-card");
    const gap = 22;
    const cardWidth = firstCard ? firstCard.getBoundingClientRect().width + gap : track.clientWidth;
    track.scrollBy({ left: direction * cardWidth, behavior: "smooth" });
  };

  if (track && prev && next) {
    prev.addEventListener("click", () => scrollReviews(-1));
    next.addEventListener("click", () => scrollReviews(1));
    track.addEventListener("scroll", updateReviewControls, { passive: true });
    window.addEventListener("resize", updateReviewControls);
    updateReviewControls();
  }
}
