# Grit songwriting — no AI API credits

Open Grit Lyrics in a movie or Watch Along. The panel never calls a model. It shows the synopsis, cast, host notes, Watch Along notes and tropes. Add scenes or song ideas in the extra details box.

- Copy story material: plain-text movie packet.
- Copy ChatGPT songwriting brief: the packet plus Grit's band and voice, fact-checking, structure and recent lyrics to avoid repetition.
- Fetch TMDB movie details (no AI): optional, explicitly triggered, existing non-AI movie metadata service. Only movie identity and workspace are sent, not notes or lyrics.
- Open ChatGPT separately, then paste finished lyrics back into HQ. Existing local drafts and prior research are retained on this device.
- The server rejects automatic generation with HTTP 410 even if an API key exists. No OpenAI research path remains. Shared API secrets and other HQ tools are unchanged.

Validate with node --test tests/grit-lyrics.test.mjs and the Grit browser/live smoke scripts.
