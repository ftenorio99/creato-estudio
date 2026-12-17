#!/usr/bin/env node
// Lista os modelos de vídeo do OpenRouter com o identificador exato, para conferir config/modelos.json.
// A listagem é pública; a chave só é enviada se OPENROUTER_API_KEY estiver definida.
// Uso: node ferramentas/modelos-listar.mjs [filtro]
const filtro = (process.argv[2] ?? '').toLowerCase();
const headers = process.env.OPENROUTER_API_KEY ? { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}` } : {};
try {
  const r = await fetch('https://openrouter.ai/api/v1/videos/models', { headers });
  if (!r.ok) throw new Error(`OpenRouter respondeu ${r.status}`);
  const corpo = await r.json();
  const lista = (corpo.data ?? corpo).filter((m) => !filtro || JSON.stringify(m).toLowerCase().includes(filtro));
  for (const m of lista) console.log(`${m.id}\t${m.name ?? ''}`);
  console.log(`\n${lista.length} modelo(s).`);
} catch (e) { console.error('Erro: ' + e.message); process.exitCode = 1; }
