// Função do servidor (Vercel). A chave fica aqui, nunca no navegador.
const REGRAS = 'Você é a next IA, uma assistente prestativa. Responda em português do Brasil, a não ser que peçam outro idioma, de forma clara e direta.';

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });
  const key = process.env.GROQ_API_KEY;
  if (!key) return res.status(500).json({ error: 'Falta configurar GROQ_API_KEY na Vercel.' });

  const messages = (Array.isArray(req.body?.messages) ? req.body.messages : [])
    .filter(m => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string')
    .slice(-11)
    .map(m => ({ role: m.role, content: m.content.slice(0, 6000) }));
  if (!messages.length) return res.status(400).json({ error: 'Mensagem vazia.' });

  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
        messages: [{ role: 'system', content: REGRAS }, ...messages],
      }),
    });
    const data = await r.json();
    if (!r.ok) {
      console.error(data);
      return res.status(r.status).json({ error: r.status === 429 ? 'Limite gratuito atingido. Espere um pouco.' : 'A IA recusou o pedido. Confira a chave e o modelo.' });
    }
    res.status(200).json({ text: data.choices?.[0]?.message?.content || '' });
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: 'Não consegui falar com a IA. Tente de novo.' });
  }
};
