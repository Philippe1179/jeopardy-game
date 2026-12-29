# Recording the voice

The app plays `voice/<hash of the text>.mp3`. If a line has no recording, the device's own voice reads it, so new questions still work before you record them.

To record new or changed lines:

1. `npm i playwright` and `pip install kokoro-onnx num2words`, and install ffmpeg.
2. Download `kokoro-v1.0.onnx` and `voices-v1.0.bin` from https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0).
3. `node tools/lines.cjs` opens every game and writes everything it can say to `lines.json`.
4. `python tools/record.py 0 1 voice` records whatever is missing.

`say.py` fixes how years, money and abbreviations are read. The voice is `af_heart` from the Kokoro model.
