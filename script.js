/* Neon Sentiment Analyzer
   - Dark neon UI
   - Live bar + pie charts (Chart.js)
   - Loader animation
   - Client-side keyword + pattern sentiment engine
*/

const POSITIVE = ["good","great","love","happy","excellent","awesome","fantastic","nice","amazing","best","brilliant","wonderful","recommend","liked","enjoy"];
const NEGATIVE = ["bad","sad","hate","angry","terrible","horrible","worst","disappoint","annoy","dislike","awful","upset","problem","issue","sucks"];
const MIXED = ["okay","fine","average","maybe","neutral","meh"];

let state = { positive:0, negative:0, neutral:0, total:0 };
let barChart = null, pieChart = null;

/* DOM references */
const userInput = document.getElementById('userInput');
const analyzeBtn = document.getElementById('analyzeBtn');
const examplesBtn = document.getElementById('examplesBtn');
const clearBtn = document.getElementById('clearBtn');
const resultBox = document.getElementById('resultBox');
const resultEmoji = document.getElementById('resultEmoji');
const resultLabel = document.getElementById('resultLabel');
const scoreVal = document.getElementById('scoreVal');
const topWordsEl = document.getElementById('topWords');
const totalsEl = document.getElementById('totals');
const posCountEl = document.getElementById('positiveCount');
const negCountEl = document.getElementById('negativeCount');
const loader = document.getElementById('loader');
const chatLog = document.getElementById('chatLog');

/* init */
window.addEventListener('load', () => {
  initCharts();
  bindUI();
});

/* UI bindings */
function bindUI(){
  analyzeBtn.addEventListener('click', () => analyzeSentiment());
  examplesBtn.addEventListener('click', insertExample);
  clearBtn.addEventListener('click', () => {
    userInput.value = '';
    resultBox.classList.add('hidden');
  });

  // Enter key triggers analyze (Ctrl+Enter also supported)
  userInput.addEventListener('keydown', (e) => {
    if(e.key === 'Enter' && !e.shiftKey){
      e.preventDefault();
      analyzeSentiment();
    }
    if(e.key === 'Enter' && (e.ctrlKey || e.metaKey)){
      e.preventDefault();
      analyzeSentiment();
    }
  });
}

/* Example filler */
function insertExample(){
  const ex = [
    "I love this update — best experience ever!",
    "Horrible. The app keeps crashing, I'm frustrated.",
    "It's okay, not too bad and not amazing.",
    "Absolutely fantastic — highly recommend!",
    "Disappointed. Feature removed without warning."
  ];
  userInput.value = ex[Math.floor(Math.random()*ex.length)];
  userInput.focus();
}

/* Main analyze function */
async function analyzeSentiment(){
  const text = (userInput.value || '').trim();
  if(!text) {
    flash(userInput);
    return;
  }

  // show loader & small delay for polished UX
  loader.style.display = 'inline-block';

  await sleep(550);

  const result = analyzeText(text);

  // update state counters
  state.total++;
  if(result.label === 'Positive') state.positive++;
  else if(result.label === 'Negative') state.negative++;
  else state.neutral++;

  // update UI
  showResult(result);
  appendLog(text, result);
  updateStats();
  updateCharts();

  // hide loader
  loader.style.display = 'none';
}

/* text analyzer: returns label, score, topWords */
function analyzeText(text){
  const normalized = text.toLowerCase();
  const words = normalized.match(/\b[\w']+\b/g) || [];
  let score = 0;
  const hits = {};

  for(const w of words){
    if(POSITIVE.includes(w)){ score += 2; hits[w] = (hits[w]||0)+1; }
    if(NEGATIVE.includes(w)){ score -= 2; hits[w] = (hits[w]||0)+1; }
    if(MIXED.includes(w)){ hits[w] = (hits[w]||0)+1; } // neutral tag only
  }

  // punctuation & simple emoji heuristics
  if(/[!]{1,}/.test(text)) score += 1;
  if(/[:;=8][\-^]?[)D]/.test(text)) score += 2;
  if(/[:;=8][\-^]?\(/.test(text)) score -= 2;

  // scale & determine label
  let label = 'Neutral';
  if(score >= 2) label = 'Positive';
  else if(score <= -2) label = 'Negative';

  // top words
  const topWords = Object.keys(hits).sort((a,b)=>hits[b]-hits[a]).slice(0,6).join(', ') || '—';

  return { label, score, topWords, raw: hits };
}

/* UI: show result block */
function showResult(res){
  resultBox.classList.remove('hidden');
  scoreVal.textContent = res.score;
  topWordsEl.textContent = res.topWords;

  if(res.label === 'Positive'){
    resultEmoji.textContent = '🤩';
    resultLabel.textContent = 'Positive';
    resultEmoji.style.background = 'linear-gradient(90deg,#00e6ff,#7b5cff)';
  } else if(res.label === 'Negative'){
    resultEmoji.textContent = '😡';
    resultLabel.textContent = 'Negative';
    resultEmoji.style.background = 'linear-gradient(90deg,#ff8f4b,#ff4d6d)';
  } else {
    resultEmoji.textContent = '😐';
    resultLabel.textContent = 'Neutral';
    resultEmoji.style.background = 'linear-gradient(90deg,#b7b7b7,#8f8f8f)';
  }

  // gentle pop animation
  resultEmoji.animate([{ transform: 'scale(.7)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration:360, easing:'cubic-bezier(.2,.9,.3,1)'});

  // keep focus on input for quick flows
  userInput.focus();
}

/* append to recent inputs log */
function appendLog(text, res){
  const item = document.createElement('div');
  item.className = 'chat-item';
  const bubble = document.createElement('div');
  bubble.className = 'chat-bubble';
  bubble.textContent = text;

  const tag = document.createElement('span');
  tag.className = 'chat-tag';
  tag.textContent = ` ${res.label}`;
  if(res.label === 'Positive') tag.style.color = '#00d68f';
  else if(res.label === 'Negative') tag.style.color = '#ff4d6d';
  else tag.style.color = '#b7b7b7';

  bubble.appendChild(tag);

  const time = document.createElement('div');
  time.className = 'time';
  time.textContent = new Date().toLocaleTimeString();

  item.appendChild(bubble);
  item.appendChild(time);

  // newest at top
  chatLog.prepend(item);
}

/* update numeric stats */
function updateStats(){
  totalsEl.textContent = state.total;
  posCountEl.textContent = state.positive;
  negCountEl.textContent = state.negative;
}

/* Charts init & update */
function initCharts(){
  const barCtx = document.getElementById('barChart').getContext('2d');
  const pieCtx = document.getElementById('pieChart').getContext('2d');

  barChart = new Chart(barCtx, {
    type: 'bar',
    data: {
      labels: ['Positive','Negative','Neutral'],
      datasets: [{
        label: 'Messages',
        data: [0,0,0],
        backgroundColor: ['#00d68f','#ff4d6d','#ffb86b'],
        borderRadius: 8, barThickness: 28
      }]
    },
    options: {
      responsive:true, plugins:{legend:{display:false}}, scales:{ y:{ beginAtZero:true, grid:{ color:'rgba(255,255,255,0.03)'}, ticks:{ color:'#cfefff' } }, x:{ ticks:{ color:'#cfefff' } } }
    }
  });

  pieChart = new Chart(pieCtx, {
    type: 'doughnut',
    data: {
      labels: ['Positive','Negative','Neutral'],
      datasets: [{ data: [0,0,0], backgroundColor: ['#00d68f','#ff4d6d','#ffb86b'], hoverOffset: 8 }]
    },
    options:{ responsive:true, plugins:{ legend:{ position:'bottom', labels:{ color:'#fff' } } } }
  });
}

/* update charts with current state */
function updateCharts(){
  const data = [state.positive, state.negative, state.neutral];
  if(barChart){
    barChart.data.datasets[0].data = data;
    barChart.update();
  }
  if(pieChart){
    pieChart.data.datasets[0].data = data;
    pieChart.update();
  }
}

/* helpers */
function sleep(ms){ return new Promise(r=>setTimeout(r,ms)); }
function flash(el){ el.animate([{ boxShadow:'0 0 0 0 rgba(255,80,80,0.0)' }, { boxShadow:'0 0 0 6px rgba(255,80,80,0.12)' }, { boxShadow:'0 0 0 0 rgba(255,80,80,0.0)' }], { duration:420}) }
