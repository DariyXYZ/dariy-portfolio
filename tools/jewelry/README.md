# Как добавить украшение на /jewelry

1. В `build_glb.py` добавить строку в `PIECES`: файл .3dm и номера объектов (металл, камень).
2. `python build_glb.py имя`
3. `npx gltfpack -i имя.glb -o public/jewelry/models/имя.glb -cc -km -kn -vn 12 -vp 16` (тяжёлым сеткам ещё `-si 0.25`).
4. В `src/features/jewelry/data.ts` добавить изделие в `pieces` с полем `client`.

Новый заказчик: одна запись в `clients` там же. Список на первом экране и раздел «С кем работал» собираются сами.
Ссылка на конкретное изделие: `/jewelry/#имя`, на заказчика: `/jewelry/#copine`.
