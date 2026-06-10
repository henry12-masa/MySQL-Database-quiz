const params = new URLSearchParams(location.search);
const type = params.get("type") || "all";
const QUESTION_LIMIT = 50;
const AUTO_NEXT_MS = 1200;

const quizInfo = {
  mysqlDba: { title: "MySQL Database Administrator", desc: "MySQLの管理、バックアップ、レプリケーション、権限、性能改善、障害復旧" },
  mariadbPro: { title: "MariaDB Certified Professional", desc: "MariaDBの運用、Galera、MaxScale、バックアップ、セキュリティ、チューニング" },
  neo4jPro: { title: "Neo4j Certified Professional", desc: "グラフデータモデル、Cypher、インデックス、制約、パス探索、クエリ最適化" },
  redisDev: { title: "Redis Certified Developer", desc: "Redisのデータ型、TTL、永続化、Pub/Sub、Stream、Cluster、キャッシュ設計" }
};

const pageTitle = document.getElementById("pageTitle");
const pageDesc = document.getElementById("pageDesc");
const quizList = document.getElementById("quizList");

if (type === "all") {
  document.title = "データベース資格クイズ";
  pageTitle.textContent = "データベース資格クイズ";
  pageDesc.textContent = "4カテゴリ・各180問から50問ランダムで出題";
} else {
  const info = quizInfo[type] || quizInfo.mysqlDba;
  document.title = info.title;
  pageTitle.textContent = info.title;
  pageDesc.textContent = info.desc;
}

quizList.innerHTML = `
  <a href="index.html" class="${type === "all" ? "active" : ""}">全カテゴリ50問</a>
  ${Object.keys(quizInfo).map(key => `
    <a href="?type=${key}" class="${type === key ? "active" : ""}">${quizInfo[key].title}</a>
  `).join("")}
`;

function normalizeQuestion(q){
  return { question: q.question || q.q, choices: q.choices || q.c, answer: q.answer || q.a, explanation: q.explanation || q.e || "" };
}
function shuffle(array){
  const copied = [...array];
  for (let i = copied.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copied[i], copied[j]] = [copied[j], copied[i]];
  }
  return copied;
}
function uniqueByQuestion(array){
  const seen = new Set();
  return array.filter(q => {
    const key = q.question;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

let questions = [];
if (type === "all") {
  Object.keys(quizInfo).forEach(key => {
    if (window.quizData && Array.isArray(window.quizData[key])) questions.push(...window.quizData[key].map(normalizeQuestion));
  });
} else {
  questions = window.quizData?.[type] ? window.quizData[type].map(normalizeQuestion) : [];
}
questions = shuffle(uniqueByQuestion(questions)).slice(0, QUESTION_LIMIT);

let currentIndex = 0, score = 0, answered = false, autoTimer = null;
const counter = document.getElementById("counter"), scoreEl = document.getElementById("score"), questionEl = document.getElementById("question"), choicesEl = document.getElementById("choices"), resultEl = document.getElementById("result"), nextBtn = document.getElementById("nextBtn"), progressBar = document.getElementById("progressBar");

function showQuestion() {
  answered = false;
  clearTimeout(autoTimer);
  resultEl.textContent = "";
  nextBtn.style.display = "none";
  if (questions.length === 0) {
    questionEl.textContent = "問題データが読み込めませんでした"; choicesEl.innerHTML = ""; counter.textContent = "0 / 0"; scoreEl.textContent = "スコア: 0"; progressBar.style.width = "0%"; return;
  }
  if (currentIndex >= questions.length) {
    questionEl.textContent = "終了！"; choicesEl.innerHTML = ""; counter.textContent = `${questions.length} / ${questions.length}`; scoreEl.textContent = `スコア: ${score}`; resultEl.textContent = `${questions.length}問中 ${score}問正解`; progressBar.style.width = "100%"; return;
  }
  const q = questions[currentIndex];
  counter.textContent = `${currentIndex + 1} / ${questions.length}`;
  scoreEl.textContent = `スコア: ${score}`;
  questionEl.textContent = q.question;
  progressBar.style.width = `${((currentIndex + 1) / questions.length) * 100}%`;
  choicesEl.innerHTML = "";
  q.choices.forEach(choice => {
    const btn = document.createElement("button");
    btn.textContent = choice;
    btn.onclick = () => answerQuestion(choice, btn, q);
    choicesEl.appendChild(btn);
  });
}
function answerQuestion(choice, btn, q){
  if (answered) return;
  answered = true;
  if (choice === q.answer) { score++; resultEl.textContent = "正解！"; btn.classList.add("correct"); }
  else { resultEl.textContent = `不正解。正解は「${q.answer}」`; btn.classList.add("wrong"); }
  [...choicesEl.children].forEach(b => { b.disabled = true; if (b.textContent === q.answer) b.classList.add("correct"); });
  if (q.explanation) resultEl.textContent += ` ${q.explanation}`;
  scoreEl.textContent = `スコア: ${score}`;
  nextBtn.style.display = "block";
  autoTimer = setTimeout(() => { currentIndex++; showQuestion(); }, AUTO_NEXT_MS);
}
nextBtn.onclick = () => { clearTimeout(autoTimer); currentIndex++; showQuestion(); };
showQuestion();
