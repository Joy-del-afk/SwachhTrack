# How the photo model was made

You do not need to run this. The results are already in `src/assets`.

1. `1-photos.py` takes 850 photos of each of 10 kinds from an open dataset (19,762 photos, MIT licence) and skips near-duplicates.
2. `2-vectors.py` runs MobileNetV3, a free model by Google, on each photo in a browser. It describes every photo with 1,280 numbers.
3. `3-train.py` learns which numbers belong to which kind of waste, then checks itself on photos it has not seen.

Measured on 1,700 photos that were not used for learning: the right kind for 92% and the right bin for 96%.
Photos in the dataset mostly show one item on a plain background. Expect lower results with clutter, bad light or several items.

Dataset: https://huggingface.co/datasets/kdkd1/waste-garbage-management-dataset

To repeat it, install `pyarrow pillow numpy scikit-learn playwright`, download the two parquet files of the dataset as `0.parquet` and `1.parquet`, copy `vision_bundle.mjs` and the `wasm` folder from `node_modules/@mediapipe/tasks-vision` and `src/assets/mobilenet_v3_large.tflite` into this folder, run `python3 -m http.server 8123`, and run the three files in order.
