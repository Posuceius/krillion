#!/bin/sh
set -eu
npm --prefix krillion run build
rm -rf public
mkdir -p public/krillion public/noillirk public/shared
cp index.html style.css public/
cp shared/wordnet.js shared/answer-grading.js public/shared/
cp -R krillion/dist/. public/krillion/
cp noillirk/index.html noillirk/style.css noillirk/game.js noillirk/grading-config.js noillirk/answers.js noillirk/wordnet-index.js noillirk/timer.js noillirk/phases.js noillirk/scoring.js noillirk/tiers.js noillirk/altitude.js noillirk/shop.js noillirk/shop-modal.js noillirk/pixel-icons.js noillirk/avatar-sprites.js noillirk/sky-canvas.js noillirk/audio.js noillirk/scene.js noillirk/daily.js noillirk/prompts.js public/noillirk/
if [ -n "${NOILLIRK_GRADING_URL:-}" ]; then
  node -e 'console.log("export const gradingEndpoint = " + JSON.stringify(process.env.NOILLIRK_GRADING_URL) + ";")' > public/noillirk/grading-config.js
fi
cp -R noillirk/assets public/noillirk/assets
mkdir -p public/noillirk/fonts
cp krillion/node_modules/@fontsource/silkscreen/files/silkscreen-latin-700-normal.woff2 public/noillirk/fonts/
cp krillion/node_modules/@fontsource/silkscreen/LICENSE public/noillirk/fonts/LICENSE
