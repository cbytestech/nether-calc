#!/bin/bash
# wasm/build.sh : builds ../biomes.js (Java) and ../biomes-bedrock.js (Bedrock), each cubiomes + biomes_api.c as one self-contained WebAssembly module,
# using Docker + Emscripten. Sources are cloned into wasm/*-src (gitignored) on first run. Outputs are committed.
#   Java:    github.com/Cubitect/cubiomes (MIT)
#   Bedrock: github.com/FragrantResult186/cubiomes-bedrock (MIT, fork of cubiomes for Bedrock Edition)
set -e
cd "$(dirname "$0")"
[ -d cubiomes-src ] || git clone --depth 1 https://github.com/Cubitect/cubiomes.git cubiomes-src
[ -d cubiomes-bedrock-src ] || git clone --depth 1 https://github.com/FragrantResult186/cubiomes-bedrock.git cubiomes-bedrock-src
build() { # $1 source dir, $2 module name, $3 output file
  docker run --rm -u "$(id -u):$(id -g)" -v "$PWD/..:/src" -w /src/wasm emscripten/emsdk:latest \
    bash -c "emcc biomes_api.c \$(ls $1/*.c | grep -v tests.c) -I$1 -include limits.h -O3 \
    -sMODULARIZE=1 -sEXPORT_NAME=$2 -sSINGLE_FILE=1 -sENVIRONMENT=web -sALLOW_MEMORY_GROWTH=1 \
    -sEXPORTED_FUNCTIONS=_malloc,_free,_biome_init,_biome_gen,_biome_colors,_biome_name,_biome_is_overworld -sEXPORTED_RUNTIME_METHODS=HEAP32,HEAPU8,UTF8ToString \
    -o ../$3"
  echo built ../$3
}
build cubiomes-src BiomeModule biomes.js
build cubiomes-bedrock-src BiomeModuleBedrock biomes-bedrock.js
