#!/bin/bash
# ═══ Честная стоматология: публикация изменений на GitHub Pages ═══
# После пуша в main сайт автоматически публикуется через GitHub Actions.
cd "$(dirname "$0")" || exit 1

echo "── Публикация сайта ──"
git add -A
if git diff --cached --quiet; then
  echo "Новых изменений нет — отправляю актуальную ветку main."
else
  git commit -m "content: обновление сайта $(date '+%d.%m.%Y %H:%M')"
fi

git push origin main || exit 1

echo ""
echo "✓ Отправлено в main! GitHub Actions автоматически обновит сайт за 1–2 минуты:"
echo "  https://ivanartastra.github.io/Chestnaya-stomatologya/"
