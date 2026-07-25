import './style.css';
import { removeBackground } from '@imgly/background-removal';

// ==========================================================================
// Application State & DOM References
// ==========================================================================
const state = {
  originalImg: null,      // Image object of original
  removedBgImg: null,     // Image object of AI removed background
  bgType: 'transparent',  // 'transparent' | 'color' | 'gradient' | 'image'
  bgColor: '#ffffff',
  bgGradient: 'linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #ec4899 100%)',
  customBgImg: null,
  
  shadow: {
    enabled: false,
    blur: 15,
    distance: 10,
    opacity: 0.4
  },
  
  zoom: 1.0,
  viewMode: 'slider',     // 'slider' | 'side-by-side' | 'result'
  sliderPos: 50,          // percentage 0 to 100
  isDraggingSlider: false,
  isProcessing: false
};

// DOM Elements
const DOM = {
  dropZoneSection: document.getElementById('drop-zone-section'),
  workspaceSection: document.getElementById('workspace-section'),
  dropZone: document.getElementById('drop-zone'),
  fileInput: document.getElementById('file-input'),
  browseBtn: document.getElementById('browse-btn'),
  sampleChips: document.querySelectorAll('.sample-chip'),
  
  // Panels
  bgTabs: document.querySelectorAll('.bg-tab'),
  panelTransparent: document.getElementById('panel-transparent'),
  panelColor: document.getElementById('panel-color'),
  panelGradient: document.getElementById('panel-gradient'),
  panelImage: document.getElementById('panel-image'),
  
  colorBtns: document.querySelectorAll('.color-btn'),
  gradientBtns: document.querySelectorAll('.gradient-btn'),
  colorPickerInput: document.getElementById('color-picker-input'),
  hexColorInput: document.getElementById('hex-color-input'),
  bgImageInput: document.getElementById('bg-image-input'),
  uploadBgBtn: document.getElementById('upload-bg-btn'),
  customBgPreviewWrapper: document.getElementById('custom-bg-preview-wrapper'),
  customBgThumb: document.getElementById('custom-bg-thumb'),
  clearCustomBgBtn: document.getElementById('clear-custom-bg-btn'),
  
  // Shadow
  shadowToggle: document.getElementById('shadow-toggle'),
  shadowControls: document.getElementById('shadow-controls'),
  shadowBlur: document.getElementById('shadow-blur'),
  shadowDist: document.getElementById('shadow-dist'),
  shadowOpacity: document.getElementById('shadow-opacity'),
  shadowBlurVal: document.getElementById('shadow-blur-val'),
  shadowDistVal: document.getElementById('shadow-dist-val'),
  shadowOpacityVal: document.getElementById('shadow-opacity-val'),
  
  // View Modes & Zoom
  viewBtns: document.querySelectorAll('.view-btn'),
  viewSlider: document.getElementById('view-slider'),
  viewSideBySide: document.getElementById('view-side-by-side'),
  viewResult: document.getElementById('view-result'),
  zoomInBtn: document.getElementById('zoom-in-btn'),
  zoomOutBtn: document.getElementById('zoom-out-btn'),
  zoomResetBtn: document.getElementById('zoom-reset-btn'),
  zoomLevel: document.getElementById('zoom-level'),
  
  // Slider UI
  sliderWrapper: document.getElementById('slider-wrapper'),
  sliderOriginalLayer: document.getElementById('slider-original-layer'),
  sliderDivider: document.getElementById('slider-divider'),
  
  // Canvases
  canvasOriginalSlider: document.getElementById('canvas-original-slider'),
  canvasResultSlider: document.getElementById('canvas-result-slider'),
  canvasOriginalSbs: document.getElementById('canvas-original-sbs'),
  canvasResultSbs: document.getElementById('canvas-result-sbs'),
  canvasResultSingle: document.getElementById('canvas-result-single'),
  sbsResultWrapper: document.getElementById('sbs-result-wrapper'),
  
  // Progress Overlay
  processingOverlay: document.getElementById('processing-overlay'),
  progressStatus: document.getElementById('progress-status'),
  progressDetail: document.getElementById('progress-detail'),
  progressBarFill: document.getElementById('progress-bar-fill'),
  progressPercent: document.getElementById('progress-percent'),
  
  // Export & Action Buttons
  exportFormat: document.getElementById('export-format'),
  downloadBtn: document.getElementById('download-btn'),
  newImageBtn: document.getElementById('new-image-btn')
};

// ==========================================================================
// Initialization
// ==========================================================================
function init() {
  if (window.lucide) {
    window.lucide.createIcons();
  }
  setupEventListeners();
}

function setupEventListeners() {
  // File Import Events
  DOM.browseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    DOM.fileInput.click();
  });
  
  DOM.dropZone.addEventListener('click', () => DOM.fileInput.click());
  DOM.fileInput.addEventListener('change', handleFileSelect);
  
  // Drag & Drop
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    DOM.dropZone.addEventListener(eventName, preventDefaults, false);
    document.body.addEventListener(eventName, preventDefaults, false);
  });
  
  ['dragenter', 'dragover'].forEach(eventName => {
    DOM.dropZone.addEventListener(eventName, () => DOM.dropZone.classList.add('dragover'), false);
  });
  
  ['dragleave', 'drop'].forEach(eventName => {
    DOM.dropZone.addEventListener(eventName, () => DOM.dropZone.classList.remove('dragover'), false);
  });
  
  DOM.dropZone.addEventListener('drop', handleDrop, false);
  
  // Clipboard Paste
  window.addEventListener('paste', handlePaste);
  
  // Sample Chips
  DOM.sampleChips.forEach(chip => {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      const sampleType = chip.dataset.sample;
      loadSampleImage(sampleType);
    });
  });
  
  // Background Tabs
  DOM.bgTabs.forEach(tab => {
    tab.addEventListener('click', () => switchBgTab(tab.dataset.bgType));
  });
  
  // Color & Gradient Selection
  DOM.colorBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      DOM.colorBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.bgColor = btn.dataset.color;
      DOM.colorPickerInput.value = state.bgColor;
      DOM.hexColorInput.value = state.bgColor;
      renderAllCanvases();
    });
  });
  
  DOM.colorPickerInput.addEventListener('input', (e) => {
    state.bgColor = e.target.value;
    DOM.hexColorInput.value = state.bgColor;
    DOM.colorBtns.forEach(b => b.classList.remove('active'));
    renderAllCanvases();
  });
  
  DOM.hexColorInput.addEventListener('input', (e) => {
    const val = e.target.value;
    if (/^#[0-9A-F]{6}$/i.test(val)) {
      state.bgColor = val;
      DOM.colorPickerInput.value = val;
      DOM.colorBtns.forEach(b => b.classList.remove('active'));
      renderAllCanvases();
    }
  });
  
  DOM.gradientBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      DOM.gradientBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.bgGradient = btn.dataset.gradient;
      renderAllCanvases();
    });
  });
  
  // Custom Background Image Upload
  DOM.uploadBgBtn.addEventListener('click', () => DOM.bgImageInput.click());
  DOM.bgImageInput.addEventListener('change', handleCustomBgSelect);
  DOM.clearCustomBgBtn.addEventListener('click', () => {
    state.customBgImg = null;
    DOM.customBgPreviewWrapper.classList.add('hidden');
    renderAllCanvases();
  });
  
  // Shadow Toggle & Sliders
  DOM.shadowToggle.addEventListener('change', (e) => {
    state.shadow.enabled = e.target.checked;
    if (state.shadow.enabled) {
      DOM.shadowControls.classList.remove('hidden');
    } else {
      DOM.shadowControls.classList.add('hidden');
    }
    renderAllCanvases();
  });
  
  DOM.shadowBlur.addEventListener('input', (e) => {
    state.shadow.blur = parseInt(e.target.value, 10);
    DOM.shadowBlurVal.textContent = state.shadow.blur;
    renderAllCanvases();
  });
  
  DOM.shadowDist.addEventListener('input', (e) => {
    state.shadow.distance = parseInt(e.target.value, 10);
    DOM.shadowDistVal.textContent = state.shadow.distance;
    renderAllCanvases();
  });
  
  DOM.shadowOpacity.addEventListener('input', (e) => {
    state.shadow.opacity = parseInt(e.target.value, 10) / 100;
    DOM.shadowOpacityVal.textContent = e.target.value;
    renderAllCanvases();
  });
  
  // View Mode Switcher
  DOM.viewBtns.forEach(btn => {
    btn.addEventListener('click', () => switchViewMode(btn.dataset.view));
  });
  
  // Zoom Controls
  DOM.zoomInBtn.addEventListener('click', () => updateZoom(state.zoom + 0.2));
  DOM.zoomOutBtn.addEventListener('click', () => updateZoom(state.zoom - 0.2));
  DOM.zoomResetBtn.addEventListener('click', () => updateZoom(1.0));
  
  // Comparison Slider Drag Events
  DOM.sliderDivider.addEventListener('mousedown', startSliderDrag);
  window.addEventListener('mousemove', dragSlider);
  window.addEventListener('mouseup', endSliderDrag);
  
  DOM.sliderDivider.addEventListener('touchstart', startSliderDrag, { passive: false });
  window.addEventListener('touchmove', dragSlider, { passive: false });
  window.addEventListener('touchend', endSliderDrag);
  
  // Download & New Image
  DOM.downloadBtn.addEventListener('click', downloadImage);
  DOM.newImageBtn.addEventListener('click', resetWorkspace);
}

function preventDefaults(e) {
  e.preventDefault();
  e.stopPropagation();
}

// ==========================================================================
// File Handlers & AI Processing
// ==========================================================================
function handleFileSelect(e) {
  const files = e.target.files;
  if (files && files.length > 0) {
    processImageFile(files[0]);
  }
}

function handleDrop(e) {
  const dt = e.dataTransfer;
  const files = dt.files;
  if (files && files.length > 0) {
    processImageFile(files[0]);
  }
}

function handlePaste(e) {
  const items = (e.clipboardData || e.originalEvent.clipboardData).items;
  for (let index in items) {
    const item = items[index];
    if (item.kind === 'file' && item.type.includes('image')) {
      const blob = item.getAsFile();
      processImageFile(blob);
      break;
    }
  }
}

async function loadSampleImage(type) {
  // Try loading from public/samples or create synthetic canvas sample for demo
  let url = '';
  if (type === 'signature') {
    url = '/sample-signature.png';
  } else if (type === 'portrait') {
    // Generate an SVG or Canvas synthetic portrait if no file exists
    createSyntheticSample('portrait');
    return;
  } else {
    createSyntheticSample('product');
    return;
  }

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Sample file not found");
    const blob = await res.blob();
    processImageFile(blob);
  } catch (err) {
    createSyntheticSample(type);
  }
}

function createSyntheticSample(type) {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');
  
  // Draw background gradient to be removed
  const bgGrad = ctx.createLinearGradient(0, 0, 600, 600);
  bgGrad.addColorStop(0, '#ffe4e6');
  bgGrad.addColorStop(1, '#ccfbf1');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 600, 600);
  
  if (type === 'signature' || type === 'portrait') {
    // Draw silhouette / circle
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.arc(300, 240, 120, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.arc(300, 500, 200, Math.PI, 0, false);
    ctx.fill();
    
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Sample Portrait', 300, 250);
  } else {
    // Product box
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(150, 150, 300, 300);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(180, 180, 240, 240);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 32px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Sample Product', 300, 310);
  }
  
  canvas.toBlob((blob) => {
    processImageFile(blob);
  }, 'image/png');
}

async function processImageFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    alert('有効な画像ファイル（PNG, JPG, WEBP等）を選択してください。');
    return;
  }
  
  state.isProcessing = true;
  showWorkspace();
  showLoadingOverlay("AIモデルを準備中...", 0);
  
  // 1. Load Original Image
  const imgUrl = URL.createObjectURL(file);
  state.originalImg = await loadImage(imgUrl);
  
  // Render initial original while AI runs
  renderAllCanvases();
  
  try {
    // 2. Run @imgly/background-removal
    showLoadingOverlay("背景を解析・除去中...", 10);
    
    const blobResult = await removeBackground(file, {
      progress: (key, current, total) => {
        const percent = Math.round((current / total) * 100);
        if (key.includes('fetch') || key.includes('download')) {
          showLoadingOverlay(`AIモデルをダウンロード中 (${key})...`, percent);
        } else if (key.includes('compute') || key.includes('process')) {
          showLoadingOverlay("セグメンテーション＆エッジ透過処理中...", Math.max(percent, 50));
        } else {
          showLoadingOverlay(`AI処理進行中... (${percent}%)`, percent);
        }
      }
    });
    
    showLoadingOverlay("仕上げ・キャンバス合成中...", 95);
    const resultUrl = URL.createObjectURL(blobResult);
    state.removedBgImg = await loadImage(resultUrl);
    
    // 3. Complete Processing
    hideLoadingOverlay();
    state.isProcessing = false;
    renderAllCanvases();
    updateSliderUI();
    
  } catch (error) {
    console.error("AI Background Removal Error:", error);
    hideLoadingOverlay();
    state.isProcessing = false;
    alert("背景の除去処理中にエラーが発生しました。\nブラウザがWebAssemblyまたはWebGLに対応しているかご確認ください。\n\n詳細: " + error.message);
  }
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

function showWorkspace() {
  DOM.dropZoneSection.classList.add('hidden');
  DOM.workspaceSection.classList.remove('hidden');
}

function resetWorkspace() {
  state.originalImg = null;
  state.removedBgImg = null;
  state.customBgImg = null;
  state.zoom = 1.0;
  updateZoom(1.0);
  
  DOM.fileInput.value = '';
  DOM.workspaceSection.classList.add('hidden');
  DOM.dropZoneSection.classList.remove('hidden');
}

function showLoadingOverlay(statusText, percent) {
  DOM.processingOverlay.classList.remove('hidden');
  DOM.progressStatus.textContent = statusText;
  DOM.progressBarFill.style.width = `${percent}%`;
  DOM.progressPercent.textContent = `${percent}%`;
}

function hideLoadingOverlay() {
  DOM.processingOverlay.classList.add('hidden');
}

// ==========================================================================
// UI Control Switchers
// ==========================================================================
function switchBgTab(type) {
  state.bgType = type;
  DOM.bgTabs.forEach(t => t.classList.toggle('active', t.dataset.bgType === type));
  
  DOM.panelTransparent.classList.toggle('hidden', type !== 'transparent');
  DOM.panelColor.classList.toggle('hidden', type !== 'color');
  DOM.panelGradient.classList.toggle('hidden', type !== 'gradient');
  DOM.panelImage.classList.toggle('hidden', type !== 'image');
  
  if (type === 'transparent') {
    DOM.sbsResultWrapper.style.background = '';
  }
  
  renderAllCanvases();
}

async function handleCustomBgSelect(e) {
  const files = e.target.files;
  if (files && files.length > 0) {
    const url = URL.createObjectURL(files[0]);
    state.customBgImg = await loadImage(url);
    
    DOM.customBgThumb.style.backgroundImage = `url(${url})`;
    DOM.customBgPreviewWrapper.classList.remove('hidden');
    renderAllCanvases();
  }
}

function switchViewMode(mode) {
  state.viewMode = mode;
  DOM.viewBtns.forEach(b => b.classList.toggle('active', b.dataset.view === mode));
  
  DOM.viewSlider.classList.toggle('hidden', mode !== 'slider');
  DOM.viewSideBySide.classList.toggle('hidden', mode !== 'side-by-side');
  DOM.viewResult.classList.toggle('hidden', mode !== 'result');
  
  // Trigger redraw to resize correctly if needed
  setTimeout(renderAllCanvases, 50);
}

function updateZoom(newZoom) {
  state.zoom = Math.max(0.4, Math.min(3.0, newZoom));
  DOM.zoomLevel.textContent = `${Math.round(state.zoom * 100)}%`;
  
  const scaleStr = `scale(${state.zoom})`;
  DOM.canvasOriginalSlider.style.transform = scaleStr;
  DOM.canvasResultSlider.style.transform = scaleStr;
  DOM.canvasOriginalSbs.style.transform = scaleStr;
  DOM.canvasResultSbs.style.transform = scaleStr;
  DOM.canvasResultSingle.style.transform = scaleStr;
}

// ==========================================================================
// Comparison Slider Drag Logic
// ==========================================================================
function startSliderDrag(e) {
  if (state.viewMode !== 'slider') return;
  state.isDraggingSlider = true;
  preventDefaults(e);
}

function dragSlider(e) {
  if (!state.isDraggingSlider) return;
  preventDefaults(e);
  
  const rect = DOM.sliderWrapper.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  let offsetX = clientX - rect.left;
  let posPercent = (offsetX / rect.width) * 100;
  
  posPercent = Math.max(2, Math.min(98, posPercent));
  state.sliderPos = posPercent;
  updateSliderUI();
}

function endSliderDrag() {
  state.isDraggingSlider = false;
}

function updateSliderUI() {
  DOM.sliderDivider.style.left = `${state.sliderPos}%`;
  DOM.sliderOriginalLayer.style.clipPath = `polygon(0 0, ${state.sliderPos}% 0, ${state.sliderPos}% 100%, 0 100%)`;
}

// ==========================================================================
// Canvas Rendering Logic
// ==========================================================================
function renderAllCanvases() {
  if (!state.originalImg) return;
  
  const w = state.originalImg.width;
  const h = state.originalImg.height;
  
  // 1. Render Original onto Slider & Side-by-Side Canvases
  drawOriginalToCanvas(DOM.canvasOriginalSlider, w, h);
  drawOriginalToCanvas(DOM.canvasOriginalSbs, w, h);
  
  // 2. Render Result (Composite) onto all 3 Result Canvases
  drawResultToCanvas(DOM.canvasResultSlider, w, h);
  drawResultToCanvas(DOM.canvasResultSbs, w, h);
  drawResultToCanvas(DOM.canvasResultSingle, w, h);
}

function drawOriginalToCanvas(canvas, w, h) {
  if (!canvas) return;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(state.originalImg, 0, 0, w, h);
}

function drawResultToCanvas(canvas, w, h) {
  if (!canvas) return;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  
  // Step A: Draw Background Layer (if not transparent)
  if (state.bgType === 'color') {
    ctx.fillStyle = state.bgColor;
    ctx.fillRect(0, 0, w, h);
  } else if (state.bgType === 'gradient') {
    const gradient = parseLinearGradient(ctx, w, h, state.bgGradient);
    ctx.fillStyle = gradient || '#6366f1';
    ctx.fillRect(0, 0, w, h);
  } else if (state.bgType === 'image' && state.customBgImg) {
    // Draw Custom BG scaled to cover canvas
    drawCoverImage(ctx, state.customBgImg, w, h);
  }
  
  // Step B: Draw Removed BG Subject (with Shadow if enabled)
  const subjectImg = state.removedBgImg || state.originalImg;
  
  if (state.shadow.enabled && state.removedBgImg) {
    ctx.save();
    ctx.shadowColor = `rgba(0, 0, 0, ${state.shadow.opacity})`;
    ctx.shadowBlur = state.shadow.blur * (w / 1000); // Scale blur by image resolution
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = state.shadow.distance * (h / 1000);
    ctx.drawImage(subjectImg, 0, 0, w, h);
    ctx.restore();
  } else {
    ctx.drawImage(subjectImg, 0, 0, w, h);
  }
}

function drawCoverImage(ctx, img, canvasWidth, canvasHeight) {
  const imgRatio = img.width / img.height;
  const canvasRatio = canvasWidth / canvasHeight;
  let renderW, renderH, offsetX, offsetY;
  
  if (imgRatio > canvasRatio) {
    renderH = canvasHeight;
    renderW = img.width * (canvasHeight / img.height);
    offsetX = (canvasWidth - renderW) / 2;
    offsetY = 0;
  } else {
    renderW = canvasWidth;
    renderH = img.height * (canvasWidth / img.width);
    offsetX = 0;
    offsetY = (canvasHeight - renderH) / 2;
  }
  ctx.drawImage(img, offsetX, offsetY, renderW, renderH);
}

function parseLinearGradient(ctx, w, h, gradStr) {
  // Simple heuristic parser for our linear gradient presets
  const colors = gradStr.match(/#[0-9a-fA-F]{3,6}/g);
  if (!colors || colors.length < 2) return null;
  
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, colors[0]);
  if (colors.length === 3) {
    grad.addColorStop(0.5, colors[1]);
    grad.addColorStop(1, colors[2]);
  } else {
    grad.addColorStop(1, colors[1]);
  }
  return grad;
}

// ==========================================================================
// Export / Download
// ==========================================================================
function downloadImage() {
  if (!state.removedBgImg && !state.originalImg) return;
  
  const format = DOM.exportFormat.value || 'image/png';
  let ext = 'png';
  if (format === 'image/webp') ext = 'webp';
  if (format === 'image/jpeg') ext = 'jpg';
  
  // We export from the active single result canvas (which has bg + shadow + subject composite)
  const canvas = DOM.canvasResultSingle;
  
  // If exporting as JPEG and bgType is transparent, fill white background to avoid black background in JPG
  if (format === 'image/jpeg' && state.bgType === 'transparent') {
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tCtx = tempCanvas.getContext('2d');
    tCtx.fillStyle = '#ffffff';
    tCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
    tCtx.drawImage(canvas, 0, 0);
    triggerDownload(tempCanvas, `ai_studio_nobg.${ext}`, format);
    return;
  }
  
  triggerDownload(canvas, `ai_studio_nobg.${ext}`, format);
}

function triggerDownload(canvas, filename, format) {
  canvas.toBlob((blob) => {
    if (!blob) {
      alert("画像の書き出しに失敗しました。");
      return;
    }
    const link = document.createElement('a');
    link.download = filename;
    link.href = URL.createObjectURL(blob);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, format, 0.95);
}

// Start App
init();
