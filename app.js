// static/js/app.js
const startBtn = document.getElementById('startBtn');
const startScreen = document.getElementById('startScreen');
const appEl = document.getElementById('app');

const micBtn = document.getElementById('micBtn');
const copyBtn = document.getElementById('copyBtn');
const saveBtn = document.getElementById('saveBtn');
const publishBtn = document.getElementById('publishBtn');
const tweetBtn = document.getElementById('tweetBtn');
const playBtn = document.getElementById('playBtn');
const emailBtn = document.getElementById('emailBtn');
const printBtn = document.getElementById('printBtn');
const clearBtn = document.getElementById('clearBtn');
const noteArea = document.getElementById('noteArea');
const statusEl = document.getElementById('status');

let recognition = null;
let isRecording = false;
let finalText = '';
let interimText = '';

/* punctuation helper (basic) */
function autoPunctuate(s){
  s = s.trim();
  if (!s) return '';
  s = s.charAt(0).toUpperCase() + s.slice(1);
  if (!/[.!?]$/.test(s)) s += '.';
  return s;
}

/* Feature detection */
window.SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const isSupported = !!window.SpeechRecognition;

/* show start screen -> app */
startBtn.addEventListener('click', async () => {
  startScreen.classList.add('hidden');
  appEl.classList.remove('hidden');
  appEl.setAttribute('aria-hidden','false');
  noteArea.focus();
  // start right away
  startRecording();
});

/* Create recognition instance */
function createRecognition(){
  if (!isSupported) return null;
  const r = new window.SpeechRecognition();
  r.lang = 'en-US';
  r.interimResults = true;
  r.continuous = true;
  return r;
}

/* UI helpers */
function setStatus(t){ statusEl.textContent = t; }
function updateTextarea(){
  noteArea.value = (finalText + (finalText && interimText ? ' ' : '') + interimText).trim();
}

/* start recording */
async function startRecording(){
  if (!isSupported){
    alert('Speech Recognition not supported in this browser. Use Chrome or Edge (Chromium).');
    return;
  }
  if (isRecording) return;

  recognition = createRecognition();
  if (!recognition) {
    alert('Could not create SpeechRecognition instance.');
    return;
  }

  recognition.onstart = () => {
    isRecording = true;
    micBtn.classList.add('glow');
    setStatus('listening...');
  };

  recognition.onend = () => {
    // Sometimes recognition ends due to silence; keep state updated
    isRecording = false;
    micBtn.classList.remove('glow');
    setStatus('idle');
  };

  recognition.onerror = (ev) => {
    console.error('recognition error', ev);
    if (ev && ev.error === 'not-allowed') {
      alert('Microphone access blocked. Allow microphone for this site and retry.');
      setStatus('permission denied');
    } else {
      setStatus('error: ' + (ev.error || ev.message || 'unknown'));
    }
  };

  recognition.onresult = (ev) => {
    interimText = '';
    for (let i = ev.resultIndex; i < ev.results.length; ++i){
      const r = ev.results[i];
      if (r.isFinal){
        const chunk = autoPunctuate(r[0].transcript);
        finalText += (finalText ? ' ' : '') + chunk;
      } else {
        interimText += r[0].transcript;
      }
    }
    updateTextarea();
    noteArea.scrollTop = noteArea.scrollHeight;
  };

  try {
    recognition.start(); // must be user gesture (we are in click handler)
    setStatus('starting...');
  } catch (err) {
    console.error(err);
    alert('Failed to start microphone. Check permissions.');
    setStatus('failed');
  }
}

/* stop recording */
function stopRecording(){
  if (!recognition) return;
  try { recognition.stop(); } catch(e){ console.warn(e); }
}

/* mic button toggle */
micBtn.addEventListener('click', () => {
  if (!isRecording) startRecording();
  else stopRecording();
});

/* keyboard toggle: Space */
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !document.querySelector('#startScreen')) {
    e.preventDefault();
    if (!isRecording) startRecording(); else stopRecording();
  }
});

/* COPY */
copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(noteArea.value);
    setStatus('copied to clipboard');
  } catch (err) {
    console.error(err);
    setStatus('copy failed');
  }
});

/* SAVE to server */
saveBtn.addEventListener('click', async () => {
  const text = noteArea.value.trim();
  if (!text){ alert('Nothing to save'); return; }
  try {
    const res = await fetch('/save_note', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ text })
    });
    const j = await res.json();
    if (j.status === 'ok') setStatus('saved: ' + j.file);
    else setStatus('save error');
  } catch (err) {
    console.error(err);
    setStatus('save failed');
    alert('Save failed. Is backend running?');
  }
});

/* Publish (placeholder) */
publishBtn.addEventListener('click', () => {
  // Add real publishing flow later; kept as placeholder
  alert('Publish feature is not implemented yet. You can Save or Tweet instead.');
});

/* TWEET */
tweetBtn.addEventListener('click', () => {
  const text = noteArea.value.trim();
  if (!text) { alert('Nothing to tweet'); return; }
  const url = "https://twitter.com/intent/tweet?text=" + encodeURIComponent(text);
  window.open(url, '_blank');
});

/* PLAY (Text-to-speech) */
playBtn.addEventListener('click', () => {
  const text = noteArea.value.trim();
  if (!text) { alert('Nothing to play'); return; }
  if ('speechSynthesis' in window){
    const ut = new SpeechSynthesisUtterance(text);
    ut.lang = 'en-US';
    speechSynthesis.cancel();
    speechSynthesis.speak(ut);
  } else {
    alert('Speech Synthesis not supported in this browser.');
  }
});

/* EMAIL */
emailBtn.addEventListener('click', () => {
  const text = noteArea.value.trim();
  if (!text){ alert('Nothing to email'); return; }
  const subject = encodeURIComponent('Dictation note');
  const body = encodeURIComponent(text);
  window.location.href = `mailto:?subject=${subject}&body=${body}`;
});

/* PRINT */
printBtn.addEventListener('click', () => {
  const w = window.open('', '_blank');
  w.document.write(`<pre style="font-size:16px; white-space:pre-wrap;">${escapeHtml(noteArea.value)}</pre>`);
  w.document.close();
  w.print();
  w.close();
});

/* CLEAR */
clearBtn.addEventListener('click', () => {
  if (!confirm('Clear the note?')) return;
  finalText = '';
  interimText = '';
  noteArea.value = '';
  setStatus('cleared');
});

/* small helper: escape for printing */
function escapeHtml(s){
  return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}

/* initial status */
setStatus('idle');
