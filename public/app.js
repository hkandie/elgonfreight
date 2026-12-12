/* ELGON Freight site script */
(() => {
  // ------------------------------------------------------------------
  // CONFIG: where quote requests go.
  // FORM_ENDPOINT: a form backend URL, e.g. https://formspree.io/f/xxxxxxx
  //   (Formspree, Getform, Basin, etc. all accept a JSON POST).
  // QUOTE_EMAIL: fallback; if no endpoint is set, the form opens the
  //   visitor's email app with the quote pre-filled to this address.
  // ------------------------------------------------------------------
  const FORM_ENDPOINT = "";
  const QUOTE_EMAIL = "joe.kipnusu@elgonfreight.com";
  const PHONE = "515-447-8262";

  document.getElementById("year").textContent = new Date().getFullYear();

  // ---------- Mobile nav ----------
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  const setOpen = (open) => {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  toggle.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });

  // ---------- Active nav link on scroll ----------
  const links = [...nav.querySelectorAll('a[href^="#"]:not(.btn)')];
  const byId = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((a) => a.classList.remove("active"));
      const a = byId.get(en.target.id);
      if (a) a.classList.add("active");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("main section[id]").forEach((s) => spy.observe(s));

  // ---------- Service-area tile map ----------
  // Tile-grid cartogram of the central US (rows × 7 cols).
  const grid = [
    ["ID", "MT", "ND", "MN", "IL", "WI", "MI"],
    ["NV", "WY", "SD", "IA", "IN", "OH", "PA"],
    ["UT", "CO", "NE", "MO", "KY", "WV", "VA"],
    ["AZ", "NM", "KS", "AR", "TN", "NC", "SC"],
  ];
  const core = new Set(["IA","IL","MN","WI","MI","MO","KS","NE","SD","ND","CO","KY","OH","IN","AR"]);
  const tilemap = document.getElementById("tilemap");
  if (tilemap) {
    grid.flat().forEach((st) => {
      const d = document.createElement("div");
      d.className = "tile" + (st === "IA" ? " home" : core.has(st) ? " core" : "");
      d.textContent = st;
      if (core.has(st)) d.title = st === "IA" ? "Iowa: home base" : "Core coverage";
      tilemap.appendChild(d);
    });
  }

  // ---------- Quote form ----------
  const form = document.getElementById("quote-form");
  const status = document.getElementById("form-status");
  const say = (msg, kind) => { status.textContent = msg; status.className = "form-status " + (kind || ""); };

  form.addEventListener("input", (e) => e.target.classList.remove("invalid"));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (form._gotcha.value) return; // bot

    let firstBad = null;
    form.querySelectorAll("[required]").forEach((el) => {
      const ok = el.value.trim() && el.checkValidity();
      el.classList.toggle("invalid", !ok);
      if (!ok && !firstBad) firstBad = el;
    });
    if (firstBad) {
      say("Please fill in the highlighted fields.", "err");
      firstBad.focus();
      return;
    }

    const fd = new FormData(form);
    const data = {
      contact_name: fd.get("contact_name"),
      company: fd.get("company"),
      email: fd.get("email"),
      phone: fd.get("phone"),
      pickup_location: fd.get("pickup_location"),
      delivery_location: fd.get("delivery_location"),
      pickup_date: fd.get("pickup_date"),
      delivery_requirement: fd.get("delivery_requirement"),
      services: fd.getAll("services").join(", "),
      freight_description: fd.get("freight_description"),
      freight_specs: fd.get("freight_specs"),
      instructions: fd.get("instructions"),
      _subject: `Quote request: ${fd.get("pickup_location")} → ${fd.get("delivery_location")}`,
    };

    if (FORM_ENDPOINT) {
      const btn = form.querySelector("button[type=submit]");
      btn.disabled = true;
      say("Sending…");
      try {
        const res = await fetch(FORM_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error(res.status);
        form.reset();
        say("Thank you! Your quote request was sent. Our operations team will be in touch shortly.", "ok");
      } catch {
        say(`Sorry, something went wrong. Please call us at ${PHONE}.`, "err");
      } finally {
        btn.disabled = false;
      }
      return;
    }

    if (QUOTE_EMAIL) {
      const labels = {
        contact_name: "Contact Name", company: "Company", email: "Email", phone: "Phone",
        pickup_location: "Pickup", delivery_location: "Delivery", pickup_date: "Pickup Date",
        delivery_requirement: "Delivery Requirement", services: "Service Needed",
        freight_description: "Freight Description", freight_specs: "Weight / Pallets / Dims",
        instructions: "Additional Instructions",
      };
      const body = Object.entries(labels).map(([k, l]) => `${l}: ${data[k] || "-"}`).join("\n");
      window.location.href = `mailto:${QUOTE_EMAIL}?subject=${encodeURIComponent(data._subject)}&body=${encodeURIComponent(body)}`;
      say("Your email app should open with the quote request filled in. Just press send.", "ok");
      return;
    }

    say(`Online quotes are coming soon. Please call ${PHONE} for a quote.`, "err");
  });

  // Pre-select a service when arriving from a link with data-service
  document.querySelectorAll("a[data-service]").forEach((a) =>
    a.addEventListener("click", () => {
      const box = form.querySelector(`input[name=services][value="${a.dataset.service}"]`);
      if (box) box.checked = true;
    })
  );
})();
