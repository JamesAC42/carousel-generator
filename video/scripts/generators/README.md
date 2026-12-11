# Batch generators (copied from the working container, Dec 11)

These one-off scripts wrote the JSON files in `build/` and `flash/` and ran the renders. They were written for a temporary container, so they may still use paths like `/tmp/claude-0/...`. Check the paths before you run them.

- `batch.py` .. `batch5.py`: build-the-sentence batches 1-5. Each one writes `build/<slug>.json`.
- `flash_batch1.py`: Flash batch 1 (verbs + outfit lists). `flash_batch2.py`: outfit lists batch 2. Batch 2 was drafted but never drawn or rendered.
- `render*.sh`, `fix.sh`: the render and redraw loops for each batch.
- `../qa/review.mjs`: Gemini watches a rendered mp4 and lists the problems it sees. It often reports false problems, so check its claims against stills.
- `../qa/grammar-check.cjs`: checks the Korean sentences with Hanbok's analysis prompt.
