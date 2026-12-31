#!/bin/bash
# wasm/build.sh : builds ../biomes.js (cubiomes + biomes_api.c as one self-contained WebAssembly module) using Docker + Emscripten.
# cubiomes source is cloned into wasm/cubiomes-src (gitignored) on first run. Output biomes.js is committed.
set -e
cd "$(dirname "$0")"
[ -d cubiomes-src ] || git clone --depth 1 https://github.com/Cubitect/cubiomes.git cubiomes-src
docker run --rm -u "$(id -u):$(id -g)" -v "$PWD/..:/src" -w /src/wasm emscripten/emsdk:latest \
  emcc biomes_api.c cubiomes-src/{generator,biomenoise,biomes,layers,noise,finders,quadbase,util}.c -O3 \
  -sMODULARIZE=1 -sEXPORT_NAME=BiomeModule -sSINGLE_FILE=1 -sENVIRONMENT=web -sALLOW_MEMORY_GROWTH=1 \
  -sEXPORTED_FUNCTIONS=_malloc,_free,_biome_init,_biome_gen,_biome_colors,_biome_name,_biome_is_overworld -sEXPORTED_RUNTIME_METHODS=HEAP32,HEAPU8,UTF8ToString \
  -o ../biomes.js
echo built ../biomes.js
