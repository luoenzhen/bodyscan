set -e
cd /home/claude/build; python3 skinmesh.py; python3 process.py | grep -E '^skin'; node pack.mjs | tail -1
python3 -c "
from PIL import Image
c=Image.open('raw/skin_col.png').convert('RGB'); m=Image.open('raw/skin_mat.png'); c.putalpha(m); c.save('/home/claude/bodyscan/textures/skin.webp',quality=88,alpha_quality=90,method=6)"
