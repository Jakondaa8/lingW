import React, { useEffect, useState } from 'react';

const STORAGE_KEY = "linguatrip-progress-v23";
const STORAGE_MYWORDS = "linguatrip-mywords-v23";

export default function App() {
  const [data, setData] = useState({ topics: [] });
  const [topicIdx, setTopicIdx] = useState(0);
  const [weekIdx, setWeekIdx] = useState(0);
  const [index, setIndex] = useState(0);
  const [showRu, setShowRu] = useState(false);
  const [mode, setMode] = useState("flashcards");
  const [progress, setProgress] = useState({ boxes: {}, attempts: 0, correct: 0 });
  const [mcq, setMcq] = useState(null);
  const [typingInput, setTypingInput] = useState("");
  const [myWords, setMyWords] = useState([]);
  const [tab, setTab] = useState("study");
  const [showList, setShowList] = useState(false);

  // Загружаем данные
  useEffect(() => { fetch('/words.json').then(r => r.json()).then(j => setData(j)).catch(() => {}); }, []);
  useEffect(() => { const r = localStorage.getItem(STORAGE_KEY); if (r) try { setProgress(JSON.parse(r)); } catch {} }, []);
  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); }, [progress]);
  useEffect(() => { const r = localStorage.getItem(STORAGE_MYWORDS); if (r) try { setMyWords(JSON.parse(r)); } catch {} }, []);
  useEffect(() => { localStorage.setItem(STORAGE_MYWORDS, JSON.stringify(myWords)); }, [myWords]);

  const topic = data.topics?.[topicIdx] || { weeks: [] };
  const week = topic.weeks?.[weekIdx] || { words: [] };
  const WORDS = tab === "mywords" ? myWords : (week.words || []);
  const current = WORDS[index] || {};

  function idOf(w) { return (w?.id || '') + '-' + (w?.en || ''); }
  function nextCard() { setShowRu(false); setIndex(i => (i + 1) % Math.max(1, WORDS.length)); }
  function prevCard() { setShowRu(false); setIndex(i => (i - 1 + Math.max(1, WORDS.length)) % Math.max(1, WORDS.length)); }
  function getBox(id) { return progress.boxes?.[id] ?? 1; }
  function setBox(id, b) { setProgress(p => ({ ...p, boxes: { ...(p.boxes || {}), [id]: Math.max(1, Math.min(5, b)) } })); }
  function markResult(id, ok) { setProgress(p => ({ ...p, attempts: p.attempts + 1, correct: p.correct + (ok ? 1 : 0) })); setBox(id, getBox(id) + (ok ? 1 : -1)); }
  function prepareMcq() { if (!WORDS.length) return; const correct = WORDS[Math.floor(Math.random() * WORDS.length)]; const others = WORDS.filter(w => idOf(w) !== idOf(correct)).sort(() => 0.5 - Math.random()).slice(0, 3); const options = [correct, ...others].sort(() => 0.5 - Math.random()); setMcq({ prompt: correct.ru, correctId: idOf(correct), options }); }
  function answerMcq(id) { markResult(id, id === mcq.correctId); prepareMcq(); }
  function submitTyping() { if (!current?.en) return; const ok = typingInput.trim().toLowerCase() === current.en.toLowerCase(); markResult(idOf(current), ok); setTypingInput(''); setTimeout(nextCard, 250); }
  const learnedCount = (WORDS || []).filter(w => getBox(idOf(w)) >= 4).length;
  const accuracy = progress.attempts ? Math.round((progress.correct / progress.attempts) * 100) : 0;
  function speak(text) { if (!text) return; try { const u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); } catch {} }
  function toggleMyWord(w) { const exists = myWords.find(m => idOf(m) === idOf(w)); if (exists) setMyWords(myWords.filter(m => idOf(m) !== idOf(w))); else setMyWords([...myWords, w]); }
  function resetAll() { if (confirm("Сбросить прогресс и избранные слова?")) { setProgress({ boxes: {}, attempts: 0, correct: 0 }); setMyWords([]); localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(STORAGE_MYWORDS); } }
  useEffect(() => { setIndex(0); setShowRu(false); }, [topicIdx, weekIdx, tab]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-indigo-50 p-3">
      <div className="max-w-5xl mx-auto">
        <header className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between mb-4">
          <h1 className="text-2xl font-bold">LinguaTrip — Trainer</h1>
          <div className="flex flex-wrap gap-2">
            <button className={tab === 'study' ? 'bg-indigo-600 text-white px-3 py-1 rounded' : 'px-3 py-1 border rounded'} onClick={() => setTab('study')}>Study</button>
            <button className={tab === 'mywords' ? 'bg-indigo-600 text-white px-3 py-1 rounded' : 'px-3 py-1 border rounded'} onClick={() => setTab('mywords')}>My Words ({myWords.length})</button>
            <button className="px-3 py-1 rounded bg-red-500 text-white" onClick={resetAll}>Reset</button>
          </div>
        </header>

        <div className="flex flex-wrap gap-2 mb-3 items-center">
          <select className="border rounded px-2 py-1" value={topicIdx} onChange={e => { setTopicIdx(+e.target.value); setWeekIdx(0); }}>
            {data.topics.map((t, i) => (<option key={t.id || i} value={i}>{t.title || `Topic ${i + 1}`}</option>))}
          </select>
          <select className="border rounded px-2 py-1" value={weekIdx} onChange={e => setWeekIdx(+e.target.value)}>
            {(topic.weeks || []).map((w, i) => (<option key={w.id || i} value={i}>{w.title || `Week ${i + 1}`}</option>))}
          </select>
          <div className="text-sm">Accuracy: {accuracy}%</div>
        </div>

        {(WORDS.length === 0) ? (
          <div className="p-6 bg-white rounded shadow">Нет слов</div>
        ) : (
          <div className="bg-white rounded p-4 sm:p-6 shadow">
            <div className="flex justify-between gap-3 items-start">
              <div className="min-w-0">
                <h2 className="text-xl font-semibold break-words">{current.en || '—'}</h2>
                <p className="text-gray-500">{showRu ? (current.ru || '—') : '—'}</p>
                {current.example && <p className="text-xs sm:text-sm italic mt-2 text-gray-600 break-words">{current.example}</p>}
              </div>
              <div className="flex gap-2 shrink-0">
                <button className="px-2 py-1 bg-yellow-400 text-white rounded" onClick={() => speak(current.en)}>🔊</button>
                <button className="px-2 py-1 bg-indigo-500 text-white rounded" onClick={() => setShowRu(s => !s)}>{showRu ? 'Hide' : 'Show'}</button>
                <button className="px-2 py-1 bg-green-500 text-white rounded" onClick={() => toggleMyWord(current)}>{myWords.find(m => idOf(m) === idOf(current)) ? '⭐' : '☆'}</button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button className="px-3 py-1 bg-gray-200 rounded" onClick={prevCard}>Prev</button>
              <button className="px-3 py-1 bg-gray-200 rounded" onClick={nextCard}>Next</button>
              <button className={mode === 'flashcards' ? 'px-3 py-1 bg-indigo-600 text-white rounded' : 'px-3 py-1 border rounded'} onClick={() => setMode('flashcards')}>Flashcards</button>
              <button className={mode === 'mcq' ? 'px-3 py-1 bg-indigo-600 text-white rounded' : 'px-3 py-1 border rounded'} onClick={() => { prepareMcq(); setMode('mcq'); }}>Quiz</button>
              <button className={mode === 'typing' ? 'px-3 py-1 bg-indigo-600 text-white rounded' : 'px-3 py-1 border rounded'} onClick={() => setMode('typing')}>Typing</button>
              <button className={showList ? 'px-3 py-1 bg-indigo-600 text-white rounded' : 'px-3 py-1 border rounded'} onClick={() => setShowList(s => !s)}>{showList ? 'Hide list' : 'Word list'}</button>
            </div>

            {mode === 'mcq' && mcq && (
              <div className="mt-4">
                <div className="mb-2">Перевод: {mcq.prompt}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {mcq.options.map(o => (
                    <button key={idOf(o)} onClick={() => answerMcq(idOf(o))} className="px-2 py-2 border rounded">{o.en}</button>
                  ))}
                </div>
              </div>
            )}

            {mode === 'typing' && (
              <div className="mt-4 flex gap-2">
                <input className="border px-2 py-1 flex-1" value={typingInput} onChange={e => setTypingInput(e.target.value)} placeholder="Type English here" />
                <button className="px-3 py-1 bg-indigo-500 text-white rounded" onClick={submitTyping}>OK</button>
              </div>
            )}

            {showList && (
              <div className="mt-4 max-h-64 overflow-y-auto border rounded p-2 bg-gray-50">
                <ul className="space-y-1 text-sm">
                  {WORDS.map((w, i) => (
                    <li key={i} className="flex justify-between items-center border-b pb-1">
                      <span>{w.en} — {w.ru}</span>
                      <div className="flex gap-1">
                        <button className="px-2 py-0.5 text-xs bg-yellow-300 rounded" onClick={() => speak(w.en)}>🔊</button>
                        <button className="px-2 py-0.5 text-xs bg-green-300 rounded" onClick={() => toggleMyWord(w)}>{myWords.find(m => idOf(m) === idOf(w)) ? '⭐' : '☆'}</button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-4">
              <div className="w-full bg-gray-200 rounded h-3">
                <div className="bg-green-500 h-3 rounded" style={{ width: `${Math.round((learnedCount / Math.max(1, WORDS.length)) * 100)}%` }}></div>
              </div>
              <p className="text-sm mt-1">{learnedCount} / {WORDS.length} выучено</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
