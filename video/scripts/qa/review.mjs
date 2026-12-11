import fs from 'fs';
const [, , mp4, target] = process.argv;
const prompt = `You are QA for a 9:16 Korean-lesson short. The top half is manga panels of a girl (black bob, cream jeogori, navy skirt) and her mute magpie roommate Kkachi; the bottom half is a board of Korean word tiles built step by step. The finished sentence should be: ${target}.
Watch the whole video with audio and list concrete problems with timestamps, worst first. Check: mispronounced English or Korean words in the narration; captions or tiles that don't match what is said; tiles that don't light up when read in the final read-back; text overlapping faces or other text; broken art (extra limbs, duplicated characters, comic grids inside a panel, a stray second bird, readable gibberish text); pacing that feels rushed; anything in the first 2 seconds that would make a scroller swipe away. Then rate the hook (first 2s) 1-10. Be terse. If something is fine, don't mention it.`;
const body = { contents: [{ role: 'user', parts: [{ inline_data: { mime_type: 'video/mp4', data: fs.readFileSync(mp4).toString('base64') } }, { text: prompt }] }] };
const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': 'dummy' }, body: JSON.stringify(body) });
const d = await r.json();
console.log(d.candidates?.[0]?.content?.parts?.map(p => p.text).join('') ?? JSON.stringify(d).slice(0, 600));
