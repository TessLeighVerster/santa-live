#!/bin/sh
# Builds and publishes dist/ to the gh-pages branch. Usage: sh scripts/deploy.sh "message"
set -e
cd "$(dirname "$0")/.."
[ "$SKIP_BUILD" = 1 ] || npm run build
touch dist/.nojekyll
cp dist/index.html dist/404.html
D=$(mktemp -d)
cp -R dist/. "$D"
cd "$D"
git init -q -b gh-pages
git add -A
git -c user.name=TessLeighVerster -c user.email=60503416+TessLeighVerster@users.noreply.github.com commit -qm "${1:-Deploy}"
git push -qf https://github.com/TessLeighVerster/santa-live.git gh-pages
rm -rf "$D"
echo pushed
