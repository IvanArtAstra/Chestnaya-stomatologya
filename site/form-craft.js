/* ═══════════════════════════════════════════════════════════════════════════
   FORM CRAFT — Shared Interactive Engine (Vanilla JS, Zero Dependencies)
   Implements: floating labels, focus-only masks, Enter/↓ field choreography,
   sliding-pill segmented controls, actionable inline validation + shake,
   4-state buttons + Quart-Out pointer ripple, TTL draft autosave, Peak-End
   payoff, upfront password checklist, and honest destructive dialogs.
   ═══════════════════════════════════════════════════════════════════════════ */
(() => {
  "use strict";

  const DRAFT_TTL_MS = 30 * 60 * 1000; // 30 minutes
  let uid = 0;
  const nextId = (prefix) => `${prefix}-${++uid}`;

  const getLang = () => document.documentElement.lang || "ru";

  const COPY = {
    ru: {
      nextField: "К следующему полю",
      showPass: "Показать пароль",
      hidePass: "Скрыть пароль",
      errName: "Введите имя (минимум 2 буквы) — так администратор сможет обратиться к вам.",
      errPhone: "Введите полный номер телефона (+7 и 10 цифр), чтобы мы могли перезвонить.",
      errConsent: "Отметьте согласие на обработку персональных данных — без него мы не можем принять заявку.",
      errRequired: "Заполните это поле, чтобы продолжить.",
      sending: "Отправляем…",
      payoffTitle: "Заявка принята!",
      payoffCall: "Перезвоним на",
      payoffTime: "Удобное время:",
      payoffHours: "Администратор свяжется в рабочее время: ежедневно 10:00–20:00.",
      payoffAgain: "Отправить ещё одну заявку",
      cancel: "Отмена",
      irreversible: "Действие нельзя отменить."
    },
    en: {
      nextField: "Next field",
      showPass: "Show password",
      hidePass: "Hide password",
      errName: "Enter your name (at least 2 characters) so our coordinator knows how to address you.",
      errPhone: "Enter a complete phone number (+7 and 10 digits) so we can call you back.",
      errConsent: "Please check the personal data consent box — we cannot accept the request without it.",
      errRequired: "Please fill in this field to continue.",
      sending: "Sending…",
      payoffTitle: "Request received!",
      payoffCall: "We will call back at",
      payoffTime: "Preferred time:",
      payoffHours: "Our coordinator will reach out during working hours: daily 10:00–20:00.",
      payoffAgain: "Send another request",
      cancel: "Cancel",
      irreversible: "This action cannot be undone."
    },
    ar: {
      nextField: "الحقل التالي",
      showPass: "إظهار كلمة المرور",
      hidePass: "إخفاء كلمة المرور",
      errName: "أدخل اسمك (حرفان على الأقل) ليتمكن المنسق من مخاطبتك.",
      errPhone: "أدخل رقم هاتف كامل (+7 و10 أرقام) لنتمكن من الاتصال بك.",
      errConsent: "يرجى تحديد مربع الموافقة على معالجة البيانات الشخصية لإرسال الطلب.",
      errRequired: "يرجى تعبئة هذا الحقل للمتابعة.",
      sending: "جارٍ الإرسال…",
      payoffTitle: "تم استلام الطلب!",
      payoffCall: "سنتصل بك على",
      payoffTime: "الوقت المناسب:",
      payoffHours: "سيتواصل معك المنسق خلال ساعات العمل: يومياً 10:00–20:00.",
      payoffAgain: "إرسال طلب آخر",
      cancel: "إلغاء",
      irreversible: "لا يمكن التراجع عن هذا الإجراء."
    }
  };

  const tr = (key) => (COPY[getLang()] || COPY.ru)[key] || COPY.ru[key];
  const prefersReduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── Rule 11: Quart-Out pointer ripple on all .btn controls ── */
  const bindGlobalRipple = () => {
    document.addEventListener("pointerdown", (e) => {
      if (prefersReduced() || e.button !== 0) return;
      const btn = e.target.closest(".btn, .fc-btn, .fc-dialog__btn");
      if (!btn || btn.disabled || btn.getAttribute("aria-busy") === "true") return;
      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2.15;
      const rip = document.createElement("span");
      rip.className = "fc-btn__ripple";
      rip.style.width = `${size}px`;
      rip.style.height = `${size}px`;
      rip.style.left = `${e.clientX - rect.left}px`;
      rip.style.top = `${e.clientY - rect.top}px`;
      btn.appendChild(rip);
      setTimeout(() => rip.remove(), 520);
    });
  };

  /* ── Rule 4: Focus next focusable field in form ── */
  function focusNextFormField(currentEl) {
    if (!currentEl) return false;
    const form = currentEl.closest("form");
    if (!form) return false;
    const focusables = [...form.querySelectorAll(
      'input:not([disabled]):not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), textarea:not([disabled]), select:not([disabled]):not([hidden])'
    )].filter((el) => el.getClientRects().length > 0);
    const idx = focusables.indexOf(currentEl);
    if (idx >= 0 && idx + 1 < focusables.length) {
      const next = focusables[idx + 1];
      next.focus({ preventScroll: false });
      next.scrollIntoView?.({ behavior: prefersReduced() ? "auto" : "smooth", block: "nearest" });
      return true;
    }
    return false;
  }

  /* ── Rule 12: Damped horizontal shake ── */
  function triggerShake(el) {
    if (!el || prefersReduced()) return;
    el.classList.remove("fc-field--shake");
    void el.offsetWidth;
    el.classList.add("fc-field--shake");
    setTimeout(() => el.classList.remove("fc-field--shake"), 360);
  }

  /* ── Rule 8: Sliding-pill segmented control from <select data-fc-segmented> ── */
  function buildSegmented(labelEl, selectEl) {
    const group = document.createElement("div");
    group.className = "fc-seg-group";
    const lblText = document.createElement("span");
    lblText.className = "fc-seg-group__label";
    const spanInside = labelEl.querySelector(":scope > span");
    if (spanInside) {
      lblText.appendChild(spanInside);
    } else {
      lblText.textContent = [...labelEl.childNodes]
        .filter((n) => n.nodeType === 3)
        .map((n) => n.textContent.trim())
        .join(" ");
    }
    const segId = nextId("fc-seg-lbl");
    lblText.id = segId;

    const seg = document.createElement("div");
    seg.className = "fc-seg";
    seg.setAttribute("role", "radiogroup");
    seg.setAttribute("aria-labelledby", segId);

    const pill = document.createElement("span");
    pill.className = "fc-seg__pill";
    pill.setAttribute("aria-hidden", "true");
    seg.appendChild(pill);

    const options = [...selectEl.options];
    const buttons = options.map((opt, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "fc-seg__btn";
      btn.setAttribute("role", "radio");
      btn.dataset.idx = String(idx);
      const span = document.createElement("span");
      if (opt.dataset.i18n) span.dataset.i18n = opt.dataset.i18n;
      span.textContent = opt.textContent;
      btn.appendChild(span);
      seg.appendChild(btn);
      return btn;
    });

    const sync = (activeIdx) => {
      const i = Math.max(0, Math.min(options.length - 1, activeIdx));
      selectEl.selectedIndex = i;
      buttons.forEach((b, bi) => {
        const on = bi === i;
        b.setAttribute("aria-checked", String(on));
        b.tabIndex = on ? 0 : -1;
      });
      const target = buttons[i];
      if (target && seg.offsetWidth > 0 && target.offsetWidth > 0) {
        const w = Math.round(target.offsetWidth);
        const left = Math.round(target.offsetLeft);
        pill.style.width = `${w}px`;
        pill.style.transform = `translate3d(${left}px, 0, 0)`;
      }
    };

    buttons.forEach((b, idx) => {
      b.addEventListener("click", () => {
        sync(idx);
        selectEl.dispatchEvent(new Event("change", { bubbles: true }));
      });
      b.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          const n = (idx + 1) % buttons.length;
          sync(n);
          buttons[n].focus();
          selectEl.dispatchEvent(new Event("change", { bubbles: true }));
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          const p = (idx - 1 + buttons.length) % buttons.length;
          sync(p);
          buttons[p].focus();
          selectEl.dispatchEvent(new Event("change", { bubbles: true }));
        }
      });
    });

    selectEl.hidden = true;
    selectEl.tabIndex = -1;
    group.append(lblText, seg, selectEl);
    labelEl.replaceWith(group);

    selectEl.addEventListener("fc-sync", () => requestAnimationFrame(() => sync(selectEl.selectedIndex)));
    document.addEventListener("chestom:lang", () => requestAnimationFrame(() => sync(selectEl.selectedIndex)));
    window.addEventListener("load", () => sync(selectEl.selectedIndex));
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => sync(selectEl.selectedIndex));
    }
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => sync(selectEl.selectedIndex)) : null;
    if (ro) ro.observe(seg);
    if (typeof IntersectionObserver !== "undefined") {
      new IntersectionObserver((entries) => {
        if (entries.some((en) => en.isIntersecting)) requestAnimationFrame(() => sync(selectEl.selectedIndex));
      }, { threshold: 0.05 }).observe(seg);
    }
    requestAnimationFrame(() => sync(selectEl.selectedIndex));
    return group;
  }

  /* ── Rule 1–4: Transform a <label> wrapping input/textarea/select into .fc-field ── */
  function upgradeLabel(labelEl) {
    if (!labelEl || labelEl.classList.contains("pd-consent") || labelEl.closest(".fc-field-wrap")) return null;
    const ctrl = labelEl.querySelector('input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]):not([type="file"]):not([type="range"]), textarea, select');
    if (!ctrl) return null;

    if (ctrl.tagName === "SELECT" && ctrl.hasAttribute("data-fc-segmented")) {
      return buildSegmented(labelEl, ctrl);
    }

    const wrap = document.createElement("div");
    wrap.className = "fc-field-wrap";

    const field = document.createElement("div");
    field.className = "fc-field" + (ctrl.tagName === "TEXTAREA" ? " fc-field--textarea" : "");

    if (!ctrl.id) ctrl.id = nextId("fc-in");
    ctrl.classList.add("fc-field__control");
    if (ctrl.type === "tel" && !ctrl.getAttribute("inputmode")) ctrl.setAttribute("inputmode", "tel");

    // Extract label caption (preserving any i18n span!)
    const lbl = document.createElement("label");
    lbl.className = "fc-field__label";
    lbl.htmlFor = ctrl.id;
    const i18nSpan = labelEl.querySelector(":scope > span");
    if (i18nSpan) {
      lbl.appendChild(i18nSpan);
    } else {
      const txt = [...labelEl.childNodes]
        .filter((n) => n.nodeType === 3)
        .map((n) => n.textContent.trim())
        .filter(Boolean)
        .join(" ");
      lbl.textContent = txt || ctrl.placeholder || "";
    }

    const errId = `${ctrl.id}-err`;
    const errEl = document.createElement("p");
    errEl.className = "fc-field__error";
    errEl.id = errId;
    errEl.setAttribute("role", "alert");
    errEl.hidden = true;

    field.append(ctrl, lbl);

    // Password eye toggle (Rule 5)
    if (ctrl.type === "password") {
      field.dataset.hasAction = "true";
      const eye = document.createElement("button");
      eye.type = "button";
      eye.className = "fc-field__action fc-field__action--eye";
      eye.setAttribute("aria-label", tr("showPass"));
      eye.setAttribute("aria-pressed", "false");
      eye.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
      eye.addEventListener("click", () => {
        const show = ctrl.type === "password";
        ctrl.type = show ? "text" : "password";
        eye.setAttribute("aria-pressed", String(show));
        eye.setAttribute("aria-label", show ? tr("hidePass") : tr("showPass"));
        eye.innerHTML = show
          ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18M10.6 5.1A10.9 10.9 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7c1.9 0 3.5-.6 4.9-1.4"/></svg>'
          : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
        ctrl.focus();
      });
      field.appendChild(eye);
    }

    const syncFloat = () => {
      const focused = document.activeElement === ctrl;
      const filled = ctrl.tagName === "SELECT" || String(ctrl.value || "").trim().length > 0;
      field.dataset.focused = String(focused);
      field.dataset.floating = String(focused || filled);
      field.dataset.disabled = String(!!ctrl.disabled);
    };

    ctrl.addEventListener("focus", syncFloat);
    ctrl.addEventListener("blur", syncFloat);
    ctrl.addEventListener("input", () => {
      syncFloat();
      clearFieldError(ctrl);
    });
    ctrl.addEventListener("change", () => {
      syncFloat();
      clearFieldError(ctrl);
    });

    wrap.append(field, errEl);
    labelEl.replaceWith(wrap);
    syncFloat();
    return { wrap, field, ctrl, errEl, syncFloat };
  }

  function setFieldError(ctrl, msg) {
    const field = ctrl.closest(".fc-field");
    const wrap = ctrl.closest(".fc-field-wrap");
    const errEl = wrap ? wrap.querySelector(".fc-field__error") : null;
    if (field) {
      field.dataset.invalid = "true";
      triggerShake(field);
    }
    ctrl.setAttribute("aria-invalid", "true");
    if (errEl) {
      errEl.textContent = msg;
      errEl.hidden = false;
      ctrl.setAttribute("aria-describedby", errEl.id);
    }
  }

  function clearFieldError(ctrl) {
    const field = ctrl.closest(".fc-field");
    const wrap = ctrl.closest(".fc-field-wrap");
    const errEl = wrap ? wrap.querySelector(".fc-field__error") : null;
    if (field) delete field.dataset.invalid;
    ctrl.removeAttribute("aria-invalid");
    ctrl.removeAttribute("aria-describedby");
    if (errEl) {
      errEl.hidden = true;
      errEl.textContent = "";
    }
  }

  function validateControl(ctrl) {
    if (ctrl.disabled) return null;
    const val = String(ctrl.value || "").trim();
    if (ctrl.required && !val) {
      if (ctrl.type === "tel") return tr("errPhone");
      if (ctrl.name === "name") return tr("errName");
      return tr("errRequired");
    }
    if (val && ctrl.name === "name" && val.length < 2) {
      return tr("errName");
    }
    if (val && ctrl.type === "tel") {
      const digits = val.replace(/\D/g, "");
      if (digits.length < 11) return tr("errPhone");
    }
    return null;
  }

  /* ── Rule 14: TTL-scoped Draft Autosave (never saves passwords or consent checkboxes) ── */
  function bindDraft(form, key) {
    const storageKey = `chestom_fc_draft_${key}`;
    let timer = null;

    const restore = () => {
      try {
        const raw = localStorage.getItem(storageKey);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.ts || Date.now() - parsed.ts > DRAFT_TTL_MS) {
          localStorage.removeItem(storageKey);
          return;
        }
        const data = parsed.data || {};
        Object.entries(data).forEach(([name, value]) => {
          const el = form.elements[name];
          if (!el || el.type === "password" || el.type === "checkbox" || el.type === "hidden") return;
          if (typeof value === "string" && value.length) {
            el.value = value;
            el.dispatchEvent(new Event("change", { bubbles: true }));
            el.dispatchEvent(new Event("fc-sync"));
          }
        });
      } catch (e) { /* noop */ }
    };

    const save = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          const data = {};
          [...form.elements].forEach((el) => {
            if (!el.name || el.disabled || el.type === "password" || el.type === "checkbox" || el.type === "hidden" || el.tagName === "BUTTON") return;
            if (el.value) data[el.name] = el.value;
          });
          if (Object.keys(data).length) {
            localStorage.setItem(storageKey, JSON.stringify({ ts: Date.now(), data }));
          } else {
            localStorage.removeItem(storageKey);
          }
        } catch (e) { /* noop */ }
      }, 250);
    };

    const clear = () => {
      clearTimeout(timer);
      try { localStorage.removeItem(storageKey); } catch (e) { /* noop */ }
    };

    restore();
    form.addEventListener("input", save);
    form.addEventListener("change", save);
    return { clear, restore };
  }

  /* ── Main Enhancer: wires floating fields, Enter/↓ flow, validation, 4-state CTA & Peak-End ── */
  function enhanceForm(form, opts = {}) {
    if (!form || form.dataset.fcEnhanced === "true") return null;
    form.dataset.fcEnhanced = "true";

    const {
      leadFlow = false,
      draftKey = null,
      getContext = null,
      onValidSubmit = null
    } = opts;

    if (leadFlow) form.setAttribute("novalidate", "");

    // 1. Upgrade all standard <label> wrappers inside form
    const labels = [...form.querySelectorAll("label")];
    labels.forEach((l) => upgradeLabel(l));

    // 2. Wire in-flow Enter-to-next + inline ↓ micro-button (Rule 4)
    const navInputs = [...form.querySelectorAll(
      '.fc-field input:not([type="hidden"]), .fc-field textarea'
    )];
    // Capture-phase Enter choreography on the whole form (handles empty & filled fields reliably)
    let lastAdvanceTs = 0;
    const onEnterAdvance = (e) => {
      if ((e.key === "Enter" || e.keyCode === 13) && !e.isComposing) {
        const el = e.target;
        if (el && el.tagName === "INPUT" && el.type !== "checkbox" && el.type !== "radio" && el.type !== "submit") {
          const i = navInputs.indexOf(el);
          if (i >= 0 && i < navInputs.length - 1) {
            e.preventDefault();
            e.stopPropagation();
            if (e.type === "keydown") {
              lastAdvanceTs = Date.now();
              focusNextFormField(el);
            }
          }
        }
      }
    };
    form.addEventListener("keydown", onEnterAdvance, true);
    form.addEventListener("keypress", onEnterAdvance, true);

    navInputs.forEach((ctrl, idx) => {
      const hasNext = idx < navInputs.length - 1;
      if (ctrl.tagName === "INPUT") {
        ctrl.setAttribute("enterkeyhint", hasNext ? "next" : "send");
      }
      const field = ctrl.closest(".fc-field");
      if (hasNext && field && ctrl.type !== "password") {
        field.dataset.hasAction = "true";
        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "fc-field__action fc-field__action--next";
        nextBtn.tabIndex = -1;
        nextBtn.setAttribute("aria-label", tr("nextField"));
        nextBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
        nextBtn.addEventListener("pointerdown", (e) => {
          e.preventDefault(); // prevent premature blur
          focusNextFormField(ctrl);
        });
        field.appendChild(nextBtn);
      }

      // Gentle validation on blur ONLY after first touch/change (Rule 12)
      if (leadFlow) {
        let touched = false;
        ctrl.addEventListener("input", () => { touched = true; });
        ctrl.addEventListener("blur", () => {
          if (!touched) return;
          const err = validateControl(ctrl);
          if (err) setFieldError(ctrl, err);
          else clearFieldError(ctrl);
        });
      }
    });

    // 3. Upgrade consent checkbox error slot (Rule 9 & 12)
    const consentLabel = form.querySelector("label.pd-consent");
    const consentInput = consentLabel ? consentLabel.querySelector('input[type="checkbox"]') : null;
    let consentErr = form.querySelector(".fc-consent-err");
    if (consentLabel && !consentErr && leadFlow) {
      consentErr = document.createElement("p");
      consentErr.className = "fc-field__error fc-consent-err";
      consentErr.id = nextId("fc-consent-err");
      consentErr.setAttribute("role", "alert");
      consentErr.hidden = true;
      consentLabel.insertAdjacentElement("afterend", consentErr);
      consentInput?.addEventListener("change", () => {
        if (consentInput.checked) {
          delete consentLabel.dataset.invalid;
          consentInput.removeAttribute("aria-invalid");
          consentErr.hidden = true;
        }
      });
    }

    // 4. Draft autosave (Rule 14)
    const draft = draftKey ? bindDraft(form, draftKey) : null;

    // 5. Lead submission with 4-state tactile button + Peak-End payoff (Rule 11, 12, 15)
    if (leadFlow) {
      const submitBtn = form.querySelector('button[type="submit"]');
      let lastExplicitSubmitTs = 0;
      if (submitBtn) {
        submitBtn.addEventListener("pointerdown", () => { lastExplicitSubmitTs = Date.now(); });
        submitBtn.addEventListener("click", () => { lastExplicitSubmitTs = Date.now(); });
      }
      const oldOk = form.querySelector(".booking-form__ok, .tm-lead__ok");
      let payoff = form.querySelector(".fc-payoff");
      if (!payoff) {
        payoff = document.createElement("div");
        payoff.className = "fc-payoff";
        payoff.setAttribute("role", "status");
        payoff.setAttribute("aria-live", "polite");
        payoff.hidden = true;
        if (oldOk) {
          oldOk.hidden = true;
          oldOk.insertAdjacentElement("afterend", payoff);
        } else {
          form.appendChild(payoff);
        }
      }

      const resetFormToIdle = () => {
        payoff.hidden = true;
        [...form.elements].forEach((el) => { el.disabled = false; });
        form.reset();
        form.querySelectorAll(".fc-field").forEach((f) => {
          f.dataset.floating = "false";
          f.dataset.disabled = "false";
          delete f.dataset.invalid;
        });
        form.querySelectorAll("select[data-fc-segmented]").forEach((s) => s.dispatchEvent(new Event("fc-sync")));
        if (submitBtn) {
          submitBtn.removeAttribute("aria-busy");
          if (submitBtn.dataset.fcOrigHtml) submitBtn.innerHTML = submitBtn.dataset.fcOrigHtml;
        }
        const first = form.querySelector(".fc-field__control");
        first?.focus();
      };

      form.addEventListener("submit", (e) => {
        e.preventDefault();
        // If Enter just advanced focus via keydown, do NOT advance a second time or validate
        if (Date.now() - lastAdvanceTs < 300) return;
        // Guard against implicit Enter submit while on an intermediate field
        const activeIdx = navInputs.indexOf(document.activeElement);
        if (activeIdx >= 0 && activeIdx < navInputs.length - 1 && (Date.now() - lastExplicitSubmitTs > 450)) {
          lastAdvanceTs = Date.now();
          focusNextFormField(document.activeElement);
          return;
        }
        if (submitBtn && submitBtn.getAttribute("aria-busy") === "true") return;

        // Validate fields
        let firstBad = null;
        navInputs.forEach((ctrl) => {
          const msg = validateControl(ctrl);
          if (msg) {
            setFieldError(ctrl, msg);
            if (!firstBad) firstBad = ctrl;
          } else {
            clearFieldError(ctrl);
          }
        });

        if (consentInput && !consentInput.checked) {
          consentLabel.dataset.invalid = "true";
          consentInput.setAttribute("aria-invalid", "true");
          if (consentErr) {
            consentErr.textContent = tr("errConsent");
            consentErr.hidden = false;
          }
          triggerShake(consentLabel);
          if (!firstBad) firstBad = consentInput;
        }

        if (firstBad) {
          firstBad.focus({ preventScroll: false });
          firstBad.scrollIntoView?.({ behavior: prefersReduced() ? "auto" : "smooth", block: "center" });
          return;
        }

        // Loading / Busy state (Rule 11)
        const fd = new FormData(form);
        const nameVal = String(fd.get("name") || "").trim();
        const phoneVal = String(fd.get("phone") || "").trim();
        const timeEl = form.elements.time;
        const timeVal = timeEl && timeEl.options ? timeEl.options[timeEl.selectedIndex]?.textContent : "";
        const ctxNote = typeof getContext === "function" ? getContext(form, fd) : "";

        if (submitBtn) {
          if (!submitBtn.dataset.fcOrigHtml) submitBtn.dataset.fcOrigHtml = submitBtn.innerHTML;
          submitBtn.disabled = true;
          submitBtn.setAttribute("aria-busy", "true");
          submitBtn.innerHTML = `<span class="fc-spin" aria-hidden="true"></span><span>${tr("sending")}</span>`;
        }

        setTimeout(() => {
          if (typeof onValidSubmit === "function") onValidSubmit(fd);
          draft?.clear();
          [...form.elements].forEach((el) => { el.disabled = true; });
          form.querySelectorAll(".fc-field").forEach((f) => { f.dataset.disabled = "true"; });
          if (submitBtn) {
            submitBtn.removeAttribute("aria-busy");
            if (submitBtn.dataset.fcOrigHtml) submitBtn.innerHTML = submitBtn.dataset.fcOrigHtml;
          }
          const details = [
            nameVal ? `<b>${escapeHtml(nameVal)}</b>` : "",
            phoneVal ? `${tr("payoffCall")} <b>${escapeHtml(phoneVal)}</b>` : "",
            timeVal ? `${tr("payoffTime")} ${escapeHtml(timeVal)}` : "",
            ctxNote ? escapeHtml(ctxNote) : ""
          ].filter(Boolean).join(" · ");

          payoff.innerHTML = `
            <div class="fc-payoff__head">
              <span class="fc-payoff__badge" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>
              </span>
              <span class="fc-payoff__title">${escapeHtml(tr("payoffTitle"))}</span>
            </div>
            <p class="fc-payoff__summary">${details}</p>
            <span class="fc-payoff__meta">${escapeHtml(tr("payoffHours"))}</span>
            <button type="button" class="fc-payoff__reset">${escapeHtml(tr("payoffAgain"))}</button>
          `;
          payoff.querySelector(".fc-payoff__reset").addEventListener("click", resetFormToIdle);
          payoff.hidden = false;
          payoff.scrollIntoView?.({ behavior: prefersReduced() ? "auto" : "smooth", block: "nearest" });
        }, prefersReduced() ? 40 : 420);
      });
    }

    return { draft };
  }

  /* ── Rule 12: Live Upfront Password Checklist ── */
  function bindPasswordChecklist(inputEl, listEl) {
    if (!inputEl || !listEl) return;
    const rules = [
      { id: "len", test: (v) => v.length >= 6 },
      { id: "nospace", test: (v) => v.length > 0 && !/\s/.test(v) },
      { id: "mix", test: (v) => /[A-Za-zА-Яа-яЁё]/.test(v) && /\d/.test(v) }
    ];
    const update = () => {
      const v = String(inputEl.value || "");
      rules.forEach((r) => {
        const li = listEl.querySelector(`[data-rule="${r.id}"]`);
        if (li) li.dataset.met = String(r.test(v));
      });
    };
    inputEl.addEventListener("input", update);
    inputEl.addEventListener("change", update);
    update();
  }

  /* ── Rule 13: Honest Destructive Confirmation Dialog ── */
  let dialogEl = null;
  function confirmDialog({ title, body, note = tr("irreversible"), confirmLabel = "Удалить навсегда", cancelLabel = tr("cancel"), danger = true } = {}) {
    return new Promise((resolve) => {
      if (!dialogEl) {
        dialogEl = document.createElement("div");
        dialogEl.className = "fc-dialog";
        dialogEl.hidden = true;
        dialogEl.innerHTML = `
          <div class="fc-dialog__backdrop" data-fc-cancel></div>
          <div class="fc-dialog__card" role="alertdialog" aria-modal="true" aria-labelledby="fcDlgTitle" aria-describedby="fcDlgBody">
            <h3 class="fc-dialog__title" id="fcDlgTitle"></h3>
            <p class="fc-dialog__body" id="fcDlgBody"></p>
            <p class="fc-dialog__note" id="fcDlgNote" hidden></p>
            <div class="fc-dialog__acts">
              <button type="button" class="fc-dialog__btn" data-fc-cancel></button>
              <button type="button" class="fc-dialog__btn" data-fc-ok></button>
            </div>
          </div>`;
        document.body.appendChild(dialogEl);
      }

      const prevFocus = document.activeElement;
      const titleEl = dialogEl.querySelector("#fcDlgTitle");
      const bodyEl = dialogEl.querySelector("#fcDlgBody");
      const noteEl = dialogEl.querySelector("#fcDlgNote");
      const okBtn = dialogEl.querySelector("[data-fc-ok]");
      const cancelBtn = dialogEl.querySelector(".fc-dialog__acts [data-fc-cancel]");

      titleEl.textContent = title || "Подтвердите действие";
      bodyEl.textContent = body || "";
      bodyEl.hidden = !body;
      noteEl.textContent = note || "";
      noteEl.hidden = !note;
      cancelBtn.textContent = cancelLabel;
      okBtn.textContent = confirmLabel;
      okBtn.classList.toggle("fc-dialog__btn--danger", !!danger);

      const close = (val) => {
        dialogEl.hidden = true;
        document.removeEventListener("keydown", onKey);
        dialogEl.removeEventListener("click", onClick);
        prevFocus?.focus?.();
        resolve(val);
      };
      const onKey = (e) => {
        if (e.key === "Escape") close(false);
      };
      const onClick = (e) => {
        if (e.target.closest("[data-fc-ok]")) close(true);
        else if (e.target.closest("[data-fc-cancel]")) close(false);
      };

      dialogEl.hidden = false;
      document.addEventListener("keydown", onKey);
      dialogEl.addEventListener("click", onClick);
      cancelBtn.focus();
    });
  }

  /* ── Rule 12: Actionable Non-Blocking Toast Notification (replaces raw alert()) ── */
  let toastStack = null;
  function toast(message, { tone = "error", duration = 5500 } = {}) {
    if (!toastStack) {
      toastStack = document.createElement("div");
      toastStack.className = "fc-toast-stack";
      toastStack.setAttribute("aria-live", "polite");
      document.body.appendChild(toastStack);
    }
    const item = document.createElement("div");
    item.className = `fc-toast fc-toast--${tone}`;
    item.setAttribute("role", tone === "error" ? "alert" : "status");
    item.innerHTML = `<span>${escapeHtml(message)}</span><button type="button" class="fc-toast__close" aria-label="Закрыть">✕</button>`;
    const remove = () => item.remove();
    item.querySelector(".fc-toast__close").addEventListener("click", remove);
    toastStack.appendChild(item);
    if (duration > 0) setTimeout(remove, duration);
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }

  /* ── Auto-init on DOMContentLoaded ── */
  const autoInit = () => {
    bindGlobalRipple();

    // Main page inline booking form
    const inlineBooking = document.getElementById("inlineBooking");
    if (inlineBooking) {
      enhanceForm(inlineBooking, { leadFlow: true, draftKey: "inline_booking" });
    }

    // Modal booking form (index.html, doctor.html, all 6 service pages)
    const modalBooking = document.getElementById("modalBooking");
    if (modalBooking) {
      enhanceForm(modalBooking, {
        leadFlow: true,
        draftKey: "modal_booking",
        getContext: () => {
          const ctx = document.getElementById("modalContext");
          return ctx ? ctx.textContent.trim() : "";
        }
      });
    }

    // Login screen (login.html)
    const loginForm = document.getElementById("loginForm");
    if (loginForm) {
      enhanceForm(loginForm, { leadFlow: false });
    }

    // Teeth-map dynamically mounted form (#tmLead)
    const tryTeethMap = () => {
      const tmLead = document.getElementById("tmLead");
      if (tmLead && tmLead.dataset.fcEnhanced !== "true") {
        enhanceForm(tmLead, {
          leadFlow: true,
          draftKey: "teeth_map_lead",
          getContext: () => document.getElementById("tmRequest")?.value || ""
        });
      }
    };
    tryTeethMap();
    const tmHost = document.getElementById("teethMap");
    if (tmHost && typeof MutationObserver !== "undefined") {
      new MutationObserver(tryTeethMap).observe(tmHost, { childList: true, subtree: true });
    }

    // Admin forms (#accountForm, #postForm)
    const accountForm = document.getElementById("accountForm");
    if (accountForm) {
      enhanceForm(accountForm, { leadFlow: false });
      const passIn = accountForm.querySelector('input[name="password"]');
      const checklist = document.getElementById("accPassChecklist");
      if (passIn && checklist) bindPasswordChecklist(passIn, checklist);
    }
    const postForm = document.getElementById("postForm");
    if (postForm) {
      enhanceForm(postForm, { leadFlow: false });
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoInit);
  } else {
    autoInit();
  }

  window.FormCraft = {
    enhanceForm,
    upgradeLabel,
    focusNextFormField,
    triggerShake,
    setFieldError,
    clearFieldError,
    bindPasswordChecklist,
    confirm: confirmDialog,
    toast
  };
})();
