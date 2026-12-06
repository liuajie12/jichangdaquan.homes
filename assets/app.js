/* ==========================================================================
   机场大全 (jichangdaquan.homes) — 全局交互控制脚本
   ========================================================================== */

(function () {
  const COMPARE_KEY = "jcdq_compare_ids";

  /* ---------- Toast 提示 ---------- */
  let toastTimer = null;
  function showToast(msg) {
    let el = document.getElementById("jcdq-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "jcdq-toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  /* ---------- 对比列表状态 ---------- */
  function getCompareIds() {
    try {
      const raw = JSON.parse(localStorage.getItem(COMPARE_KEY) || "[]");
      if (Array.isArray(raw) && raw.length) {
        return raw.filter((id) => AIRPORTS.some((a) => a.id === id)).slice(0, 4);
      }
    } catch (_) {}
    return ["speed", "edge", "guangnian"];
  }

  function saveCompareIds(ids) {
    const clean = [...new Set(ids)].filter((id) => AIRPORTS.some((a) => a.id === id)).slice(0, 4);
    try {
      localStorage.setItem(COMPARE_KEY, JSON.stringify(clean));
    } catch (_) {}
    syncCompareUI();
    return clean;
  }

  function toggleCompareId(id) {
    const current = getCompareIds();
    const airport = getAirportById(id);
    if (current.includes(id)) {
      if (current.length <= 1) {
        showToast("对比池至少保留 1 家机场");
        return;
      }
      saveCompareIds(current.filter((x) => x !== id));
      showToast(`已将「${airport.name}」移出对比池`);
    } else {
      if (current.length >= 4) {
        showToast("最多同时对比 4 家机场，请先移出 1 家");
        return;
      }
      saveCompareIds([...current, id]);
      showToast(`已将「${airport.name}」加入对比池 (${current.length + 1}/4)`);
    }
  }

  function syncCompareUI() {
    const ids = getCompareIds();
    document.querySelectorAll("[data-compare-count]").forEach((badge) => {
      badge.textContent = String(ids.length);
    });
    document.querySelectorAll("[data-compare-toggle]").forEach((btn) => {
      const id = btn.getAttribute("data-compare-toggle");
      const selected = ids.includes(id);
      btn.classList.toggle("selected", selected);
      btn.textContent = selected ? "✓ 已在对比" : "+ 加入对比";
    });
  }

  /* ---------- 复制优惠码 ---------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(`已复制优惠码：${text}（结账时粘贴使用）`),
        () => fallbackCopy(text)
      );
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(`已复制优惠码：${text}（结账时粘贴使用）`);
    } catch (_) {
      showToast(`请手动复制优惠码：${text}`);
    }
    document.body.removeChild(ta);
  }

  /* ---------- 侧边栏移动端抽屉 ---------- */
  function initSidebar() {
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebar-overlay");
    const toggle = document.getElementById("menu-toggle");
    if (!sidebar || !toggle) return;

    const close = () => {
      sidebar.classList.remove("open");
      if (overlay) overlay.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    };

    toggle.addEventListener("click", () => {
      const isOpen = sidebar.classList.toggle("open");
      if (overlay) overlay.classList.toggle("open", isOpen);
      toggle.setAttribute("aria-expanded", String(isOpen));
    });

    if (overlay) overlay.addEventListener("click", close);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
  }

  /* ---------- 站内全局搜索 Modal ---------- */
  function ensureModals() {
    if (!document.getElementById("search-modal")) {
      const searchModal = document.createElement("div");
      searchModal.id = "search-modal";
      searchModal.className = "modal-backdrop";
      searchModal.hidden = true;
      searchModal.innerHTML = `
        <div class="modal-panel" role="dialog" aria-modal="true" aria-label="全站检索">
          <div class="modal-head">
            <span style="color:var(--gold);font-family:var(--font-mono);font-size:12px;">SEARCH</span>
            <input id="global-search-input" type="search" placeholder="输入机场名、优惠码(如 sujie888)、AI工具、IPLC 或排障问题…" autocomplete="off" />
            <button type="button" class="modal-close" data-close-modal="search-modal">ESC</button>
          </div>
          <div class="modal-body" id="global-search-results"></div>
        </div>`;
      document.body.appendChild(searchModal);
    }

    if (!document.getElementById("compare-drawer-modal")) {
      const cmpModal = document.createElement("div");
      cmpModal.id = "compare-drawer-modal";
      cmpModal.className = "modal-backdrop";
      cmpModal.hidden = true;
      cmpModal.innerHTML = `
        <div class="modal-panel" role="dialog" aria-modal="true" aria-label="快捷对比池">
          <div class="modal-head">
            <strong style="color:var(--gold);flex:1;letter-spacing:.08em;">机场快捷对比池 (最多 4 家)</strong>
            <button type="button" class="modal-close" data-close-modal="compare-drawer-modal">关闭</button>
          </div>
          <div class="modal-body" id="compare-drawer-body"></div>
        </div>`;
      document.body.appendChild(cmpModal);
    }
  }

  function renderSearchResults(query) {
    const box = document.getElementById("global-search-results");
    if (!box) return;
    const q = (query || "").trim().toLowerCase();
    const results = [];

    AIRPORTS.forEach((a) => {
      const hay = `${a.name} ${a.english} ${a.coupon} ${a.lineType} ${a.priceSummary} ${a.tags.join(" ")} ${a.protocol}`.toLowerCase();
      if (!q || hay.includes(q)) {
        results.push({
          type: a.status === "alert" ? "预警机场" : "实测机场",
          title: `${a.name} (${a.english}) · 评分 ${a.score}`,
          desc: `${a.priceSummary} · ${a.lineType}${a.coupon ? " · 码: " + a.coupon : ""}`,
          href: `review.html?id=${a.id}`
        });
      }
    });

    if (q) {
      AI_TOOLS.forEach((t) => {
        const hay = `${t.name} ${t.badge} ${t.desc} ${t.netReq}`.toLowerCase();
        if (hay.includes(q)) {
          results.push({
            type: "AI 工具",
            title: `${t.name} · ${t.badge}`,
            desc: t.netReq,
            href: `ai-tools.html`
          });
        }
      });

      GLOBAL_FAQS.forEach((f) => {
        const hay = `${f.q} ${f.a}`.toLowerCase();
        if (hay.includes(q)) {
          results.push({
            type: "常见问题",
            title: f.q,
            desc: f.a.slice(0, 78) + "…",
            href: `faq.html`
          });
        }
      });
    }

    const slice = results.slice(0, 12);
    if (!slice.length) {
      box.innerHTML = `<div class="callout gold"><strong>未找到匹配「${escapeHtml(q)}」的条目</strong><p>试试搜索：速界、二猫云、光年梯、IPLC、ChatGPT、sujie888 或 TUN 模式。</p></div>`;
      return;
    }

    box.innerHTML = slice
      .map(
        (r) => `
      <a class="search-result-item" href="${r.href}">
        <div>
          <strong>${escapeHtml(r.title)}</strong>
          <small>${escapeHtml(r.desc)}</small>
        </div>
        <span class="tag-chip ${r.type === "预警机场" ? "crimson" : r.type === "AI 工具" ? "gold" : "cyan"}">${r.type}</span>
      </a>`
      )
      .join("");
  }

  function renderCompareDrawer() {
    const body = document.getElementById("compare-drawer-body");
    if (!body) return;
    const ids = getCompareIds();
    const listHtml = ids
      .map((id) => {
        const a = getAirportById(id);
        return `
        <div class="search-result-item">
          <div>
            <strong>#${a.rank} ${a.name} <span style="color:var(--gold);font-family:var(--font-mono);font-size:12px;">${a.score}分</span></strong>
            <small>${a.priceSummary} · ${a.lineType}</small>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <a class="btn btn-sm" href="review.html?id=${a.id}">评测</a>
            <button type="button" class="btn btn-sm" data-drawer-remove="${a.id}">移出</button>
          </div>
        </div>`;
      })
      .join("");

    body.innerHTML = `
      ${listHtml}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:10px;padding-top:12px;border-top:1px solid var(--border-line);">
        <span style="font-size:12px;color:var(--text-muted);">当前已选 ${ids.length}/4 家，支持全参数并排对比</span>
        <a class="btn btn-primary" href="compare.html?ids=${ids.join(",")}">打开深度对比矩阵 →</a>
      </div>`;

    body.querySelectorAll("[data-drawer-remove]").forEach((btn) => {
      btn.addEventListener("click", () => {
        toggleCompareId(btn.getAttribute("data-drawer-remove"));
        renderCompareDrawer();
      });
    });
  }

  function initModals() {
    ensureModals();
    const searchModal = document.getElementById("search-modal");
    const compareModal = document.getElementById("compare-drawer-modal");
    const searchInput = document.getElementById("global-search-input");

    const openSearch = () => {
      searchModal.hidden = false;
      renderSearchResults(searchInput.value);
      setTimeout(() => searchInput.focus(), 30);
    };

    const openCompare = () => {
      renderCompareDrawer();
      compareModal.hidden = false;
    };

    document.querySelectorAll("[data-open-search]").forEach((btn) => btn.addEventListener("click", openSearch));
    document.querySelectorAll("[data-open-compare]").forEach((btn) => btn.addEventListener("click", openCompare));

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = document.getElementById(btn.getAttribute("data-close-modal"));
        if (target) target.hidden = true;
      });
    });

    [searchModal, compareModal].forEach((m) => {
      m.addEventListener("click", (e) => {
        if (e.target === m) m.hidden = true;
      });
    });

    searchInput.addEventListener("input", () => renderSearchResults(searchInput.value));

    window.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
      }
      if (e.key === "Escape") {
        searchModal.hidden = true;
        compareModal.hidden = true;
      }
    });
  }

  /* ---------- 通用点击代理（复制优惠码 / 加入对比） ---------- */
  function initGlobalDelegation() {
    document.addEventListener("click", (e) => {
      const copyBtn = e.target.closest("[data-copy-code]");
      if (copyBtn) {
        e.preventDefault();
        copyText(copyBtn.getAttribute("data-copy-code"));
        return;
      }
      const cmpBtn = e.target.closest("[data-compare-toggle]");
      if (cmpBtn) {
        e.preventDefault();
        toggleCompareId(cmpBtn.getAttribute("data-compare-toggle"));
      }
    });
  }

  /* ---------- 通用过滤条 ---------- */
  function initFilterBars() {
    document.querySelectorAll("[data-filter-bar]").forEach((bar) => {
      const targetSelector = bar.getAttribute("data-filter-bar");
      const items = document.querySelectorAll(targetSelector);
      const buttons = bar.querySelectorAll("[data-filter]");
      buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = btn.getAttribute("data-filter");
          buttons.forEach((b) => b.classList.toggle("active", b === btn));
          items.forEach((item) => {
            const cats = (item.getAttribute("data-cats") || "").split(/\s+/);
            const show = val === "all" || cats.includes(val);
            item.style.display = show ? "" : "none";
          });
        });
      });
    });
  }

  /* ---------- 机场对比页交互 (compare.html) ---------- */
  function initComparePage() {
    const root = document.getElementById("compare-matrix-root");
    if (!root) return;

    const urlIds = new URLSearchParams(location.search).get("ids");
    let selected = urlIds
      ? urlIds.split(",").filter((id) => AIRPORTS.some((a) => a.id === id)).slice(0, 4)
      : getCompareIds();
    if (selected.length < 2) selected = ["speed", "edge", "guangnian"];

    const selectorsWrap = document.getElementById("compare-selectors");
    const presetWrap = document.getElementById("compare-presets");

    function renderSelectors() {
      if (!selectorsWrap) return;
      selectorsWrap.innerHTML = [0, 1, 2, 3]
        .map((slot) => {
          const cur = selected[slot] || "";
          const opts = AIRPORTS.map(
            (a) => `<option value="${a.id}" ${a.id === cur ? "selected" : ""}>#${a.rank} ${a.name} (${a.score}分)</option>`
          ).join("");
          return `
          <div class="form-field">
            <label for="cmp-slot-${slot}">对比槽位 0${slot + 1}</label>
            <select id="cmp-slot-${slot}" data-cmp-slot="${slot}">
              ${slot >= 2 ? `<option value="" ${!cur ? "selected" : ""}>— 不启用此列 —</option>` : ""}
              ${opts}
            </select>
          </div>`;
        })
        .join("");

      selectorsWrap.querySelectorAll("select").forEach((sel) => {
        sel.addEventListener("change", () => {
          const vals = [...selectorsWrap.querySelectorAll("select")].map((s) => s.value).filter(Boolean);
          selected = [...new Set(vals)];
          if (selected.length < 2) {
            showToast("请至少选择 2 家不同机场进行横向对比");
            return;
          }
          saveCompareIds(selected);
          renderMatrix();
        });
      });
    }

    function calcPerGB(a) {
      if (!a.monthlyPrice || !a.baseTrafficGB) return "待官网核验";
      return `约 ¥${(a.monthlyPrice / a.baseTrafficGB).toFixed(2)} / GB`;
    }

    function renderMatrix() {
      const list = selected.map((id) => getAirportById(id));
      const rows = [
        { label: "和风制御状态", fn: (a) => `<span class="status-label ${a.status}">${a.statusText}</span>` },
        {
          label: "综合量化评分",
          fn: (a) => `
            <strong style="font-family:var(--font-mono);font-size:16px;color:var(--gold-bright);">${a.score} / 100</strong>
            <div class="meter-track" style="margin-top:6px;"><div class="meter-fill ${a.status}" style="width:${a.score}%"></div></div>`
        },
        { label: "年付折算月价", fn: (a) => (a.annualMonthlyPrice ? `<strong style="color:var(--gold-bright);font-family:var(--font-mono);">约 ¥${a.annualMonthlyPrice.toFixed(1)}/月</strong>` : "待核验") },
        { label: "真实月付起步", fn: (a) => (a.monthlyPrice ? `¥${a.monthlyPrice}/月 · ${a.baseTrafficGB}GB` : "官网实时") },
        { label: "月付单 GB 成本", fn: (a) => `<span style="font-family:var(--font-mono);">${calcPerGB(a)}</span>` },
        { label: "跨境线路架构", fn: (a) => `<strong>${a.lineType}</strong><br><small style="color:var(--text-muted);">${a.bandwidth}</small>` },
        { label: "传输协议", fn: (a) => `<span class="tag-chip cyan">${a.protocol}</span>` },
        { label: "实测节点与入口", fn: (a) => `${a.nodesSummary}<br><small style="color:var(--text-muted);">${a.latencyNote}</small>` },
        { label: "原生 IP / AI 解锁", fn: (a) => `${a.nativeIP ? '<span class="tag-chip cyan">原生 IP</span> ' : ""}${a.aiUnlock}` },
        { label: "设备与客户端支持", fn: (a) => `${a.deviceLimit}<br><small style="color:var(--text-muted);">${a.clientInfo}</small>` },
        {
          label: "独家优惠码",
          fn: (a) =>
            a.coupon
              ? `<div class="coupon-box"><span class="coupon-code">${a.coupon}</span><button type="button" class="btn-copy" data-copy-code="${a.coupon}">复制</button></div><br><small style="color:var(--text-muted);">${a.couponDesc}</small>`
              : `<span style="color:var(--text-muted);">${a.couponDesc}</span>`
        },
        {
          label: "操作直达",
          fn: (a) => `
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <a class="btn btn-sm" href="review.html?id=${a.id}">深度评测</a>
              <a class="btn btn-sm btn-primary" href="${a.url}" target="_blank" rel="noopener sponsored">直达官网 ↗</a>
            </div>`
        }
      ];

      root.innerHTML = `
        <div class="table-shell">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width:160px;">对比维度</th>
                ${list
                  .map(
                    (a) => `
                  <th>
                    <div class="table-brand">
                      <span class="airport-crest ${a.status === "running" ? "cyan" : a.status === "standby" ? "gold" : "crimson"}" style="width:32px;height:32px;font-size:14px;">${a.logo}</span>
                      <div><strong>${a.name}</strong><small>${a.english}</small></div>
                    </div>
                  </th>`
                  )
                  .join("")}
              </tr>
            </thead>
            <tbody>
              ${rows
                .map(
                  (r) => `
                <tr>
                  <td style="font-weight:700;color:var(--text-primary);background:rgba(10,17,32,0.55);">${r.label}</td>
                  ${list.map((a) => `<td>${r.fn(a)}</td>`).join("")}
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
    }

    if (presetWrap) {
      presetWrap.querySelectorAll("[data-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selected = btn.getAttribute("data-preset").split(",");
          saveCompareIds(selected);
          renderSelectors();
          renderMatrix();
          showToast(`已切换预设对比组：${btn.textContent.trim()}`);
        });
      });
    }

    renderSelectors();
    renderMatrix();
  }

  /* ---------- 机场排行子榜单切换 (ranking.html) ---------- */
  function initRankingPage() {
    const listRoot = document.getElementById("ranking-dynamic-list");
    const tabs = document.querySelectorAll("[data-rank-mode]");
    if (!listRoot || !tabs.length) return;

    function renderBoard(mode) {
      const sorted = [...AIRPORTS].sort((a, b) => {
        if (mode === "value") return b.scores.value - a.scores.value || b.score - a.score;
        if (mode === "unlock") return b.scores.unlock - a.scores.unlock || b.score - a.score;
        if (mode === "nodes") return b.nodeCount - a.nodeCount || b.score - a.score;
        if (mode === "transparency") return b.scores.transparency - a.scores.transparency || b.score - a.score;
        return a.rank - b.rank;
      });

      const modeLabel = {
        overall: "综合总分",
        value: "性价比得分",
        unlock: "AI/流媒体解锁得分",
        nodes: "实测节点规模",
        transparency: "数据透明度得分"
      }[mode];

      listRoot.innerHTML = sorted
        .map((a, idx) => {
          const metricVal =
            mode === "value"
              ? a.scores.value
              : mode === "unlock"
              ? a.scores.unlock
              : mode === "transparency"
              ? a.scores.transparency
              : mode === "nodes"
              ? Math.min(100, Math.round((a.nodeCount / 68) * 100))
              : a.score;

          const metricDisplay =
            mode === "nodes"
              ? a.nodeCount > 0
                ? `${a.nodeCount} 个实测节点`
                : "待复核 / 订阅可见"
              : `${metricVal} / 100`;

          return `
          <article class="telemetry-card status-${a.status}">
            <div class="telemetry-top">
              <div class="telemetry-identity">
                <span class="airport-crest ${a.status === "running" ? "cyan" : a.status === "standby" ? "gold" : "crimson"}">${a.logo}</span>
                <div class="telemetry-name">
                  <h3><span class="rank-num">NO.${String(idx + 1).padStart(2, "0")}</span> ${a.name}</h3>
                  <small>${a.english} · ${a.lineType} · ${a.protocol}</small>
                </div>
              </div>
              <span class="status-label ${a.status}">${a.statusText}</span>
            </div>
            <div class="meter-wrap">
              <div class="meter-track"><div class="meter-fill ${a.status}" style="width:${Math.max(12, metricVal)}%"></div></div>
              <div class="meter-meta">
                <span>${modeLabel}：${metricDisplay}</span>
                <span>稳定 ${a.scores.stability} · 性价比 ${a.scores.value} · 线路 ${a.scores.line} · 解锁 ${a.scores.unlock} · 透明 ${a.scores.transparency}</span>
              </div>
            </div>
            <div class="telemetry-specs">
              <div class="spec-cell"><span>起步资费</span><strong class="price-accent">${a.priceSummary}</strong></div>
              <div class="spec-cell"><span>实测节点/入口</span><strong>${a.nodesSummary}</strong></div>
              <div class="spec-cell"><span>专属优惠码</span><strong>${a.coupon ? `${a.coupon} (${a.couponDesc})` : a.couponDesc}</strong></div>
            </div>
            <div class="card-actions">
              <a class="btn btn-sm" href="review.html?id=${a.id}">查看独立测评</a>
              <button type="button" class="btn btn-sm btn-compare-toggle" data-compare-toggle="${a.id}">+ 加入对比</button>
              ${a.coupon ? `<button type="button" class="btn btn-sm" data-copy-code="${a.coupon}">复制码 ${a.coupon}</button>` : ""}
              <a class="btn btn-sm ${a.status === "alert" ? "btn-crimson" : "btn-primary"}" href="${a.url}" target="_blank" rel="noopener sponsored">直达官网 ↗</a>
            </div>
          </article>`;
        })
        .join("");

      syncCompareUI();
    }

    tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        tabs.forEach((t) => t.classList.toggle("active", t === btn));
        renderBoard(btn.getAttribute("data-rank-mode"));
      });
    });

    renderBoard("overall");
  }

  /* ---------- 价格套餐预算匹配计算器 (pricing.html) ---------- */
  function initPricingCalculator() {
    const form = document.getElementById("pricing-calc-form");
    const output = document.getElementById("pricing-calc-output");
    if (!form || !output) return;

    function runCalc() {
      const budget = Number(document.getElementById("calc-budget").value);
      const billing = document.getElementById("calc-billing").value;
      const linePref = document.getElementById("calc-line").value;

      let pool = AIRPORTS.filter((a) => a.verified);
      if (linePref === "iplc") {
        pool = pool.filter((a) => a.categories.includes("iplc"));
      }
      if (billing === "unlimited") {
        pool = pool.filter((a) => a.categories.includes("unlimited"));
      } else if (billing === "annual") {
        pool = pool.filter((a) => a.annualMonthlyPrice !== null && a.annualMonthlyPrice <= budget);
      } else {
        pool = pool.filter((a) => a.monthlyPrice !== null && a.monthlyPrice <= budget);
      }

      pool.sort((a, b) => b.score - a.score);

      if (!pool.length) {
        output.innerHTML = `<div class="callout gold"><strong>当前条件下暂无完全匹配项</strong><p>请适当放宽月预算至 ¥20–¥25，或切换为「年付折算」即可看到 10 元内高性价比专线方案。</p></div>`;
        return;
      }

      output.innerHTML = `
        <div class="telemetry-grid">
          ${pool
            .slice(0, 4)
            .map(
              (a) => `
            <article class="telemetry-card status-${a.status}">
              <div class="telemetry-top">
                <div class="telemetry-identity">
                  <span class="airport-crest ${a.status === "running" ? "cyan" : "gold"}">${a.logo}</span>
                  <div class="telemetry-name">
                    <h3>${a.name}</h3>
                    <small>${a.lineType} · ${a.deviceLimit}</small>
                  </div>
                </div>
                <span class="status-label ${a.status}">评分 ${a.score}</span>
              </div>
              <div class="meter-track"><div class="meter-fill ${a.status}" style="width:${a.score}%"></div></div>
              <p class="telemetry-desc"><strong>推荐理由：</strong>${a.priceSummary}。${a.fit}</p>
              <div class="card-actions">
                <a class="btn btn-sm" href="review.html?id=${a.id}">看完整价目</a>
                ${a.coupon ? `<button type="button" class="btn btn-sm btn-gold" data-copy-code="${a.coupon}">复制码 ${a.coupon}</button>` : ""}
                <a class="btn btn-sm btn-primary" href="${a.url}" target="_blank" rel="noopener sponsored">直达官网 ↗</a>
              </div>
            </article>`
            )
            .join("")}
        </div>`;
    }

    form.querySelectorAll("select").forEach((s) => s.addEventListener("change", runCalc));
    runCalc();
  }

  /* ---------- 独立深度评测页渲染 (review.html) ---------- */
  function initReviewPage() {
    const root = document.getElementById("review-root");
    if (!root) return;

    const id = new URLSearchParams(location.search).get("id") || "speed";
    const item = getAirportById(id);
    const idx = AIRPORTS.findIndex((a) => a.id === item.id);
    const prev = AIRPORTS[(idx - 1 + AIRPORTS.length) % AIRPORTS.length];
    const next = AIRPORTS[(idx + 1) % AIRPORTS.length];

    document.title = `${item.name} (${item.english}) 2026 深度实测评测・套餐价格与优惠码｜机场大全`;
    const reviewUrl = `${SITE_META.url}/review.html?id=${item.id}`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        "content",
        `${item.name}（${item.english}）2026 后台实测深度评测：综合评分 ${item.score}/100，${item.priceSummary}，${item.lineType}，${item.nodesSummary}，附独家优惠码与客户端使用教程。`
      );
    }
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) canonicalEl.setAttribute("href", reviewUrl);
    const jsonLdEl = document.getElementById("review-jsonld");
    if (jsonLdEl) {
      jsonLdEl.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Review",
            name: `${item.name} (${item.english}) 2026 深度评测`,
            url: reviewUrl,
            inLanguage: "zh-CN",
            dateModified: "2026-12-06",
            author: { "@type": "Organization", name: "机场大全", url: SITE_META.url },
            itemReviewed: {
              "@type": "Service",
              name: `${item.name} (${item.english})`,
              description: `${item.priceSummary} · ${item.lineType}`
            },
            reviewRating: {
              "@type": "Rating",
              ratingValue: item.score,
              bestRating: 100,
              worstRating: 0
            }
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "首页", item: `${SITE_META.url}/` },
              { "@type": "ListItem", position: 2, name: "机场排行", item: `${SITE_META.url}/ranking.html` },
              { "@type": "ListItem", position: 3, name: item.name, item: reviewUrl }
            ]
          }
        ]
      });
    }

    const headerTitle = document.getElementById("review-header-title");
    if (headerTitle) headerTitle.textContent = `${item.name} ・ 深度评测档案`;

    const subScores = [
      ["综合稳定性", item.scores.stability],
      ["套餐性价比", item.scores.value],
      ["专线与带宽规格", item.scores.line],
      ["AI / 流媒体解锁", item.scores.unlock],
      ["后台数据透明度", item.scores.transparency]
    ];

    root.innerHTML = `
      <nav class="breadcrumb" aria-label="面包屑导航">
        <a href="index.html">首页</a><span>/</span>
        <a href="ranking.html">16家机场排行</a><span>/</span>
        <strong style="color:var(--gold);">${item.name} (${item.english})</strong>
      </nav>

      <section class="hero-board">
        <div class="telemetry-top" style="margin-bottom:14px;flex-wrap:wrap;">
          <div class="telemetry-identity">
            <span class="airport-crest ${item.status === "running" ? "cyan" : item.status === "standby" ? "gold" : "crimson"}" style="width:48px;height:48px;font-size:22px;">${item.logo}</span>
            <div>
              <span class="eyebrow" style="margin-bottom:4px;">VERIFIED TELEMETRY · RANK #${String(item.rank).padStart(2, "0")}</span>
              <h1 style="margin:0;">${item.name} <span style="font-size:18px;color:var(--text-muted);font-weight:500;">${item.english}</span></h1>
            </div>
          </div>
          <span class="status-label ${item.status}" style="font-size:15px;">${item.statusText} · ${item.score}/100</span>
        </div>

        <div class="meter-wrap" style="margin-bottom:16px;">
          <div class="meter-track" style="height:8px;"><div class="meter-fill ${item.status}" style="width:${item.score}%"></div></div>
          <div class="meter-meta"><span>核验状态：${item.verifiedAt}</span><span>${item.nodesSummary} · ${item.latencyNote}</span></div>
        </div>

        <p class="hero-lead">${item.lead}</p>
        <div class="tag-row" style="margin-bottom:18px;">
          ${item.tags.map((t) => `<span class="tag-chip ${item.status === "alert" ? "crimson" : "cyan"}">${t}</span>`).join("")}
        </div>
        <div class="hero-actions">
          <a class="btn ${item.status === "alert" ? "btn-crimson" : "btn-primary"}" href="${item.url}" target="_blank" rel="noopener sponsored">直达 ${item.name} 官网入口 ↗</a>
          ${item.coupon ? `<button type="button" class="btn btn-gold" data-copy-code="${item.coupon}">复制专属优惠码：${item.coupon}</button>` : ""}
          <button type="button" class="btn btn-compare-toggle" data-compare-toggle="${item.id}">+ 加入对比</button>
          <a class="btn" href="compare.html?ids=${item.id},speed,ermao">与旗舰横向对比</a>
        </div>
      </section>

      <div class="article-grid">
        <article style="display:flex;flex-direction:column;gap:22px;">
          <section class="panel-box" id="sec-scores">
            <div class="section-head">
              <div><h2>01 · 五维量化评分控制盘</h2><p>严格依据本站《榜单规则》的后台核验指标生成</p></div>
            </div>
            <div style="display:flex;flex-direction:column;gap:12px;">
              ${subScores
                .map(
                  ([label, val]) => `
                <div>
                  <div class="meter-meta" style="margin-bottom:5px;"><strong style="color:var(--text-primary);">${label}</strong><span>${val} / 100</span></div>
                  <div class="meter-track"><div class="meter-fill ${item.status}" style="width:${val}%"></div></div>
                </div>`
                )
                .join("")}
            </div>
            <div class="callout ${item.status === "alert" ? "crimson" : ""}" style="margin-top:18px;">
              <strong>实测核验证据</strong>
              <p>${item.evidence}</p>
            </div>
            <div class="callout gold">
              <strong>编辑适用人群判断</strong>
              <p>${item.fit} ｜ <strong>风险提示：</strong>${item.caution}</p>
            </div>
          </section>

          <section class="panel-box" id="sec-prices">
            <div class="section-head">
              <div><h2>02 · 完整套餐价格与优惠方案</h2><p>${item.priceSummary}</p></div>
            </div>
            <ul class="prose-list">
              ${item.priceLines.map((line) => `<li>${line}</li>`).join("")}
            </ul>
            <p style="font-size:13px;color:var(--text-muted);margin-top:12px;">
              注：机场价格与活动可能随时调整，下单请以官网结账页实时金额为准。建议新用户优先月付验证，再决定是否转年付。
              查看 <a href="pricing.html">16家完整价格套餐与预算计算器 →</a>
            </p>
          </section>

          <section class="panel-box" id="sec-speed">
            <div class="section-head">
              <div><h2>03 · 测速口径、节点与专线拓扑</h2><p>${item.lineType} · ${item.protocol} · ${item.bandwidth}</p></div>
            </div>
            <p style="color:var(--text-secondary);margin-top:0;"><strong>节点概况：</strong>${item.nodeInfo}</p>
            <p style="color:var(--text-secondary);"><strong>测速与状态说明：</strong>${item.speedReport}</p>
            <p style="color:var(--text-secondary);"><strong>IPLC / IEPL 核验：</strong>${item.ipInfo}</p>
            <p style="color:var(--text-secondary);"><strong>客户端兼容：</strong>${item.clientInfo}</p>
            <div class="topology-flow" aria-label="典型访问路径拓扑">
              ${item.topology
                .map(
                  (node, i) => `
                <div class="topology-node"><span>STEP 0${i + 1}</span><strong>${node}</strong></div>
                ${i < item.topology.length - 1 ? '<span class="topology-arrow">→</span>' : ""}`
                )
                .join("")}
            </div>
          </section>

          <section class="panel-box" id="sec-unlock">
            <div class="section-head">
              <div><h2>04 · AI 工具与流媒体解锁评估</h2><p>ChatGPT / Claude / Gemini / Netflix / Disney+ / TikTok</p></div>
            </div>
            <p style="color:var(--text-secondary);margin-top:0;">${item.unlockInfo}</p>
            <div class="callout">
              <strong>AI 账号防风控建议</strong>
              <p>使用 Claude、ChatGPT 与 Sora 时，建议固定选择美/日/新原生 IP 节点并开启 Clash Verge Rev 的 Rule 分流模式，避免频繁跨区切换 IP。查看 <a href="ai-tools.html">24款热门 AI 工具网络配置指南 →</a></p>
            </div>
          </section>

          <section class="panel-box" id="sec-guide">
            <div class="section-head">
              <div><h2>05 · 3 步极速上手与排障手册</h2><p>新手从注册到客户端导入完整流程</p></div>
            </div>
            <h3 style="font-size:15px;color:var(--gold);margin-top:0;">快速开通 3 步曲</h3>
            <ol class="prose-list">
              ${item.steps.map((s) => `<li>${s}</li>`).join("")}
            </ol>
            <h3 style="font-size:15px;color:var(--gold);margin-top:18px;">常见问题快速排查</h3>
            <ul class="prose-list">
              ${item.troubleshoot.map((t) => `<li>${t}</li>`).join("")}
            </ul>
          </section>

          <section class="panel-box" id="sec-faq">
            <div class="section-head">
              <div><h2>06 · 关于 ${item.name} 的 5 个高频问答</h2><p>透明解答用户最关心的资费、协议与售后问题</p></div>
            </div>
            <div class="faq-list">
              ${item.faqs
                .map(
                  ([q, a], i) => `
                <details class="faq-item" ${i === 0 ? "open" : ""}>
                  <summary>${q}</summary>
                  <div class="faq-body">${a}</div>
                </details>`
                )
                .join("")}
            </div>
          </section>
        </article>

        <aside class="article-aside">
          <div class="panel-box">
            <span class="eyebrow">评测章节目录</span>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:13.5px;">
              <a href="#sec-scores">01 · 五维量化评分控制盘</a>
              <a href="#sec-prices">02 · 完整套餐价格与优惠</a>
              <a href="#sec-speed">03 · 节点与专线拓扑</a>
              <a href="#sec-unlock">04 · AI 与流媒体解锁</a>
              <a href="#sec-guide">05 · 上手步骤与排障手册</a>
              <a href="#sec-faq">06 · 5 个高频常见问题</a>
            </div>
          </div>

          <div class="panel-box">
            <span class="eyebrow">切换其它 15 家评测</span>
            <div style="display:flex;flex-direction:column;gap:6px;max-height:360px;overflow-y:auto;">
              ${AIRPORTS.map(
                (a) => `
                <a href="review.html?id=${a.id}" style="display:flex;justify-content:space-between;align-items:center;padding:7px 9px;border-radius:2px;background:${a.id === item.id ? "var(--bg-nav-active)" : "transparent"};color:${a.id === item.id ? "#fff" : "var(--text-secondary)"};font-size:13px;">
                  <span>#${a.rank} ${a.name}</span>
                  <span style="font-family:var(--font-mono);font-size:11px;color:${a.status === "running" ? "var(--cyan)" : a.status === "standby" ? "var(--gold)" : "var(--crimson-bright)"};">${a.score}分</span>
                </a>`
              ).join("")}
            </div>
          </div>
        </aside>
      </div>

      <nav style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:26px;" aria-label="上下篇评测翻页">
        <a class="panel-box" href="review.html?id=${prev.id}">
          <span style="font-size:12px;color:var(--text-muted);display:block;">← 上一篇实测</span>
          <strong style="color:var(--text-primary);">#${prev.rank} ${prev.name} (${prev.score}分)</strong>
        </a>
        <a class="panel-box" style="text-align:right;" href="review.html?id=${next.id}">
          <span style="font-size:12px;color:var(--text-muted);display:block;">下一篇实测 →</span>
          <strong style="color:var(--text-primary);">#${next.rank} ${next.name} (${next.score}分)</strong>
        </a>
      </nav>`;

    syncCompareUI();
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  document.addEventListener("DOMContentLoaded", () => {
    initSidebar();
    initModals();
    initGlobalDelegation();
    initFilterBars();
    initComparePage();
    initRankingPage();
    initPricingCalculator();
    initReviewPage();
    syncCompareUI();
  });
})();
