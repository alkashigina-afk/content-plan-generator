require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const { generatePlan } = require('./generator');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

app.post('/api/generate', async (req, res) => {
  const { niche, audience, product, goal, period } = req.body;

  if (!niche || !audience || !product || !goal || !period) {
    return res.status(400).json({ error: 'Заполните все поля' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  let fullText = '';

  try {
    await generatePlan({ niche, audience, product, goal, period }, (chunk) => {
      fullText += chunk;
      res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
    });

    // Сохраняем в output/
    const outputDir = path.join(__dirname, '../../output');
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir);

    const date = new Date().toISOString().slice(0, 10);
    const slug = niche.toLowerCase().replace(/\s+/g, '-').replace(/[^a-zа-я0-9-]/gi, '').slice(0, 30);
    const filename = `${date}-${slug}.md`;
    const header = `# Контент-план\n**Ниша:** ${niche} · **Продукт:** ${product} · **Период:** ${period}\n\n---\n\n`;
    fs.writeFileSync(path.join(outputDir, filename), header + fullText, 'utf8');

    res.write(`data: ${JSON.stringify({ done: true, filename })}\n\n`);
    res.end();
  } catch (err) {
    console.error(err);
    res.write(`data: ${JSON.stringify({ error: 'Ошибка генерации' })}\n\n`);
    res.end();
  }
});

app.listen(PORT, () => {
  console.log(`✓ Content Plan Generator running at http://localhost:${PORT}`);
});
