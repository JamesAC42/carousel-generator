const { ANALYSIS_PROMPT } = require('/home/user/hanbok/server/llm/prompt.js');
const sentences = process.argv.slice(2);
(async () => {
  for (const s of sentences) {
    const body = { contents: [{ role: 'user', parts: [{ text: ANALYSIS_PROMPT('ko', 'en') + s }] }], generationConfig: { responseMimeType: 'application/json' } };
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': 'dummy' }, body: JSON.stringify(body) });
    const d = await r.json();
    const txt = d.candidates?.[0]?.content?.parts?.[0]?.text || JSON.stringify(d);
    require('fs').writeFileSync('/tmp/claude-0/sb/check/' + encodeURIComponent(s).slice(0, 60) + '.json', txt);
    try { const j = JSON.parse(txt); console.log(s, '\n valid:', j.isValid, j.feedback || '', '\n translation:', JSON.stringify(j.sentence?.translation || j.translation), '\n'); } catch { console.log(txt.slice(0, 500)); }
  }
})();
