const faNum = (n) => Number(n).toLocaleString("fa-IR");
const faDay = (n) => Number(n).toLocaleString("fa-IR", { useGrouping: false });

const tableEl = document.getElementById("table");
const tbody = document.getElementById("tableBody");
const noticeEl = document.getElementById("notice");
const tableTitle = document.getElementById("tableTitle");
const chartTitle = document.getElementById("chartTitle");
const tableBtn = document.getElementById("tableBtn");
const chartBtn = document.getElementById("chartBtn");
const chartWrapperEl = document.getElementById("chartWrapper");
const totalChartEl = document.getElementById("totalChart");
const billsChartEl = document.getElementById("billsChart");
const maintenanceChartEl = document.getElementById("maintenanceChart");
const tabs = document.querySelectorAll(".section-header");

const dialog = document.getElementById("expenseDialog");
const titleEl = document.getElementById("modalTitle");
const descEl = document.getElementById("modalDesc");
const descElTitle = document.getElementById("modalDescTitle");
const subsSection = document.getElementById("subsSection");
const subsBody = document.getElementById("modalSubs");
const gallerySection = document.getElementById("gallerySection");
const galleryEl = document.getElementById("modalGallery");
const closeBtn = document.getElementById("modalClose");

/* lightbox */
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");
const lightboxClose = document.getElementById("lightboxClose");
const lightboxPrev = document.getElementById("lightboxPrev");
const lightboxNext = document.getElementById("lightboxNext");
const lightboxCounter = document.getElementById("lightboxCounter");

let lightboxImages = [];
let lightboxIndex = 0;

function createSpinner() {
  const spinner = document.createElement("img");
  spinner.className = "spinner";
  spinner.setAttribute(
    "src",
    "https://raw.githubusercontent.com/n3r4zzurr0/svg-spinners/main/preview/bars-scale-fade-black-36.svg",
  );
  return spinner;
}

/* Single source of truth for image paths.
   data.json stores base names like "invoices/foo" (no extension). */
const imgPath = (src) => src + ".webp";

function openLightbox(images, index) {
  lightboxImages = images;
  lightboxIndex = index;
  updateLightbox();
  lightbox.showModal();
}

function updateLightbox() {
  lightboxImg.src = imgPath(lightboxImages[lightboxIndex]);
  lightboxImg.alt = "تصویر فاکتور " + faNum(lightboxIndex + 1);
  const multiple = lightboxImages.length > 1;
  lightboxPrev.hidden = !multiple;
  lightboxNext.hidden = !multiple;
  lightboxCounter.textContent = multiple
    ? faNum(lightboxIndex + 1) + " / " + faNum(lightboxImages.length)
    : "";
}

function lightboxStep(delta) {
  if (lightboxImages.length < 2) return;
  lightboxIndex =
    (lightboxIndex + delta + lightboxImages.length) % lightboxImages.length;
  updateLightbox();
}

lightboxClose.addEventListener("click", () => lightbox.close());
lightboxPrev.addEventListener("click", () => lightboxStep(-1));
lightboxNext.addEventListener("click", () => lightboxStep(1));
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) lightbox.close();
});
lightbox.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft")
    lightboxStep(1); // RTL: left = next
  else if (e.key === "ArrowRight") lightboxStep(-1);
});

/* expense modal */
function openModal(item, monthName) {
  titleEl.textContent = item.title;
  const small = document.createElement("small");
  small.textContent = monthName + " — " + faDay(item.day);
  titleEl.appendChild(small);

  descEl.textContent = item.desc || "";
  descEl.style.display = item.desc ? "block" : "none";
  descElTitle.style.display = item.desc ? "block" : "none";

  // subs
  subsBody.innerHTML = "";
  if (item.subs && item.subs.length) {
    subsSection.style.display = "block";
    item.subs.forEach((sub) => {
      const tr = document.createElement("tr");
      const tdTitle = document.createElement("td");
      tdTitle.textContent = sub.title;
      const tdAmount = document.createElement("td");
      tdAmount.className = "total";
      tdAmount.textContent = faNum(sub.amount);
      tr.appendChild(tdTitle);
      tr.appendChild(tdAmount);
      subsBody.appendChild(tr);
    });
  } else {
    subsSection.style.display = "none";
  }

  // gallery — buttons that open the lightbox
  galleryEl.innerHTML = "";
  const images = item.images || [];
  if (images.length) {
    gallerySection.style.display = "block";
    images.forEach((src, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-label", "باز کردن تصویر " + faNum(i + 1));
      const spinner = createSpinner();
      btn.appendChild(spinner);
      const img = document.createElement("img");
      img.src = src + ".webp";
      img.alt = "تصویر فاکتور " + faNum(i + 1);
      img.loading = "lazy";
      img.onerror = () => {
        btn.textContent = "تصویر بارگذاری نشد";
        btn.style.cssText =
          "display:flex;align-items:center;justify-content:center;font-size:0.75rem;color:#999;cursor:default;";
      };
      btn.appendChild(img);
      img.addEventListener("load", () => (spinner.style.display = "none"));
      btn.addEventListener("click", () => openLightbox(images, i));
      galleryEl.appendChild(btn);
    });
  } else {
    gallerySection.style.display = "none";
  }

  dialog.showModal();
}

/* helper for grand-total flex items */
function gtItem(labelText, valueText, className) {
  const wrap = document.createElement("div");
  wrap.className = "gt-item" + (className ? " " + className : "");
  const label = document.createElement("span");
  label.className = "gt-label";
  label.textContent = labelText;
  const value = document.createElement("span");
  value.className = "gt-value";
  value.textContent = valueText;
  wrap.append(label, value);
  return wrap;
}

/* ---------- RENDER ---------- */
function render(data) {
  if (data.title) {
    document.title = data.title;
  }
  if (data.notice) noticeEl.textContent = data.notice;

  tbody.innerHTML = "";
  let grandTotal = 0;
  let unPaidTotal = 0;

  let cleaningTotal = 0;
  let maintenanceTotal = 0;
  let billTotal = 0;
  const monthNames = [];
  const powerBillData = [];
  const waterBillData = [];
  const gasBillData = [];
  const billData = [];
  const maintenanceData = [];
  const cleaningData = [];

  (data.months || []).forEach((month) => {
    const monthTotal = month.items.reduce((acc, it) => acc + it.amount, 0);
    grandTotal += monthTotal;
    const monthSpan = month.items.length;
    monthNames.push(month.name);
    let monthMaintenanceTotal = 0;
    let monthBillTotal = 0;
    let monthCleaningTotal = 0;
    month.items.forEach((item, itemIndex) => {
      const hasDesc = item.desc && item.desc.trim().length > 0;
      const hasImages = item.images && item.images.length > 0;
      const hasSubs = item.subs && item.subs.length > 0;
      const hasDetail = hasDesc || hasImages || hasSubs;
      let titleCat;
      if (item.paid === false) unPaidTotal += item.amount;
      if (item.title.includes("قبض")) {
        billTotal += item.amount;
        monthBillTotal += item.amount;
        if (item.title.includes("قبض برق")) {
          // item.title = "⚡" + " " + item.title;
          // titleCat = "⚡";
          titleCat = "🧾";
          powerBillData.push(item.amount);
        } else if (item.title.includes("قبض آب")) {
          // item.title = "💧" + " " + item.title;
          // titleCat = "💧";
          titleCat = "🧾";
          waterBillData.push(item.amount);
        } else {
          // item.title = "🔥" + " " + item.title;
          // titleCat = "🔥";
          titleCat = "🧾";
          gasBillData.push(item.amount);
        }
      } else if (item.title === "نظافت") {
        // item.title = "🧹" + " " + item.title;
        titleCat = "🧹";
        cleaningTotal += item.amount;
        monthCleaningTotal += item.amount;
      } else {
        // item.title = "🔧" + " " + item.title;
        titleCat = "🔧";
        maintenanceTotal += item.amount;
        monthMaintenanceTotal += item.amount;
      }

      const tr = document.createElement("tr");
      tr.className = "expense";
      if (item.paid === false) tr.classList.add("unpaid");
      if (hasDetail) {
        tr.tabIndex = 0;
        tr.setAttribute("role", "button");
        tr.setAttribute("aria-haspopup", "dialog");
        tr.dataset.month = month.name;
        tr.dataset.item = JSON.stringify(item);
      } else {
        tr.classList.add("no-detail");
      }

      if (itemIndex === 0) {
        const tdMonth = document.createElement("td");
        tdMonth.className = "month";
        tdMonth.rowSpan = monthSpan;
        tdMonth.textContent = month.name;
        tr.appendChild(tdMonth);
      }

      const tdDate = document.createElement("td");
      const tdTitleCat = document.createElement("td");
      tdDate.className = "date";
      tdTitleCat.className = "category";
      tdDate.textContent = faDay(item.day);
      tdTitleCat.textContent = titleCat;
      tr.appendChild(tdDate);
      tr.appendChild(tdTitleCat);

      const tdCat = document.createElement("td");
      tdCat.className = "cat";

      const inner = document.createElement("div");
      inner.className = "cat-inner";

      const titleSpan = document.createElement("span");
      titleSpan.className = "cat-title";
      titleSpan.textContent = item.title;
      inner.appendChild(titleSpan);

      const badges = document.createElement("span");
      badges.className = "cat-badges";

      if (hasDesc || hasSubs) {
        const b = document.createElement("span");
        b.className = "badge badge-desc";
        b.textContent = "توضیحات";
        badges.appendChild(b);
      }
      if (hasImages) {
        const b = document.createElement("span");
        b.className = "badge badge-img";
        b.textContent = "فاکتور";
        badges.appendChild(b);
      }

      if (badges.childNodes.length) inner.appendChild(badges);
      tdCat.appendChild(inner);
      tr.appendChild(tdCat);

      const tdTotal = document.createElement("td");
      tdTotal.className = "total";
      tdTotal.textContent = faNum(item.amount);
      tr.appendChild(tdTotal);

      if (item.paid === false) {
        const b = document.createElement("span");
        b.className = "badge badge-unpaid";
        b.textContent = "دریافت نشده";
        tdTotal.appendChild(b);
      }

      tbody.appendChild(tr);
    });

    maintenanceData.push(monthMaintenanceTotal);
    billData.push(monthBillTotal);
    cleaningData.push(monthCleaningTotal);

    const subTr = document.createElement("tr");
    subTr.className = "subtotal";
    const tdLabel = document.createElement("td");
    tdLabel.colSpan = 4;
    tdLabel.textContent = "جمع " + month.name;
    const tdSum = document.createElement("td");
    tdSum.className = "total";
    tdSum.textContent = faNum(monthTotal);
    subTr.appendChild(tdLabel);
    subTr.appendChild(tdSum);
    tbody.appendChild(subTr);
  });

  // ---- grand total row ----
  const tenantCount = Number(data.tenantCount);
  const perUnitUnpaid = Math.round(unPaidTotal / tenantCount);
  const perUnitGrand = Math.round(grandTotal / tenantCount);

  const grandTr = document.createElement("tr");
  grandTr.className = "grand-total";
  const grandTd = document.createElement("td");
  grandTd.colSpan = 5;
  grandTd.className = "grand-td";

  const grandFlex = document.createElement("div");
  grandFlex.className = "grand-flex";
  grandFlex.append(
    gtItem("جمع دریافت نشده", faNum(unPaidTotal), "gt-unpaid"),
    gtItem(
      "سهم هر واحد (دریافت نشده)",
      faNum(perUnitUnpaid),
      "gt-share-unpaid",
    ),
    gtItem("جمع کل", faNum(grandTotal), "gt-grand"),
    gtItem("سهم هر واحد (جمع کل)", faNum(perUnitGrand), "gt-share-grand"),
  );

  grandTd.appendChild(grandFlex);
  grandTr.appendChild(grandTd);
  tbody.appendChild(grandTr);

  // ---- Chart ----
  new Chart(totalChartEl, {
    type: "doughnut",
    data: {
      labels: [
        `نظافت: ${faNum(cleaningTotal)}`,
        `تعمیرات: ${faNum(maintenanceTotal)}`,
        `قبض: ${faNum(billTotal)}`,
      ],
      datasets: [
        {
          label: "هزینه",
          data: [cleaningTotal, maintenanceTotal, billTotal],
          backgroundColor: ["#1F77B4", "#FF7F0E", "#2CA02C"],
          borderWidth: 1,
        },
      ],
    },
    options: {
      plugins: {
        legend: {
          labels: { font: { family: "vazirmatn" } },
        },
        title: {
          display: true,
          text: "نمایه هزینه ها",
          font: { family: "vazirmatn" },
        },
      },
    },
  });

  new Chart(billsChartEl, {
    type: "line",
    data: {
      labels: monthNames,
      datasets: [
        {
          label: "قبض آب",
          data: waterBillData,
          borderWidth: 1,
        },
        {
          label: "قبض گاز",
          data: [588100, 594300].concat(gasBillData.slice(1, -1)),
          borderWidth: 1,
        },
        {
          label: "قبض برق",
          data: powerBillData,
          borderWidth: 1,
        },
      ],
    },
    options: {
      plugins: {
        legend: {
          labels: { font: { family: "vazirmatn" } },
        },
        title: {
          display: true,
          text: "روند تغییرات قبض",
          font: {
            family: "vazirmatn",
          },
        },
      },
      scales: {
        x: {
          display: false,
        },
        y: {
          ticks: {
            callback: faNum,
            font: {
              family: "vazirmatn",
            },
          },
        },
      },
    },
  });

  new Chart(maintenanceChartEl, {
    type: "bar",
    data: {
      labels: monthNames,
      datasets: [
        {
          label: "تعمیرات",
          data: maintenanceData,
          backgroundColor: "#FF7F0E"
        },
        {
          label: "قبض",
          data: billData,
          backgroundColor: "#2CA02C"
        },
        {
          label: "نظافت",
          data: cleaningData,
          backgroundColor: "#1F77B4"
        },
      ],
    },
    options: {
      plugins: {
        legend: {
          labels: { font: { family: "vazirmatn" } },
        },
        title: {
          display: true,
          text: "هزینه کرد ماهیانه",
          font: {
            family: "vazirmatn",
          },
        },
      },
      scales: {
        x: {
          stacked: true,
          ticks: {
            font: {
              family: "vazirmatn",
            },
          },
        },
        y: {
          ticks: {
            callback: faNum,
            font: {
              family: "vazirmatn",
            },
          },
          beginAtZero: true,
          stacked: true,
        },
      },
    },
  });
}

/* ---------- ERROR STATE ---------- */
function showError(msg) {
  tbody.innerHTML =
    '<tr><td colspan="5" class="status-msg error">' + msg + "</td></tr>";
}

/* ---------- LOAD DATA ---------- */
fetch("data.json")
  .then((res) => {
    if (!res.ok) throw new Error("HTTP " + res.status);
    return res.json();
  })
  .then(render)
  .catch((err) => {
    console.error(err);
    showError("خطا در بارگذاری داده‌ها.");
  });

/* ---------- EVENT DELEGATION ---------- */
tbody.addEventListener("click", (e) => {
  const tr = e.target.closest("tr.expense");
  if (!tr || !tr.dataset.item) return;
  openModal(JSON.parse(tr.dataset.item), tr.dataset.month);
});

tbody.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const tr = e.target.closest("tr.expense");
  if (!tr || !tr.dataset.item) return;
  e.preventDefault();
  openModal(JSON.parse(tr.dataset.item), tr.dataset.month);
});

closeBtn.addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) dialog.close();
});

tableBtn.addEventListener("click", () => {
  tableEl.style.display = "flex";
  chartWrapperEl.style.display = "none";
  chartTitle.style.textDecoration = "none";
});

chartBtn.addEventListener("click", () => {
  chartWrapperEl.style.display = "flex";
  tableEl.style.display = "none";
  tableTitle.style.textDecoration = "none";
  setTimeout(() => (chartWrapperEl.style.margin = "auto"), 50);

  const totalChart = Chart.getChart("totalChart");
  if (totalChart) {
    totalChart.reset();
    totalChart.update();
  }

  const billChart = Chart.getChart("billChart");
  if (billChart) {
    billChart.reset();
    billChart.update();
  }
});

tabs.forEach((tab) => {
  const activate = () => {
    tabs.forEach((t) => {
      t.classList.remove("is-active");
      t.setAttribute("aria-selected", "false");
    });
    tab.classList.add("is-active");
    tab.setAttribute("aria-selected", "true");
  };

  tab.addEventListener("click", activate);
  tab.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      activate();
    }
  });
});
