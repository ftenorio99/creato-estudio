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
  float ignorar[2], fluxo;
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
enum { N = 18000, L = 60, CEL = L * L * L, SUB = 16 };
static int inicio[CEL], prox[N], cel[N];
static unsigned char contatos[N];
static V x[N], vel[N], q[N], antes[N];
static float raio[N], parede[702], inclinacao[702];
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
  // Lábio interno arredondado do bico.
  return 56 - 51 * lo * lo * (3 - 2 * lo) - .48f - .47f * max(0, 1 - z / 7);
}
// Atrito de Coulomb limitado pelo deslocamento normal do contato.
static V resposta(V normal, float pen, V delta, float atrito) {
  V tang = sub(delta, mul(normal, dot(delta, normal)));
  return sub(mul(normal, pen),
             mul(tang, min(.72f, atrito * pen / sqrtf(1e-7f + sq(tang)))));
}
// Apenas vidro e tampas. Nenhum plano, emissor ou depósito no interior.
static void limite(int i) {
  V p = q[i];
  float r = raio[i], z = 68 - r;
  if (fabsf(p.z) > z)
    p = add(p, resposta((V){0, 0, p.z > 0 ? -1 : 1}, fabsf(p.z) - z,
                        sub(p, antes[i]), p.z < 0 ? .72f : .45f));
  int j = (int)min(690, fabsf(p.z) * 10);
  float s = inclinacao[j] * (p.z < 0 ? -1 : 1), k = 1 / sqrtf(1 + s * s);
  float d = sqrtf(p.x * p.x + p.y * p.y + .000001f);
  float pen = (d - parede[j]) * k + r;
  if (pen > 0)
    p = add(p, resposta((V){-p.x / d * k, -p.y / d * k, s * k}, pen,
                        sub(p, antes[i]), p.z > 0 ? .04f : .4f));
  q[i] = p;
}
static int a1[N * 32], a2[N * 32];
static int vizinhos() {
  int n = 0;
  for (int i = 0; i < N; i++) {
    V p = q[i];
    int h = (int)(p.x / 3.14f + 30) +
            L * ((int)(p.y / 3.14f + 30) + L * (int)(p.z / 3.14f + 30));
    if (h < L * L + L + 1 || h >= CEL - L * L - L - 1)
      return -1;
    cel[i] = h;
    for (int z = h - L * L; z <= h + L * L; z += L * L)
      for (int y = z - L; y <= z + L; y += L)
        for (int c = y - 1; c <= y + 1; c++)
          for (int j = inicio[c]; j >= 0; j = prox[j]) {
            if (sq(sub(p, q[j])) < 9.8596f) {
              if (n >= N * 32)
                return -1;
              a1[n] = i;
              a2[n++] = j;
            }
          }
    prox[i] = inicio[h];
    inicio[h] = i;
  }
  for (int i = 0; i < N; i++)
    inicio[cel[i]] = -1;
  return n;
}
static int resolver(int n) {
  int total = 0;
  for (int k = 0; k < n; k++) {
    int i = a1[k], j = a2[k];
    V diff = sub(q[i], q[j]);
    float l = sq(diff), r = raio[i] + raio[j];
    if (l >= r * r || l < 1e-12f)
      continue;
    l = sqrtf(l);
    // Atrito estático maior no monte. O contato desliza mais facilmente
    // quando os grãos já estão se movendo entre si.
    V delta = sub(diff, sub(antes[i], antes[j]));
    float atrito = .25f;
    if (q[i].z < -9 && q[j].z < -9)
      atrito = .32f + .47f / (1 + sq(delta) * 1300);
    V cor = mul(resposta(mul(diff, 1 / l), r - l,
                         delta, atrito),
                .5f);
    q[i] = add(q[i], cor);
    q[j] = sub(q[j], cor);
    contatos[i]++;
    contatos[j]++;
    total++;
  }
  return total;
}
int simular(const Pose *poses, V *saida, float *tamanhos, int *colisoes) {
  seed = 93211;
  memset(inicio, -1, sizeof(inicio));
  memset(vel, 0, sizeof(vel));
  for (int j = 0; j <= 700; j++)
    parede[j] = raio_vidro(j * .1f);
  for (int j = 0; j <= 690; j++)
    inclinacao[j] = 10 * (parede[j + 1] - parede[j]);
  Pose a = poses[0];
  for (int i = 0; i < N; i++) {
    raio[i] = tamanhos[i] = 1.172f + .252f * rnd();
    float z, d, t;
    do {
      z = 6 + 59 * rnd();
      d = 53 * sqrtf(rnd());
    } while (d > parede[(int)(z * 10)] - 2);
    t = rnd() * 6.283185f;
    if (i < 880) {
      d = 26 * (1 - cbrtf(rnd()));
      z = -66 + 22 * d / 26;
      d = (26 - d) * sqrtf(rnd());
    }
    x[i] = mundo(a, (V){cosf(t) * d, sinf(t) * d, z});
  }
  float dt;
  for (int paso = -180; paso <= 450 * SUB; paso++) {
    Pose ant = a;
    a = poses[paso < 0 ? 0 : paso];
    // Os saltos usam o relógio da animação. Nos intervalos, avançar a simulação
    // mais rápido, com uma rampa antes e depois de cada salto.
    float frame = paso / (float)SUB;
    float rapido = min(
        1, min(fabsf(frame - 102) / 12 - 1.2f, fabsf(frame - 374) / 16 - 1.5f));
    dt = (1 + max(0, rapido) * .60f) / (30 * SUB);
    for (int i = 0; i < N; i++) {
      antes[i] = local(ant, x[i]);
      V p = antes[i];
      vel[i].z -= 1962 * dt;
      q[i] = local(a, add(x[i], mul(vel[i], dt)));
      // Dosador no gargalo. Arraste axial variável para manter a cadência da
      // cena.
      if (p.z > -5 && p.z < 20) {
        float peso = min(1, (20 - p.z) * .10f);
        q[i].z += peso * .4f * (p.z - q[i].z - dt * (39 + 43 * a.fluxo));
      }
      // Dissipar o espalhamento na saída, preservando o voo livre e os saltos.
      if (p.z < 2 && p.z > -7) {
        float w = max(0, rapido) * .68f;
        q[i].x += w * (p.x - q[i].x - .035f * p.x);
        q[i].y += w * (p.y - q[i].y - .035f * p.y);
      }
      limite(i);
    }
    memset(contatos, 0, sizeof(contatos));
    int n = vizinhos();
    if (n < 0)
      return paso + 1000;
    for (int it = 0; it < 4; it++) {
      int c = resolver(n);
      if (paso >= 0 && it == 0)
        colisoes[paso / SUB] += c;
      for (int i = 0; i < N; i++)
        limite(i);
    }
    for (int i = 0; i < N; i++) {
      V novo = mundo(a, q[i]);
      vel[i] = mul(sub(novo, x[i]), (paso < -150 ? .18f : .994f) / dt);
      // Dissipação no leito em relação ao vidro móvel. O jato fica livre.
      if (q[i].z < -10 && contatos[i] && paso >= -150) {
        V parede_vel = mul(sub(mundo(a, antes[i]), x[i]), 1 / dt);
        float perda = min(1, contatos[i] / 12.f) * .055f;
        vel[i] = add(vel[i], mul(sub(parede_vel, vel[i]), perda));
      }
      x[i] = novo;
      if (paso >= 0 && paso % 2 == 0)
        saida[paso / 2 * N + i] = q[i];
    }
  }
  return 0;
}
