// Dinâmica baseada em posições. Unidades de desenho, 200 por metro.
// Mantém a inércia em coordenadas do mundo. Os contatos usam o espaço do vidro.
#include <math.h>
#include <stdint.h>
#include <string.h>
typedef struct {
  float x, y, z;
} V;
typedef struct {
  V origem, e[3];
  float reserva, monte, fluxo;
} Pose;
static V add(V a, V b) { return (V){a.x + b.x, a.y + b.y, a.z + b.z}; }
static V mul(V a, float k) { return (V){a.x * k, a.y * k, a.z * k}; }
static V sub(V a, V b) { return add(a, mul(b, -1)); }
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static float sq(V a) { return dot(a, a); }
static float min(float a, float b) { return a < b ? a : b; }
static float max(float a, float b) { return a > b ? a : b; }
static V mundo(Pose a, V p) {
  return add(a.origem,
             add(mul(a.e[0], p.x), add(mul(a.e[1], p.y), mul(a.e[2], p.z))));
}
static V local(Pose a, V w) {
  V p = sub(w, a.origem);
  return (V){dot(p, a.e[0]) / sq(a.e[0]), dot(p, a.e[1]) / sq(a.e[1]),
             dot(p, a.e[2]) / sq(a.e[2])};
}
static uint32_t seed;
static float rnd(void) {
  seed = 1664525 * seed + 1013904223;
  return (seed >> 8) / 16777216.f;
}
enum { N = 2400, TOPO = 790, L = 84, CEL = L * L * L, SUB = 12 };
static int inicio[CEL], prox[N], cel[N];
static V x[N], vel[N], q[N], antes[N];
static float raio[N], tempo[N], parede[702], inclinacao[702];
static int ocupado[N];
static float raio_vidro(float z) {
  float lo = 0, hi = 1;
  for (int i = 0; i < 16; i++) {
    float u = (lo + hi) * .5f, v = 1 - u;
    if (120 - (51 * v * v * v + 291 * u * v * v + 318 * u * u * v +
               120 * u * u * u) >
        z)
      lo = u;
    else
      hi = u;
  }
  return 56 - 51 * lo * lo * (3 - 2 * lo) - .48f;
}
// Atrito de Coulomb limitado pelo deslocamento normal do contato.
static V resposta(V normal, float pen, V delta, float atrito) {
  V tang = sub(delta, mul(normal, dot(delta, normal)));
  return sub(mul(normal, pen),
             mul(tang, min(.72f, atrito * pen / sqrtf(1e-7f + sq(tang)))));
}
static void limite(int i, Pose a) {
  V p = q[i];
  float r = raio[i], d = sqrtf(p.x * p.x + p.y * p.y + .00001f);
  float e = p.x / d, f = p.y / d;
  p.z = min(68 - r, max(-68 + r, p.z));
  if (i < TOPO) {
    float h =
        a.reserva - (3 + a.fluxo) * max(0, 1 - d / 22) * max(0, 1 - d / 22);
    if (p.z < h + r)
      p = add(p, resposta((V){0, 0, 1}, h + r - p.z, sub(p, antes[i]), .42f));
  } else {
    float pen = a.monte - 69 - .58f * d + 1.156f * r - p.z;
    if (pen > 0)
      p = add(p, resposta((V){.502f * e, .502f * f, .865f}, pen * .865f,
                          sub(p, antes[i]), .65f));
    p.z = min(p.z, -.4f);
  }
  int j = (int)min(690, fabsf(p.z) * 10);
  float s = inclinacao[j] * (p.z < 0 ? -1 : 1), k = 1 / sqrtf(1 + s * s);
  float pen = (d - parede[j]) * k + r;
  if (pen > 0)
    p = add(p,
            resposta((V){-e * k, -f * k, s * k}, pen, sub(p, antes[i]), .34f));
  q[i] = p;
}
static int pares(void) {
  int n = 0;
  for (int i = 0; i < N; i++)
    if (ocupado[i]) {
      V p = q[i];
      int h = (int)(p.x * .5f + 42) +
              L * ((int)(p.y * .5f + 42) + L * (int)(p.z * .5f + 42));
      if (h < L * L + L + 1 || h >= CEL - L * L - L - 1)
        return -1;
      cel[i] = h;
      for (int z = h - L * L; z <= h + L * L; z += L * L)
        for (int y = z - L; y <= z + L; y += L)
          for (int c = y - 1; c <= y + 1; c++)
            for (int j = inicio[c]; j >= 0; j = prox[j]) {
              V diff = sub(p, q[j]);
              float r = raio[i] + raio[j], l = sq(diff);
              if (l >= r * r || l < 1e-12f)
                continue;
              l = sqrtf(l);
              V cor = mul(resposta(mul(diff, 1 / l), r - l,
                                   sub(diff, sub(antes[i], antes[j])), .48f),
                          .5f);
              p = add(p, cor);
              q[j] = sub(q[j], cor);
              n++;
            }
      prox[i] = inicio[h];
      inicio[h] = i;
      q[i] = p;
    }
  for (int i = 0; i < N; i++)
    if (ocupado[i])
      inicio[cel[i]] = -1;
  return n;
}
int simular(const Pose *poses, V *saida, float *tamanhos, int *colisoes) {
  seed = 93211;
  memset(inicio, -1, sizeof(inicio));
  memset(vel, 0, sizeof(vel));
  for (int i = 0; i <= 700; i++)
    parede[i] = raio_vidro(.1f * i);
  for (int i = 0; i <= 690; i++)
    inclinacao[i] = 10 * (parede[i + 1] - parede[i]);
  Pose a = poses[0];
  for (int i = 0; i < N; i++) {
    raio[i] = .44f + .36f * rnd();
    tempo[i] = 0;
    ocupado[i] = i < TOPO;
    float d = 50 * sqrtf(rnd()), t = 6.283185f * rnd();
    if (i < TOPO)
      x[i] = mundo(a, (V){d * cosf(t), d * sinf(t), a.reserva + 1 + 4 * rnd()});
  }
  float acum = 0, dt = 1.f / (30 * SUB);
  int slot = TOPO;
  for (int paso = -240; paso <= 450 * SUB; paso++) {
    Pose ant = a;
    a = poses[paso < 0 ? 0 : paso];
    // O estoque contínuo alimenta o jato. Reciclar apenas grãos já incorporados
    // à pilha.
    acum += dt * (315 + 135 * a.fluxo);
    while (acum >= 1) {
      acum--;
      int i = slot++;
      if (slot == N)
        slot = TOPO;
      float t = 2.39996f * i, d = .9f + .125f * a.fluxo + .11f * rnd();
      V p = {cosf(t) * d, sinf(t) * d, -1.4f};
      ocupado[i] = 1;
      tempo[i] = 0;
      x[i] = mundo(ant, p);
      vel[i] = add(mul(sub(mundo(a, p), x[i]), 1 / dt),
                   mul(a.e[2], -88 - 14 * a.fluxo - 3 * rnd()));
    }
    for (int i = 0; i < N; i++)
      if (ocupado[i]) {
        tempo[i] += dt;
        antes[i] = local(ant, x[i]);
        vel[i].z -= 1962 * dt;
        q[i] = local(a, add(x[i], mul(vel[i], dt)));
        limite(i, a);
      }
    for (int it = 0; it < 3; it++) {
      int n = pares();
      if (n < 0)
        return paso + 1000;
      if (paso >= 0 && it == 0)
        colisoes[paso / SUB] += n;
      for (int i = 0; i < N; i++)
        if (ocupado[i])
          limite(i, a);
    }
    for (int i = 0; i < N; i++)
      if (ocupado[i]) {
        V novo = mundo(a, q[i]);
        vel[i] = mul(sub(novo, x[i]), .995f / dt);
        // Alinhar a saída nos primeiros milímetros do bico.
        if (i >= TOPO && q[i].z > -5.5f && tempo[i] < .045f) {
          V paredeMovel = mul(sub(novo, mundo(ant, q[i])), 1 / dt);
          V eixo = a.e[2];
          V rel = sub(vel[i], paredeMovel);
          V axial = mul(eixo, dot(rel, eixo) / sq(eixo));
          vel[i] = add(paredeMovel, add(axial, mul(sub(rel, axial), .17f)));
        }
        x[i] = novo;
      }
    if (paso >= 0 && paso % SUB == 0)
      for (int i = 0; i < N; i++) {
        int k = (paso / SUB) * N + i;
        saida[k] = ocupado[i] ? q[i] : (V){0, 0, 0};
        tamanhos[k] =
            ocupado[i]
                ? raio[i] *
                      (i < TOPO ? 1 : min(1, max(0, (1.2f - tempo[i]) * 4)))
                : 0;
      }
  }
  return 0;
}
