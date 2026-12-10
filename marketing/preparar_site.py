# Copia para site/assets as telas (tema claro), fontes e marca usadas no site.
#   TEMA=claro node manual/capturar.js && python3 marketing/preparar_site.py
from pathlib import Path
import shutil
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
PRINTS = RAIZ / 'manual' / 'prints-claro'
DEST = RAIZ / 'site' / 'assets'
CEL = ['inicio', 'jornada-rapida', 'horas-form', 'horas-deslocamento', 'lancamentos', 'aprovar-cliente', 'faturas',
       'novo-servico', 'fat-sat-itens', 'aprovacao', 'cadastros']
PC = ['construcao', 'resumo-servico', 'relatorio-pdf', 'pecas', 'relatorios', 'encomendas', 'fat-sat']

for nome in CEL + PC:
    im = Image.open(PRINTS / f'{nome}.jpg').convert('RGB')
    largura = 640 if nome in CEL else 1600
    if im.width > largura:
        im = im.resize((largura, round(im.height * largura / im.width)), Image.LANCZOS)
    im.save(DEST / 'img' / f'{nome}.webp', 'WEBP', quality=84, method=6)

fontes = RAIZ / 'node_modules' / '@fontsource-variable'
shutil.copy(fontes / 'inter' / 'files' / 'inter-latin-wght-normal.woff2', DEST / 'fonts' / 'inter.woff2')
shutil.copy(fontes / 'sora' / 'files' / 'sora-latin-wght-normal.woff2', DEST / 'fonts' / 'sora.woff2')
shutil.copy(RAIZ / 'public' / 'brand' / 'zentro-mark.svg', DEST / 'zentro-mark.svg')
print('ok', sum(f.stat().st_size for f in DEST.rglob('*') if f.is_file()) // 1024, 'KB')
