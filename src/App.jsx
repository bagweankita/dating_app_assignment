import React, { useMemo, useRef, useState } from "react";

const initialAnswers = {
  visibility: "",
  sharpness: "",
  expression: "",
  eyeContact: "",
  lighting: "",
  framing: "",
  background: "",
  company: "",
  authenticity: "",
  obstruction: "",
  safeToShare: false,
};

const scoreOptions = {
  visibility: { clear: 1.5, partial: 0.8, hidden: 0.2 },
  sharpness: { sharp: 0.5, soft: 0.3, blurry: 0.1 },
  expression: { smile: 0.85, relaxed: 0.7, serious: 0.45 },
  eyeContact: { camera: 0.65, away: 0.45, hidden: 0.25 },
  lighting: { good: 1.5, mixed: 0.9, dim: 0.3 },
  framing: { portrait: 1.5, waist: 1.3, full: 1.05, close: 0.7 },
  background: { clean: 1, some: 0.65, distracting: 0.25 },
  company: { solo: 0.75, group: 0.4 },
  authenticity: { recent: 0.75, unsure: 0.45, edited: 0.2 },
};

const fieldGroups = [
  {
    key: "visibility",
    title: "Can you see your face clearly?",
    options: [
      ["clear", "Yes, clearly"],
      ["partial", "Partly obscured"],
      ["hidden", "Hard to see"],
    ],
  },
  {
    key: "sharpness",
    title: "Does the image look sharp?",
    options: [
      ["sharp", "Yes, details look clear"],
      ["soft", "A little soft"],
      ["blurry", "Noticeably blurry"],
    ],
  },
  {
    key: "expression",
    title: "What feels closest to your expression?",
    options: [
      ["smile", "Warm, natural smile"],
      ["relaxed", "Relaxed / neutral"],
      ["serious", "Serious or tense"],
    ],
  },
  {
    key: "eyeContact",
    title: "Where are you looking?",
    options: [
      ["camera", "Toward the camera"],
      ["away", "Looking elsewhere"],
      ["hidden", "Eyes not visible"],
    ],
  },
  {
    key: "lighting",
    title: "How does the light feel?",
    options: [
      ["good", "Even, face is well lit"],
      ["mixed", "Uneven or a little shadowy"],
      ["dim", "Dim or strongly backlit"],
    ],
  },
  {
    key: "framing",
    title: "How are you framed?",
    options: [
      ["portrait", "Head and shoulders"],
      ["waist", "Waist-up"],
      ["full", "Full-body"],
      ["close", "Very close or partly cut off"],
    ],
  },
  {
    key: "background",
    title: "What is the background like?",
    options: [
      ["clean", "Simple and uncluttered"],
      ["some", "A little busy"],
      ["distracting", "Distracts from me"],
    ],
  },
  {
    key: "company",
    title: "Who else is in the frame?",
    options: [
      ["solo", "Just me"],
      ["group", "Other people are visible"],
    ],
  },
  {
    key: "authenticity",
    title: "Does it feel like a current, natural photo?",
    options: [
      ["recent", "Yes, recent and lightly edited"],
      ["unsure", "Not sure / a bit dated"],
      ["edited", "Heavily filtered or old"],
    ],
  },
  {
    key: "obstruction",
    title: "Anything covering your face or eyes?",
    options: [
      ["none", "No"],
      ["sunglasses", "Sunglasses"],
      ["covered", "Another obstruction"],
    ],
  },
];

const tips = {
  visibility: {
    partial: "Choose a frame where your face is fully in view; move hair or objects away from your eyes.",
    hidden: "Retake in a spot where your face is clearly visible, without anything covering it.",
  },
  sharpness: {
    soft: "Use the original photo instead of a screenshot or compressed copy; tap to focus and hold your phone steady.",
    blurry: "Retake in good light, tap to focus on the camera, and hold your phone steady or use a timer.",
  },
  expression: {
    serious: "Try a relaxed jaw and a small, genuine smile. Take a few frames while talking or laughing naturally.",
  },
  eyeContact: {
    away: "Try one frame looking toward the camera; keep another candid option if it feels more like you.",
    hidden: "Pick a frame where your eyes are visible and unobstructed.",
  },
  lighting: {
    mixed: "Face a window or open shade for softer, more even light; avoid strong light directly behind you.",
    dim: "Retake in brighter, indirect daylight. Face the light source rather than standing in front of it.",
  },
  framing: {
    waist: "A head-and-shoulders crop can make this a stronger first photo; keep a little space above your head.",
    full: "Consider a second, closer head-and-shoulders frame so your face reads clearly at thumbnail size.",
    close: "Step back slightly and include your full head and shoulders; avoid cutting off your chin or forehead.",
  },
  background: {
    some: "Shift a step or two to simplify the background and keep attention on you.",
    distracting: "Try a plain wall, greenery, or a quieter spot, and put some distance between you and the background.",
  },
  company: {
    group: "Use a solo image as your first photo. Save group shots for later, where friends are easy to distinguish.",
  },
  authenticity: {
    unsure: "Choose a more recent photo that looks like you today, with minimal retouching.",
    edited: "Use a current, lightly edited image so people get an honest sense of what meeting you would be like.",
  },
  obstruction: {
    sunglasses: "For a lead photo, try a frame without sunglasses so your eyes are visible.",
    covered: "For a lead photo, choose a frame without anything covering your face.",
  },
};

function getImageDetails(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      const { naturalWidth: width, naturalHeight: height } = image;
      URL.revokeObjectURL(url);
      resolve({ width, height, aspectRatio: width / height });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This image could not be opened. Try a JPG, PNG, or WebP photo."));
    };
    image.src = url;
  });
}

function calculateReport(photo) {
  const { answers, image } = photo;
  if (fieldGroups.some(({ key }) => !answers[key])) return null;
  const longestSide = Math.max(image.width, image.height);
  const resolutionPoints = longestSide >= 1200 ? 1 : longestSide >= 800 ? 0.85 : longestSide >= 500 ? 0.65 : longestSide >= 300 ? 0.4 : 0.2;
  const visibilityPoints = Math.max(0.2, scoreOptions.visibility[answers.visibility] - (answers.obstruction === "sunglasses" ? 0.3 : answers.obstruction === "covered" ? 0.6 : 0));
  const points = {
    "Image detail": { earned: resolutionPoints, max: 1, detail: `${image.width} × ${image.height} px` },
    "Sharpness": { earned: scoreOptions.sharpness[answers.sharpness], max: 0.5, detail: { sharp: "Clear details", soft: "A little soft", blurry: "Noticeably blurry" }[answers.sharpness] },
    "Face visibility": { earned: visibilityPoints, max: 1.5, detail: `${{ clear: "Clearly visible", partial: "Partly obscured", hidden: "Hard to see" }[answers.visibility]}${answers.obstruction === "sunglasses" ? " · sunglasses" : answers.obstruction === "covered" ? " · face covering" : ""}` },
    "Expression & gaze": { earned: scoreOptions.expression[answers.expression] + scoreOptions.eyeContact[answers.eyeContact], max: 1.5, detail: `${{ smile: "Natural smile", relaxed: "Relaxed expression", serious: "Serious expression" }[answers.expression]} · ${{ camera: "looking toward camera", away: "looking away", hidden: "eyes not visible" }[answers.eyeContact]}` },
    "Light": { earned: scoreOptions.lighting[answers.lighting], max: 1.5, detail: { good: "Even and clear", mixed: "Some unevenness", dim: "Dim or backlit" }[answers.lighting] },
    "Framing": { earned: scoreOptions.framing[answers.framing], max: 1.5, detail: { portrait: "Head and shoulders", waist: "Waist-up", full: "Full-body", close: "Close or cut off" }[answers.framing] },
    "Background": { earned: scoreOptions.background[answers.background], max: 1, detail: { clean: "Uncluttered", some: "A little busy", distracting: "Distracting" }[answers.background] },
    "Solo clarity": { earned: scoreOptions.company[answers.company], max: 0.75, detail: answers.company === "solo" ? "You are easy to identify" : "Other people share the frame" },
    "Current & natural": { earned: scoreOptions.authenticity[answers.authenticity], max: 0.75, detail: { recent: "Recent, lightly edited", unsure: "Possibly dated", edited: "Old or heavily filtered" }[answers.authenticity] },
  };
  const total = Object.values(points).reduce((sum, item) => sum + item.earned, 0);
  const deductions = [
    ...(resolutionPoints < 1 ? [{ key: "resolution", text: "Start from the original full-size photo rather than a screenshot or app-compressed copy." }] : []),
    ...Object.entries(tips)
      .flatMap(([key, options]) => options[answers[key]] ? [{ key, text: options[answers[key]] }] : []),
  ];
  const positive = Object.entries(points)
    .filter(([, item]) => item.earned / item.max >= 0.8)
    .map(([label, item]) => `${label}: ${item.detail.toLowerCase()}.`);
  const suitability = !answers.safeToShare
    ? { title: "Pause before posting", tone: "retake", summary: "The photo score is about presentation only. Post it only when you have permission and feel safe sharing it." }
    : total >= 7.5
    ? { title: "Good to use", tone: "good", summary: "This looks ready to lead with. The notes below are optional polish." }
    : total >= 5.5
      ? { title: "Promising — make a quick improvement", tone: "maybe", summary: "There is a good starting point here. Try the suggested change before making it your lead photo." }
      : { title: "Choose another or retake", tone: "retake", summary: "A fresh frame could make it much easier for someone to see and connect with you." };
  return { score: Math.round(total * 10) / 10, points, deductions, positive, suitability };
}

function Icon({ name, size = 20 }) {
  const shared = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  if (name === "spark") return <svg {...shared}><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z" /><path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" /></svg>;
  if (name === "upload") return <svg {...shared}><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" /><path d="M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" /></svg>;
  if (name === "shield") return <svg {...shared}><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></svg>;
  if (name === "arrow") return <svg {...shared}><path d="M5 12h14m-6-6 6 6-6 6" /></svg>;
  if (name === "check") return <svg {...shared}><path d="m5 12 4 4L19 6" /></svg>;
  return null;
}

function getId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatPoints(value) {
  return Number.isInteger(value) ? value.toFixed(1) : String(Number(value.toFixed(2)));
}

export default function App() {
  const [photos, setPhotos] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [compareMode, setCompareMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef(null);
  const activePhoto = photos.find((photo) => photo.id === activeId) || photos[0];
  const activeReport = useMemo(() => activePhoto ? calculateReport(activePhoto) : null, [activePhoto]);
  const answeredCount = activePhoto
    ? fieldGroups.filter(({ key }) => activePhoto.answers[key]).length
    : 0;
  const rankedPhotos = useMemo(() => photos
    .map((photo) => ({ ...photo, report: calculateReport(photo) }))
    .filter((photo) => photo.report)
    .sort((a, b) => b.report.score - a.report.score), [photos]);

  async function addFiles(fileList) {
    setError("");
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;
    const accepted = incoming.filter((file) => ["image/jpeg", "image/png", "image/webp"].includes(file.type));
    if (accepted.length !== incoming.length) setError("Use a JPG, PNG, or WebP image. Other file types were skipped.");
    const available = Math.max(0, (compareMode ? 3 : 1) - photos.length);
    const selected = accepted.slice(0, available);
    if (accepted.length > available) setError(compareMode ? "You can compare up to 3 photos. Extra files were skipped." : "Single-photo check is on. Switch to 3-photo compare to add more.");
    if (selected.some((file) => file.size > 10 * 1024 * 1024)) {
      setError("Each image must be 10 MB or smaller.");
      return;
    }
    if (!selected.length) return;
    setLoading(true);
    try {
      const added = await Promise.all(selected.map(async (file) => ({
        id: getId(),
        file,
        url: URL.createObjectURL(file),
        image: await getImageDetails(file),
        answers: { ...initialAnswers },
      })));
      setPhotos((current) => [...current, ...added]);
      setActiveId((current) => current || added[0].id);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  function updateAnswer(key, value) {
    if (!activePhoto) return;
    setPhotos((current) => current.map((photo) => photo.id === activePhoto.id
      ? { ...photo, answers: { ...photo.answers, [key]: value } }
      : photo));
  }

  function removePhoto(id) {
    const removed = photos.find((photo) => photo.id === id);
    if (removed) URL.revokeObjectURL(removed.url);
    const remaining = photos.filter((photo) => photo.id !== id);
    setPhotos(remaining);
    if (activeId === id) setActiveId(remaining[0]?.id || null);
    setError("");
  }

  function changeMode(compare) {
    setCompareMode(compare);
    setError("");
    if (!compare && photos.length > 1) {
      photos.slice(1).forEach((photo) => URL.revokeObjectURL(photo.url));
      setPhotos(photos.slice(0, 1));
      setActiveId(photos[0].id);
    }
  }

  function downloadReport() {
    if (!activePhoto || !activeReport) return;
    const text = [
      `DatePe photo check — ${activePhoto.file.name}`,
      `${activeReport.suitability.title} · ${activeReport.score}/10`,
      "",
      "WHY THIS SCORE",
      ...Object.entries(activeReport.points).map(([label, item]) => `- ${label}: ${formatPoints(item.earned)}/${formatPoints(item.max)} — ${item.detail}`),
      "",
      "WHAT TO TRY",
      ...(activeReport.deductions.length ? activeReport.deductions.map((item) => `- ${item.text}`) : ["- No major changes suggested. Keep it natural and current."]),
      "",
      `Privacy and sharing check: ${activePhoto.answers.safeToShare ? "Confirmed by you" : "Not confirmed — pause before posting"}`,
      "How this works: browser-measured image resolution plus your answers about the picture. No face recognition, appearance, identity, age, gender, or skin-tone scoring. Photos stay on this device.",
    ].join("\n");
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = "datepe-photo-check.txt";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="DatePe home">
          <span className="brand-mark">d<span>p</span></span>
          <span className="brand-name">datepe</span>
        </a>
        <div className="topbar-note"><span className="live-dot" /> A little more confidence, one photo at a time</div>
        <a className="topbar-link" href="#how-it-works">How it works <Icon name="arrow" size={15} /></a>
      </header>

      <main>
        <section className="hero">
          <div className="eyebrow"><Icon name="spark" size={15} /> YOUR PROFILE, FIRST IMPRESSION</div>
          <h1>A photo that feels<br /><em>like you.</em></h1>
          <p>Get a thoughtful second opinion on your dating profile photo — with kind, practical tips you can actually use.</p>
        </section>

        <div className="privacy-strip"><Icon name="shield" size={16} /><span><strong>Private by design.</strong> Your photos stay on this device. We never identify or rate people.</span></div>

        <div className="mode-row" role="tablist" aria-label="Analysis mode">
          <button role="tab" aria-selected={!compareMode} className={!compareMode ? "mode-tab active" : "mode-tab"} onClick={() => changeMode(false)}>One photo</button>
          <button role="tab" aria-selected={compareMode} className={compareMode ? "mode-tab active" : "mode-tab"} onClick={() => changeMode(true)}>Compare 3 photos <span className="bonus-tag">BONUS</span></button>
        </div>

        <section className={`workspace ${photos.length ? "has-photo" : ""}`}>
          <div className="upload-column">
            {!photos.length ? (
              <button
                className={`dropzone ${dragging ? "dragging" : ""}`}
                onClick={() => fileInput.current?.click()}
                onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => { event.preventDefault(); setDragging(false); addFiles(event.dataTransfer.files); }}
                aria-label="Choose a photo to analyse"
              >
                <span className="upload-icon"><Icon name="upload" size={24} /></span>
                <span className="drop-title">{loading ? "Getting your photo ready…" : "Drop your photo here"}</span>
                <span className="drop-subtitle">or <span className="browse-text">browse files</span></span>
                <span className="file-hint">JPG, PNG, or WebP · up to 10 MB each</span>
                {compareMode && <span className="file-hint compare-hint">Add up to 3 photos from the same user · no face matching</span>}
              </button>
            ) : (
              <div className="photo-panel">
                <div className="photo-panel-head">
                  <span className="section-label">YOUR PHOTO{compareMode ? "S" : ""} <span className="photo-count">{photos.length}{compareMode ? " / 3" : ""}</span></span>
                  {compareMode && photos.length < 3 && <button className="text-button" onClick={() => fileInput.current?.click()}>+ Add photo</button>}
                </div>
                <div className={`photo-stack ${photos.length > 1 ? "multi" : ""}`}>
                  {photos.map((photo, index) => (
                    <div className={`photo-card ${photo.id === activePhoto?.id ? "selected" : ""}`} key={photo.id} role="button" tabIndex={0} onClick={() => setActiveId(photo.id)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") setActiveId(photo.id); }} aria-label={`Select photo ${index + 1}`}>
                      <img src={photo.url} alt={`Uploaded photo ${index + 1}`} />
                      {photos.length > 1 && <span className="photo-number">{index + 1}</span>}
                      <span className="photo-name">{photo.file.name}</span>
                      <button className="remove-photo" aria-label={`Remove ${photo.file.name}`} onClick={(event) => { event.stopPropagation(); removePhoto(photo.id); }}>×</button>
                    </div>
                  ))}
                </div>
                <div className="photo-meta"><span>{activePhoto?.image.width} × {activePhoto?.image.height} px</span><span className="meta-separator">·</span><span>{activePhoto ? (activePhoto.image.aspectRatio > 1.12 ? "Landscape" : activePhoto.image.aspectRatio < 0.88 ? "Portrait" : "Square") : ""}</span></div>
                <button className="replace-button" onClick={() => { removePhoto(activePhoto.id); fileInput.current?.click(); }}>Replace photo</button>
              </div>
            )}
            <input ref={fileInput} className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" multiple={compareMode} onChange={(event) => { addFiles(event.target.files); event.target.value = ""; }} />

            {error && <div className="error-message" role="alert">{error}</div>}
            <div className="guide-card">
              <span className="guide-icon"><Icon name="spark" size={17} /></span>
              <div><strong>What makes a strong first photo?</strong><p>A clear, current photo where your face is easy to see, with natural light and a setting that feels like you.</p></div>
            </div>
          </div>

          <div className="analysis-column">
            {!activePhoto ? (
              <div className="empty-report">
                <div className="empty-orbit"><span className="orbit-dot" /><Icon name="spark" size={23} /></div>
                <h2>Your photo check,<br />with the why.</h2>
                <p>Upload a photo to get a clear recommendation, an honest score, and the next small thing to try.</p>
                <div className="empty-steps"><span><i>01</i> Add a photo</span><span><i>02</i> Tell us what you see</span><span><i>03</i> Get your pointers</span></div>
              </div>
            ) : (
              <>
                <div className="report-heading">
                  <div><span className="section-label">YOUR PHOTO CHECK</span><h2>A few details first</h2></div>
                  <span className="step-count">STEP 1 <span>/</span> 2</span>
                </div>
                <p className="form-intro">We measure image dimensions and ask you to describe the rest. No face-scanning AI, just a clear, fair checklist.</p>
                <div className={`check-progress ${activeReport ? "complete" : ""}`}>
                  <div className="progress-copy">
                    <span aria-live="polite">{answeredCount} of {fieldGroups.length} answered</span>
                    {activeReport
                      ? <a href="#results">View your results <Icon name="arrow" size={13} /></a>
                      : <span>{fieldGroups.length - answeredCount} left</span>}
                  </div>
                  <div className="progress-track" role="progressbar" aria-label="Photo check questions answered" aria-valuemin="0" aria-valuemax={fieldGroups.length} aria-valuenow={answeredCount}>
                    <span style={{ width: `${answeredCount / fieldGroups.length * 100}%` }} />
                  </div>
                </div>
                <div className="question-grid">
                  {fieldGroups.map((group) => (
                    <fieldset className="question" key={group.key}>
                      <legend>{group.title}</legend>
                      <div className="choice-row">
                        {group.options.map(([value, label]) => (
                          <button key={value} className={`choice ${activePhoto.answers[group.key] === value ? "chosen" : ""}`} onClick={() => updateAnswer(group.key, value)} aria-pressed={activePhoto.answers[group.key] === value}>{label}</button>
                        ))}
                      </div>
                    </fieldset>
                  ))}
                </div>
                <div className="privacy-check">
                  <label><input type="checkbox" checked={activePhoto.answers.safeToShare} onChange={(event) => updateAnswer("safeToShare", event.target.checked)} /><span className="custom-check"><Icon name="check" size={12} /></span><span>I have permission to share this photo and feel safe making it public.</span></label>
                  {!activePhoto.answers.safeToShare && <p className="safety-note">If anyone else is pictured, make sure they consent. Avoid exposing private details in the background. We don’t automatically moderate image content.</p>}
                </div>
              </>
            )}
          </div>
        </section>

        {activePhoto && (
          <section className="results-section" id="results" aria-live="polite">
            {!activeReport ? (
              <div className="results-title incomplete-result">
                <div><span className="section-label">YOUR RESULT</span><h2>Finish your photo check</h2><p>{fieldGroups.length - answeredCount} {fieldGroups.length - answeredCount === 1 ? "answer remains" : "answers remain"}. Your score, explanation, and improvement tips will appear here when you’re done.</p></div>
              </div>
            ) : <>
            <div className="results-title">
              <div><span className="section-label">{compareMode ? "PHOTO COMPARISON" : "YOUR RESULT"}</span><h2>{compareMode ? "Your strongest first impression" : "The honest, helpful take"}</h2></div>
              <span className="step-count">STEP 2 <span>/</span> 2</span>
            </div>
            {compareMode && rankedPhotos.length < photos.length && <p className="compare-note">Finish the quick check for each photo to see the final order.</p>}
            {compareMode && photos.length < 3 && <p className="compare-note">Add up to {3 - photos.length} more photo{3 - photos.length === 1 ? "" : "s"} to complete your side-by-side comparison.</p>}
            {compareMode && photos.length > 1 && rankedPhotos.length === photos.length && (
              <div className="ranking-list">
                {rankedPhotos.map((photo, index) => (
                  <button className={`rank-card ${photo.id === activePhoto.id ? "rank-active" : ""}`} key={photo.id} onClick={() => setActiveId(photo.id)}>
                    <span className="rank-number">{String(index + 1).padStart(2, "0")}</span><img src={photo.url} alt="" /><span className="rank-name">{photo.file.name}<small>{photo.id === rankedPhotos[0].id ? "Strongest lead photo" : "Tap to view your feedback"}</small></span><strong>{photo.report.score.toFixed(1)}<small>/10</small></strong>
                  </button>
                ))}
              </div>
            )}
            <div className="result-layout">
              <div className="score-card">
                <div className="score-top"><span className="section-label">LIKABILITY SCORE</span><span className="score-spark"><Icon name="spark" size={17} /></span></div>
                <div className="score-number">{activeReport.score.toFixed(1)}<span>/10</span></div>
                <div className="score-meter"><span style={{ width: `${activeReport.score * 10}%` }} /></div>
                <div className={`verdict-pill ${activeReport.suitability.tone}`}><span />{activeReport.suitability.title}</div>
                <p className="score-summary">{activeReport.suitability.summary}</p>
                <div className="fairness-note"><Icon name="shield" size={15} /><span>Rates photo presentation, not your looks.</span></div>
              </div>
              <div className="breakdown-card">
                <div className="card-title-row"><div><span className="section-label">THE BREAKDOWN</span><h3>Why it landed here</h3></div><span className="out-of">OUT OF 10</span></div>
                <div className="breakdown-list">
                  {Object.entries(activeReport.points).map(([label, item]) => (
                    <div className="breakdown-row" key={label}>
                      <span className="breakdown-label">{label}<small>{item.detail}</small></span>
                      <div className="mini-track"><span style={{ width: `${item.earned / item.max * 100}%` }} /></div>
                      <span className="breakdown-points">{formatPoints(item.earned)}<small>/{formatPoints(item.max)}</small></span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="feedback-grid">
              <div className="feedback-card strengths">
                <div className="feedback-heading"><span className="feedback-icon"><Icon name="check" size={17} /></span><div><span className="section-label">KEEP THIS</span><h3>What’s already working</h3></div></div>
                <ul>{activeReport.positive.length ? activeReport.positive.map((item) => <li key={item}>{item}</li>) : <li>You have a starting point. The tips alongside this report are the easiest wins.</li>}</ul>
              </div>
              <div className="feedback-card improvements">
                <div className="feedback-heading"><span className="feedback-icon"><Icon name="spark" size={17} /></span><div><span className="section-label">ONE SMALL NEXT STEP</span><h3>Try this for a stronger shot</h3></div></div>
                <ul>{activeReport.deductions.length ? activeReport.deductions.slice(0, 3).map((item) => <li key={item.key}>{item.text}</li>) : <li>No major changes needed. Keep it natural, current, and unmistakably you.</li>}</ul>
              </div>
            </div>
            <div className="result-actions"><span>Just a guide, not a promise of matches. You know what feels most like you.</span><button className="download-button" onClick={downloadReport}>Download this report <Icon name="arrow" size={15} /></button></div>
            </>}
          </section>
        )}

        <section className="how-section" id="how-it-works">
          <div className="how-heading"><span className="section-label">A KINDER KIND OF PHOTO CHECK</span><h2>Clear about what we do.<br /><em>And what we don’t.</em></h2></div>
          <div className="how-grid">
            <article><span className="how-number">01</span><h3>Only the photo craft</h3><p>We look at clarity, framing, light, expression, and context — never attractiveness, identity, gender, age, or skin tone.</p></article>
            <article><span className="how-number">02</span><h3>You stay in control</h3><p>Tell us what you see in the picture. These subjective observations are yours, not guesses from an AI model.</p></article>
            <article><span className="how-number">03</span><h3>Your photo stays yours</h3><p>Image dimensions are checked in your browser. We don’t upload, save, identify, or share your picture.</p></article>
          </div>
          <div className="scoring-note"><span className="scoring-mark">i</span><div><p><strong>How the score works.</strong> Up to 10 points across nine presentation categories: image detail (1), sharpness (0.5), face visibility (1.5), expression and gaze (1.5), light (1.5), framing (1.5), background (1), solo clarity (0.75), and current/natural feel (0.75). Image dimensions are measured in your browser; the rest comes from your selections. Category points are shown in the report. This is a practical checklist, not a scientific prediction of dates or matches.</p><p className="research-note"><strong>Research context:</strong> <a href="https://doi.org/10.1111/j.1467-9280.2006.01750.x" target="_blank" rel="noreferrer">Willis &amp; Todorov (2006)</a> studied rapid first impressions from faces; <a href="https://doi.org/10.1145/2660398.2660410" target="_blank" rel="noreferrer">Zytko et al. (2014)</a> examined impression management in online dating. Neither establishes a universal ideal photo or predicts matches; they informed a focus on clear presentation and authentic self-presentation, not appearance.</p></div></div>
        </section>
      </main>

      <footer><a className="brand footer-brand" href="#"><span className="brand-mark">d<span>p</span></span><span className="brand-name">datepe</span></a><span>Made for real people, not perfect pictures.</span><span>© DatePe · Ruvox Technologies</span></footer>
    </div>
  );
}
