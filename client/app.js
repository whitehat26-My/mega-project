const messageInput = document.getElementById("message-input");
const imageInput = document.getElementById("image-input");
const checkTextBtn = document.getElementById("check-text-btn");
const checkImageBtn = document.getElementById("check-image-btn");
const statusMessage = document.getElementById("status-message");

const verdictPanel = document.getElementById("verdict-panel");
const verdictCard = document.getElementById("verdict-card");
const verdictIcon = document.getElementById("verdict-icon");
const verdictTitle = document.getElementById("verdict-title");
const verdictCategory = document.getElementById("verdict-category");
const verdictExplanation = document.getElementById("verdict-explanation");
const redFlagsBlock = document.getElementById("redflags-block");
const redFlagsList = document.getElementById("redflags-list");
const verdictAction = document.getElementById("verdict-action");
const readAloudBtn = document.getElementById("read-aloud-btn");

const RISK_LABELS = {
  safe: { icon: "✅", title: "Selamat / Safe" },
  caution: { icon: "⚠️", title: "Berhati-hati / Caution" },
  scam: { icon: "🚨", title: "Amaran Scam / Scam Warning" },
};

const SPEECH_LANG = { en: "en-US", ms: "ms-MY", zh: "zh-CN", ta: "ta-IN" };

let lastSpeechText = "";

function setLoading(isLoading) {
  checkTextBtn.disabled = isLoading;
  checkImageBtn.disabled = isLoading;
  statusMessage.textContent = isLoading ? "Menyemak... / Checking..." : "";
}

function renderVerdict(verdict) {
  verdictPanel.classList.remove("hidden");
  verdictCard.className = `verdict-card ${verdict.riskLevel}`;

  const label = RISK_LABELS[verdict.riskLevel] ?? RISK_LABELS.safe;
  verdictIcon.textContent = label.icon;
  verdictTitle.textContent = label.title;

  verdictCategory.textContent = verdict.category ? verdict.category.name : "";
  verdictExplanation.textContent = verdict.explanation;
  verdictAction.textContent = verdict.recommendedAction;

  if (verdict.redFlags && verdict.redFlags.length > 0) {
    redFlagsBlock.classList.remove("hidden");
    redFlagsList.replaceChildren(
      ...verdict.redFlags.map((flag) => {
        const li = document.createElement("li");
        li.textContent = flag;
        return li;
      })
    );
  } else {
    redFlagsBlock.classList.add("hidden");
    redFlagsList.replaceChildren();
  }

  lastSpeechText = `${label.title}. ${verdict.explanation} ${verdict.recommendedAction}`;
  readAloudBtn.dataset.lang = SPEECH_LANG[verdict.language] || "en-US";

  verdictPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function renderError(message) {
  verdictPanel.classList.add("hidden");
  statusMessage.textContent = message;
}

async function checkText() {
  const text = messageInput.value.trim();
  if (!text) {
    renderError("Sila tampal mesej dahulu. / Please paste a message first.");
    return;
  }
  setLoading(true);
  try {
    const res = await fetch("/api/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Ralat tidak diketahui / Unknown error");
    renderVerdict(data);
    statusMessage.textContent = "";
  } catch (err) {
    renderError(`Ralat: ${err.message}`);
  } finally {
    setLoading(false);
  }
}

async function checkImage() {
  const file = imageInput.files[0];
  if (!file) {
    renderError("Sila pilih gambar dahulu. / Please choose an image first.");
    return;
  }
  setLoading(true);
  try {
    const formData = new FormData();
    formData.append("image", file);
    const res = await fetch("/api/check-image", { method: "POST", body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Ralat tidak diketahui / Unknown error");
    renderVerdict(data);
    statusMessage.textContent = "";
  } catch (err) {
    renderError(`Ralat: ${err.message}`);
  } finally {
    setLoading(false);
  }
}

function readAloud() {
  if (!lastSpeechText || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(lastSpeechText);
  utterance.lang = readAloudBtn.dataset.lang || "en-US";
  window.speechSynthesis.speak(utterance);
}

checkTextBtn.addEventListener("click", checkText);
checkImageBtn.addEventListener("click", checkImage);
readAloudBtn.addEventListener("click", readAloud);
