// =========================================================================
// Main UI & Interactive Logic — Satkhira Cyber Crime Alert Team
// =========================================================================

document.addEventListener("DOMContentLoaded", async () => {
  const loader = document.getElementById("portalLoader");
  const fallback = window.SITE_CONFIG.FALLBACK_DATA;
  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const minDelay = new Promise((resolve) =>
    setTimeout(resolve, prefersReducedMotion ? 0 : 2000)
  );
  let fallbackTimer;
  const timeoutFallback = new Promise((resolve) => {
    fallbackTimer = setTimeout(() => resolve(fallback), 3500);
  });
  const dataFetch = Promise.race([
    Promise.resolve()
      .then(() => window.SiteData.loadAllData())
      .catch((err) => {
        console.error("Site data load error:", err);
        return fallback;
      }),
    timeoutFallback
  ]).finally(() => clearTimeout(fallbackTimer));

  const [, data] = await Promise.all([minDelay, dataFetch]);
  const settings = data.settings;

  // 1. Apply loaded site settings
  applySiteSettings(settings);

  // 2. Render Notices, Gallery & Team
  renderNotices(data.notices);
  renderGallery(data.gallery, "all");
  renderTeam(data.team);

  // 3. Setup Gallery Filter Buttons
  const filterBtns = document.querySelectorAll(".filter-btn");
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const filterValue = btn.getAttribute("data-filter");
      renderGallery(data.gallery, filterValue);
    });
  });

  // 4. Setup Quick Triage Assistant
  setupTriage();

  // 5. Setup Safety Checklist Progress
  setupSafetyChecklist();

  // 6. Setup Copy Helpline Button
  const copyPhoneBtn = document.getElementById("copyPhoneBtn");
  const copyTag = document.getElementById("copyTag");
  if (copyPhoneBtn) {
    copyPhoneBtn.addEventListener("click", () => {
      const phone = settings.helpline_phone || "+880 1700-000000";
      navigator.clipboard.writeText(phone).then(() => {
        copyTag.textContent = "কপি হয়েছে";
        setTimeout(() => {
          copyTag.textContent = "কপি";
        }, 2000);
      });
    });
  }

  // 7. Mobile Navigation Toggle
  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");
  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
      navLinks.classList.toggle("open");
    });
    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => navLinks.classList.remove("open"));
    });
  }

  // 8. Setup Confidential Report Form & Ticket Generator
  setupReportForm(settings);

  // 9. Modal Close Handlers
  const modal = document.getElementById("photoModal");
  const closeModalBtn = document.getElementById("closeModalBtn");
  if (closeModalBtn && modal) {
    closeModalBtn.addEventListener("click", () => modal.classList.add("hidden"));
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.add("hidden");
    });
  }

  if (loader) {
    loader.classList.add("hide");
    setTimeout(() => loader.remove(), 500);
  }
  animateHeroStats();
});

function applySiteSettings(s) {
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el && val) el.textContent = val;
  };

  setText("siteTitleBn", s.site_title_bn);
  setText("siteTitleEn", s.site_title_en);
  setText("sitePhoneDisplay", s.helpline_phone);
  setText("siteEmailDisplay", s.email);
  setText("heroEyebrow", s.hero_eyebrow);
  setText("heroTitle", s.hero_title);
  setText("heroSubtitle", s.hero_subtitle);
  setText("statSolved", s.stat_solved);
  setText("statCampaigns", s.stat_campaigns);
  setText("statUpazilas", s.stat_upazilas);

  const logoImg = document.getElementById("siteLogoImg");
  if (logoImg && s.logo_url) {
    logoImg.src = s.logo_url;
  }

  const fbLink = document.getElementById("siteFbLink");
  if (fbLink && s.facebook_url) {
    fbLink.href = s.facebook_url;
  }
}

function renderNotices(notices) {
  const container = document.getElementById("noticeList");
  if (!container) return;

  const activeNotices = notices.filter(
    (n) => !n.active || String(n.active).toUpperCase() === "TRUE"
  );

  if (activeNotices.length === 0) {
    container.innerHTML = "<span>সর্বদা নিরাপদ পাসওয়ার্ড ও টু-ফ্যাক্টর অথেনটিকেশন ব্যবহার করুন।</span>";
    return;
  }

  container.innerHTML = activeNotices
    .map((n) => `<span>• ${escapeHtml(n.text)}</span>`)
    .join("");
}

function getCategoryLabel(cat) {
  const map = {
    operation: "বিশেষ অভিযান",
    seminar: "ক্যাম্পেইন ও সেমিনার",
    rescue: "ভুক্তভোগী সহায়তা"
  };
  return map[cat] || cat || "কার্যক্রম";
}

function renderGallery(items, filter) {
  const grid = document.getElementById("galleryGrid");
  if (!grid) return;

  const filtered =
    filter === "all"
      ? items
      : items.filter((item) => (item.category || "").toLowerCase() === filter);

  if (filtered.length === 0) {
    grid.innerHTML = `<p style="grid-column: 1/-1; color: #475569;">এই ক্যাটাগরিতে এখনো কোনো ছবি যুক্ত করা হয়নি।</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map(
      (item, index) => `
      <article class="gallery-card" data-index="${index}">
        <div class="gallery-thumb-wrap">
          <img
            src="${escapeHtml(item.image_url)}"
            onerror="this.onerror=null; this.src='assets/logo-placeholder.svg';"
            alt="${escapeHtml(item.title)}"
            class="gallery-thumb"
            loading="lazy"
          />
          <span class="gallery-cat-pill">${escapeHtml(getCategoryLabel(item.category))}</span>
        </div>
        <div class="gallery-body">
          <div class="gallery-meta">${escapeHtml(item.date || "")} • ${escapeHtml(item.location || "সাতক্ষীরা")}</div>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.description)}</p>
        </div>
      </article>
    `
    )
    .join("");

  // Attach lightbox click event
  grid.querySelectorAll(".gallery-card").forEach((card, idx) => {
    card.addEventListener("click", () => openPhotoModal(filtered[idx]));
  });
}

function openPhotoModal(item) {
  const modal = document.getElementById("photoModal");
  if (!modal || !item) return;

  document.getElementById("modalImage").src = item.image_url || "assets/logo-placeholder.svg";
  document.getElementById("modalCategory").textContent = getCategoryLabel(item.category);
  document.getElementById("modalDate").textContent = item.date || "";
  document.getElementById("modalLocation").textContent = item.location || "সাতক্ষীরা";
  document.getElementById("modalTitle").textContent = item.title || "";
  document.getElementById("modalDescription").textContent = item.description || "";

  modal.classList.remove("hidden");
}

function renderTeam(members) {
  const grid = document.getElementById("teamGrid");
  if (!grid) return;

  grid.innerHTML = members
    .map(
      (m) => `
      <div class="team-card">
        <img
          src="${escapeHtml(m.photo_url || "assets/logo-placeholder.svg")}"
          onerror="this.onerror=null; this.src='assets/logo-placeholder.svg';"
          alt="${escapeHtml(m.name)}"
          class="team-avatar"
          loading="lazy"
        />
        <h3>${escapeHtml(m.name)}</h3>
        <span class="team-role">${escapeHtml(m.role)}</span>
        <div class="team-area">${escapeHtml(m.upazila || "সাতক্ষীরা")}</div>
      </div>
    `
    )
    .join("");
}

function setupTriage() {
  const guides = {
    hack: {
      title: "আইডি হ্যাক হলে তাৎক্ষণিক করণীয়:",
      categoryValue: "ফেসবুক / সোশ্যাল মিডিয়া আইডি হ্যাক",
      steps: [
        "যে ব্রাউজার বা ফোনে আইডি লগইন ছিল সেখান থেকে facebook.com/hacked ভিজিট করুন।",
        "হ্যাকার ইমেইল বা নম্বর পরিবর্তন করলে আপনার পুরনো ইমেইলে আসা 'Secure your account' লিংকে ক্লিক করুন।",
        "বন্ধুদের জানিয়ে দিন যেন আপনার আইডি থেকে টাকা চাইলে কেউ না দেয়।"
      ]
    },
    blackmail: {
      title: "ব্ল্যাকমেইলের শিকার হলে করণীয়:",
      categoryValue: "ব্যক্তিগত ছবি/ভিডিও দিয়ে ব্ল্যাকমেইল",
      steps: [
        "ভয় পেয়ে কখনোই টাকা পাঠাবেন না—টাকা দিলে ব্ল্যাকমেইলারের দাবি আরও বাড়তে থাকে।",
        "প্রতারকের আইডি লিংক, চ্যাটের স্ক্রিনশট ও পেমেন্ট নম্বর সংরক্ষণ করুন।",
        "নিচের গোপন অভিযোগ ফর্ম পূরণ করুন; আমাদের টিম সম্পূর্ণ গোপনীয়তায় আইনি ও প্রযুক্তিগত সহায়তা দেবে।"
      ]
    },
    fraud: {
      title: "বিকাশ/নগদ বা অনলাইন প্রতারণায় করণীয়:",
      categoryValue: "বিকাশ / নগদ / অনলাইন আর্থিক প্রতারণা",
      steps: [
        "সাথে সাথে সংশ্লিষ্ট মোবাইল ব্যাংকিং হেল্পলাইনে (১৬২৪৭ বা ১৬১৬৭) কল করে লেনদেনের অভিযোগ জানান।",
        "প্রতারকের ফোন নম্বর, ট্রানজেকশন আইডি (TrxID) ও মেসেজের স্ক্রিনশট রাখুন।",
        "নিকটস্থ থানায় জিডি করুন এবং আমাদের টিমকে তথ্য দিন।"
      ]
    },
    fake: {
      title: "ফেক আইডি বা মানহানিকর প্রচারণায় করণীয়:",
      categoryValue: "ফেক আইডি ও মানহানিকর প্রচারণা",
      steps: [
        "ফেক আইডির প্রোফাইল লিংক (URL) কপি করে রাখুন এবং পোস্টগুলোর স্ক্রিনশট নিন।",
        "আপনার পরিচিত ১০-১৫ জন বন্ধুকে দিয়ে ওই আইডিতে 'Pretending to be someone' রিপোর্ট করান।",
        "লিংকসহ আমাদের টিমকে জানালে আমরা অফিশিয়ালভাবে শনাক্ত ও অপসারণে কাজ করব।"
      ]
    }
  };

  let currentKey = "hack";
  const resultBox = document.getElementById("triageResult");
  const tabs = document.querySelectorAll(".triage-tab");
  const prefillBtn = document.getElementById("prefillReportBtn");

  function renderGuide(key) {
    currentKey = key;
    const g = guides[key];
    if (!resultBox || !g) return;
    resultBox.innerHTML = `
      <h4>${g.title}</h4>
      <ol>${g.steps.map((s) => `<li>${s}</li>`).join("")}</ol>
    `;
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      renderGuide(tab.getAttribute("data-issue"));
    });
  });

  if (prefillBtn) {
    prefillBtn.addEventListener("click", () => {
      const catSelect = document.getElementById("issueCategory");
      if (catSelect && guides[currentKey]) {
        catSelect.value = guides[currentKey].categoryValue;
      }
      document.getElementById("report").scrollIntoView({ behavior: "smooth" });
    });
  }

  renderGuide("hack");
}

function setupSafetyChecklist() {
  const checks = document.querySelectorAll(".safety-check");
  const statusText = document.getElementById("safetyStatusText");
  const fill = document.getElementById("safetyProgressFill");

  function updateProgress() {
    const total = checks.length;
    const checked = Array.from(checks).filter((c) => c.checked).length;
    const pct = Math.round((checked / total) * 100);
    if (statusText) {
      statusText.textContent = `সুরক্ষা প্রস্তুতি: ${checked}/${total} সম্পন্ন হয়েছে (${pct}%)`;
    }
    if (fill) {
      fill.style.width = `${pct}%`;
    }
  }

  checks.forEach((chk) => chk.addEventListener("change", updateProgress));
}

function setupReportForm(settings) {
  const form = document.getElementById("cyberReportForm");
  const ticketBox = document.getElementById("ticketBox");
  const ticketIdSpan = document.getElementById("generatedTicketId");
  const sendWaBtn = document.getElementById("sendWhatsappBtn");
  const sendMsgBtn = document.getElementById("sendMessengerBtn");
  const copyTicketBtn = document.getElementById("copyTicketBtn");
  const submitBtn = document.getElementById("submitReportBtn");
  const submitStatus = document.getElementById("reportSubmitStatus");

  let lastSummaryText = "";

  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("victimName").value.trim() || "নাম প্রকাশে অনিচ্ছুক";
    const phone = document.getElementById("victimPhone").value.trim();
    const upazila = document.getElementById("victimUpazila").value;
    const category = document.getElementById("issueCategory").value;
    const suspect = document.getElementById("suspectLink").value.trim() || "দেওয়া হয়নি";
    const details = document.getElementById("issueDetails").value.trim();

    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const ticketId = `SCCAT-2026-${randomCode}`;

    lastSummaryText =
      `*সাতক্ষীরা সাইবার ক্রাইম এ্যালার্ট টিম — অভিযোগ রিপোর্ট*
` +
      `ট্র্যাকিং আইডি: ${ticketId}
` +
      `নাম: ${name}
` +
      `যোগাযোগ: ${phone}
` +
      `উপজেলা: ${upazila}
` +
      `সমস্যার ধরন: ${category}
` +
      `অভিযুক্ত লিংক/নম্বর: ${suspect}
` +
      `বিবরণ: ${details}`;

    const reportUrl = window.SITE_CONFIG.REPORT_SUBMISSION_URL || window.SITE_CONFIG.DATA_SOURCE_URL;
    let submitStatusText = "রিপোর্ট পাঠানোর ঠিকানা সেট করা নেই।";

    if (reportUrl) {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "রিপোর্ট পাঠানো হচ্ছে...";
      }

      try {
        await fetch(reportUrl, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            ticketId,
            name,
            phone,
            upazila,
            category,
            suspect,
            details
          })
        });
        submitStatusText = "পাঠানোর অনুরোধ করা হয়েছে; সংরক্ষণ নিশ্চিত করা যায়নি।";
      } catch (err) {
        console.error("Report submission failed:", err);
        submitStatusText = "রিপোর্ট পাঠানো যায়নি। তথ্য কপি করে WhatsApp বা Messenger-এ পাঠান।";
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "অভিযোগ জমা দিন ও ট্র্যাকিং আইডি তৈরি করুন";
        }
      }
    }

    ticketIdSpan.textContent = ticketId;
    if (submitStatus) submitStatus.textContent = submitStatusText;
    ticketBox.classList.remove("hidden");
    ticketBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  if (sendWaBtn) {
    sendWaBtn.addEventListener("click", () => {
      const waNumber = (settings.whatsapp_number || "8801700000000").replace(/\D/g, "");
      const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(lastSummaryText)}`;
      window.open(waUrl, "_blank", "noopener");
    });
  }

  if (sendMsgBtn) {
    sendMsgBtn.addEventListener("click", () => {
      const username = (settings.messenger_username || "sccatsatkhira").replace(/^@/, "");
      const messengerUrl = `https://m.me/${encodeURIComponent(username)}`;
      window.open(messengerUrl, "_blank", "noopener");

      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        if (submitStatus) submitStatus.textContent = "স্বয়ংক্রিয়ভাবে তথ্য কপি করা যায়নি। “তথ্য কপি করুন” বাটন ব্যবহার করুন।";
        return;
      }
      navigator.clipboard.writeText(lastSummaryText).then(() => {
        if (submitStatus) submitStatus.textContent = "রিপোর্টের তথ্য কপি হয়েছে; Messenger-এ পেস্ট করে পাঠান।";
      }).catch((err) => {
        console.error("Could not copy report for Messenger:", err);
        if (submitStatus) submitStatus.textContent = "তথ্য কপি করা যায়নি। নিচের “তথ্য কপি করুন” বাটন ব্যবহার করুন।";
      });
    });
  }

  if (copyTicketBtn) {
    copyTicketBtn.addEventListener("click", () => {
      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        if (submitStatus) submitStatus.textContent = "এই ব্রাউজারে clipboard ব্যবহার করা যাচ্ছে না।";
        return;
      }
      navigator.clipboard.writeText(lastSummaryText).then(() => {
        copyTicketBtn.textContent = "কপি সম্পন্ন হয়েছে!";
        setTimeout(() => {
          copyTicketBtn.textContent = "তথ্য কপি করুন";
        }, 2000);
      }).catch((err) => {
        console.error("Could not copy report:", err);
        if (submitStatus) submitStatus.textContent = "তথ্য কপি করা যায়নি। ব্রাউজার clipboard permission পরীক্ষা করুন।";
      });
    });
  }
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function animateHeroStats() {
  const statItems = document.querySelectorAll("#heroStats .stat-item");
  if (!statItems.length) return;

  const revealAll = () => {
    statItems.forEach((item) => item.classList.add("is-visible"));
  };
  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (
    prefersReducedMotion ||
    typeof window.IntersectionObserver !== "function" ||
    typeof window.requestAnimationFrame !== "function"
  ) {
    revealAll();
    return;
  }

  const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  const toBn = (num) => String(num).replace(/\d/g, (d) => bnDigits[d]);
  const toEn = (str) =>
    String(str).replace(/[০-৯]/g, (d) => bnDigits.indexOf(d));

  function runCounter(strongEl) {
    const rawText = strongEl.textContent.trim();
    const match = rawText.match(/^([^\d০-৯]*)([\d০-৯]+)(.*)$/);
    if (!match) return;

    const prefix = match[1];
    const numStr = match[2];
    const suffix = match[3];
    const isBangla = /[০-৯]/.test(numStr);
    const target = parseInt(toEn(numStr), 10);
    if (Number.isNaN(target)) return;

    const duration = 1600;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const current = Math.round(eased * target);
      const formatted = isBangla ? toBn(current) : String(current);
      strongEl.textContent = `${prefix}${formatted}${suffix}`;

      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    }

    window.requestAnimationFrame(step);
  }

  const observer = new window.IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          const strongEl = entry.target.querySelector("strong");
          if (strongEl) runCounter(strongEl);
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.25 }
  );

  statItems.forEach((item) => observer.observe(item));
}
