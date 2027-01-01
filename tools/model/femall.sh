# everything that depends on either body's shape, in order
cd /home/claude/build; rm -rf __pycache__; bash face.sh; python3 points.py | tail -1; python3 fbuild.py | grep -E "notch|eyes"; python3 skinmesh_f.py | grep -E "eye radius|^eyes|NIP|nipples"
python3 -c "
from PIL import Image
c=Image.open('raw/f/skin_col.png').convert('RGB'); m=Image.open('raw/f/skin_mat.png'); c.putalpha(m); c.save('/home/claude/bodyscan/textures/skin-f.webp',quality=88,alpha_quality=90,method=6)"
python3 fexport.py | tail -4; python3 fpoints.py; cat raw/eye.json raw/f/eye.json; echo ALLDONE
