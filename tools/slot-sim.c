/* Large simulation of the two tumbling slot games (cluster and scatter).
 *
 * This file replays src/game/engines.ts draw for draw: same random generator (mulberry32), same order of draws,
 * same tables. With the same seed and number of spins it gives exactly the same total as the TypeScript rules,
 * which is how it was checked (see docs/casino-math.md). If a table changes in engines.ts, change it here too.
 *
 * Build:  gcc -O3 -march=native -o slot-sim tools/slot-sim.c -lm
 * Run:    ./slot-sim cluster|scatter <seed> <spins>
 */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static uint32_t state;
static double rng(void) {
  state += 0x6D2B79F5u;
  uint32_t t = (state ^ (state >> 15)) * (1u | state);
  t = (t + (t ^ (t >> 7)) * (61u | t)) ^ t;
  return (double)(t ^ (t >> 14)) / 4294967296.0;
}

static int draw(const int *weights, int n) {
  int x = (int)floor(rng() * 100.0), sum = 0;
  for (int s = 1; s < n; s++) {
    sum += weights[s];
    if (x < sum) return s;
  }
  return n - 1;
}

#define MAXC 7
#define MAXR 7
#define TUMBLE_CAP 60
static int grid[MAXC][MAXR], gone[MAXC][MAXR];

static void tumble(int cols, int rows, const int *weights, int n) {
  for (int c = 0; c < cols; c++) {
    int kept[MAXR], k = 0;
    for (int r = 0; r < rows; r++) if (!gone[c][r]) kept[k++] = grid[c][r];
    int fresh = rows - k;
    for (int i = 0; i < fresh; i++) grid[c][i] = draw(weights, n);
    for (int i = 0; i < k; i++) grid[c][fresh + i] = kept[i];
  }
}

static int step_of(const int *sizes, int count, int n) {
  int step = -1;
  for (int i = 0; i < count; i++) if (n >= sizes[i]) step = i;
  return step;
}

/* ---- cluster ---- */
static const int CLUSTER_WEIGHTS[] = {0, 14, 17, 20, 23, 26};
static const int CLUSTER_SIZES[] = {5, 6, 7, 8, 9, 10, 12, 15};
static const int CLUSTER_PAYS[6][8] = {
  {0},
  {120, 180, 250, 350, 500, 750, 1500, 4000},
  {60, 90, 120, 180, 240, 360, 750, 1800},
  {35, 55, 75, 110, 150, 220, 450, 1100},
  {25, 35, 50, 70, 100, 150, 300, 750},
  {20, 30, 40, 50, 70, 100, 200, 500},
};
#define CLUSTER_CHARGE 20

static long play_cluster(int *frames, int *bursts) {
  const int cols = 7, rows = 7;
  for (int c = 0; c < cols; c++) for (int r = 0; r < rows; r++) grid[c][r] = draw(CLUSTER_WEIGHTS, 6);
  long total = 0;
  int charge = 0, burst = 0;
  *frames = 0;
  for (int round = 0; round < TUMBLE_CAP; round++) {
    int seen[MAXC][MAXR];
    memset(seen, 0, sizeof seen);
    memset(gone, 0, sizeof gone);
    long pay = 0;
    int cleared = 0;
    for (int c = 0; c < cols; c++) for (int r = 0; r < rows; r++) {
      if (seen[c][r]) continue;
      int symbol = grid[c][r], qc[49], qr[49], n = 0;
      qc[n] = c; qr[n] = r; n++;
      seen[c][r] = 1;
      for (int i = 0; i < n; i++) {
        static const int dc[] = {1, -1, 0, 0}, dr[] = {0, 0, 1, -1};
        for (int d = 0; d < 4; d++) {
          int nc = qc[i] + dc[d], nr = qr[i] + dr[d];
          if (nc < 0 || nc >= cols || nr < 0 || nr >= rows || seen[nc][nr] || grid[nc][nr] != symbol) continue;
          seen[nc][nr] = 1;
          qc[n] = nc; qr[n] = nr; n++;
        }
      }
      int step = step_of(CLUSTER_SIZES, 8, n);
      if (step < 0) continue;
      pay += CLUSTER_PAYS[symbol][step];
      for (int i = 0; i < n; i++) gone[qc[i]][qr[i]] = 1;
      cleared += n;
    }
    if (pay > 0) {
      (*frames)++;
      total += pay;
      charge += cleared;
      tumble(cols, rows, CLUSTER_WEIGHTS, 6);
      continue;
    }
    if (!burst && charge >= CLUSTER_CHARGE) {
      int present[8] = {0}, kinds[8], k = 0;
      for (int c = 0; c < cols; c++) for (int r = 0; r < rows; r++) present[grid[c][r]] = 1;
      for (int s = 0; s < 8; s++) if (present[s]) kinds[k++] = s;
      int kind = kinds[(int)floor(rng() * k)];
      for (int c = 0; c < cols; c++) for (int r = 0; r < rows; r++) if (grid[c][r] == kind) gone[c][r] = 1;
      (*frames)++;
      burst = 1;
      (*bursts)++;
      tumble(cols, rows, CLUSTER_WEIGHTS, 6);
      continue;
    }
    break;
  }
  (*frames)++;
  return total;
}

/* ---- scatter ---- */
static const int SCATTER_WEIGHTS[] = {0, 8, 10, 12, 14, 17, 19, 20};
static const int SCATTER_COUNTS[] = {9, 11, 13};
static const int SCATTER_PAYS[8][3] = {
  {0},
  {1200, 3000, 6000},
  {300, 1200, 3000},
  {230, 600, 1700},
  {170, 250, 1400},
  {120, 170, 1150},
  {90, 140, 900},
  {30, 85, 230},
};

static long play_scatter(int *frames, int *bursts) {
  const int cols = 6, rows = 5;
  (void)bursts;
  for (int c = 0; c < cols; c++) for (int r = 0; r < rows; r++) grid[c][r] = draw(SCATTER_WEIGHTS, 8);
  long total = 0;
  *frames = 0;
  for (int mult = 1; mult <= TUMBLE_CAP; mult++) {
    int counts[8] = {0};
    for (int c = 0; c < cols; c++) for (int r = 0; r < rows; r++) counts[grid[c][r]]++;
    long pay = 0;
    for (int s = 1; s < 8; s++) {
      int step = step_of(SCATTER_COUNTS, 3, counts[s]);
      if (step >= 0) pay += SCATTER_PAYS[s][step];
    }
    if (pay == 0) break;
    for (int c = 0; c < cols; c++) for (int r = 0; r < rows; r++) gone[c][r] = counts[grid[c][r]] >= SCATTER_COUNTS[0];
    (*frames)++;
    total += pay * mult;
    tumble(cols, rows, SCATTER_WEIGHTS, 8);
  }
  (*frames)++;
  return total;
}

int main(int argc, char **argv) {
  if (argc < 4) {
    fprintf(stderr, "usage: %s cluster|scatter <seed> <spins>\n", argv[0]);
    return 1;
  }
  int cluster = strcmp(argv[1], "cluster") == 0;
  state = (uint32_t)strtoul(argv[2], NULL, 10);
  long spins = atol(argv[3]);
  long long sum = 0;
  long hits = 0, frames_sum = 0, max = 0;
  double sq = 0;
  int bursts = 0;
  for (long i = 0; i < spins; i++) {
    int frames;
    long total = cluster ? play_cluster(&frames, &bursts) : play_scatter(&frames, &bursts);
    sum += total;
    sq += (double)total * (double)total;
    if (total > 0) hits++;
    if (total > max) max = total;
    frames_sum += frames;
  }
  double mean = (double)sum / spins / 100.0;
  double sd = sqrt(sq / spins / 10000.0 - mean * mean);
  printf("%s seed %s spins %ld total_hundredths %lld\n", argv[1], argv[2], spins, sum);
  printf("return %.4f %%  standard error %.4f %%  sd %.3f bets  hit rate %.3f %%  frames per spin %.3f  bursts %.3f %%  largest win %.2f bets\n",
         mean * 100, sd / sqrt((double)spins) * 100, sd, 100.0 * hits / spins, (double)frames_sum / spins, 100.0 * bursts / spins, max / 100.0);
  return 0;
}
