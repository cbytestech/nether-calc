// wasm/biomes_api.c : thin wrapper around cubiomes (MIT, github.com/Cubitect/cubiomes) for the Seed Map biome layer.
#include <emscripten.h>
#include <stdlib.h>
#include <stdint.h>
#include "cubiomes-src/generator.h"
#include "cubiomes-src/util.h"

static Generator g;
static int curMc = 0, haveColors = 0;
static int *buf = 0; static size_t bufN = 0;
static unsigned char colors[256][3];

EMSCRIPTEN_KEEPALIVE void biome_init(int mc, int dim, int64_t seed) {
  setupGenerator(&g, mc, 0); applySeed(&g, dim, (uint64_t)seed); curMc = mc;
  if (!haveColors) { initBiomeColors(colors); haveColors = 1; }
}
// Returns pointer to sx*sz biome ids (row by row), or 0 on failure. Valid until the next call.
EMSCRIPTEN_KEEPALIVE int *biome_gen(int scale, int x, int z, int sx, int sz, int y) {
  Range r = { scale, x, z, sx, sz, y, 1 };
  size_t need = getMinCacheSize(&g, r.scale, r.sx, r.sy, r.sz);
  if (need > bufN) { free(buf); buf = (int *)malloc(need * sizeof(int)); bufN = need; }
  return genBiomes(&g, buf, r) ? 0 : buf;
}
EMSCRIPTEN_KEEPALIVE unsigned char *biome_colors(void) { return &colors[0][0]; }
EMSCRIPTEN_KEEPALIVE const char *biome_name(int id) { const char *s = biome2str(curMc, id); return s ? s : "unknown"; }
EMSCRIPTEN_KEEPALIVE int biome_is_overworld(int id) { return biomeExists(curMc, id) && isOverworld(curMc, id); }
