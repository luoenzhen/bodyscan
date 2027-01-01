# Credits

## 3D body (`models/`, `textures/`), shared under CC BY-SA 4.0

- BodyParts3D - The Database Center for Life Science - CC-BY-SA 2.1 Japan
- Z-Anatomy - The open source atlas of anatomy - CC-BY-SA 4.0 - https://www.z-anatomy.com/
- Brain surface: "Brain for Blender", Anderson Winkler, CC BY-SA 3.0 - https://brainder.org/brain-for-blender
- Cranial Nerves and Foramina - University of Dundee, CAHID - CC BY 4.0
- glTF export of Z-Anatomy: https://github.com/nqwrc/3d-anatomy
- Skin surface: MakeHuman base mesh, CC0 - https://github.com/makehumancommunity/makehuman

Changes made: vessels and nerves reduced to centre lines and redrawn as tubes; vessels extended with rule-made fine branches (nerves are not); structures grouped, simplified and recoloured; muscle fibre directions and shading baked in; the MakeHuman mesh posed and fitted over the anatomy; skin painted from scratch; face shaped for Bodyscan.

Female body (`models/f/`): the skin is MakeHuman's female form (CC0) on the same mesh, posed and shaped for Bodyscan. The atlas describes a man; his bones, muscles, organs, vessels and nerves were warped smoothly to fit a lean female body and the lower pelvis was widened. The uterus, ovaries, uterine tubes, vagina and breast tissue were modelled for Bodyscan from the proportions in Gray's Anatomy. Acupoints were carried over point by point (tools/model/fem.py, fbuild.py, fexport.py, forgans.py, fpoints.py).

Attachments, nerves, sizes and other anatomical facts in js/data/gray-muscles.js and js/data/gray-body.js are reworded from Gray's Anatomy of the Human Body, 20th US edition (1918, public domain), read at https://theodora.com/anatomy/index.html and put into present-day terms. No text or plates from later editions are used.

Head: the sides of the skull and the soft tissue over them were brought in by 6 mm on every layer alike; the face shape was solved from measured proportions (tools/model/solve_face.py, warp_face.py).

Two Z-Anatomy parts carry non-commercial terms and are **not** used here: the inner ear (University of Dundee) and the kidney (lissiecowley). The kidneys in this model were made for Bodyscan.

## Software and fonts

- three.js, meshoptimizer - MIT
- Atkinson Hyperlegible Next (modified, renamed "Bodyscan Sans") and Noto Sans SC - SIL Open Font License 1.1

## Health information

Written from the NHS, American Heart Association 2025 guidelines, St John Ambulance Australia, healthdirect Australia, WHO, NICE, CDC and the National Health Commission of China. Each guide links to its sources.

Chinese medicine: point locations follow GB/T 12346-2021 and the WHO Western Pacific standard, placed on this model by bone-proportional measurement. The nine constitutions follow GB/T 46939-2025; the short question set is Bodyscan's own. Evidence and safety notes follow NCCIH (NIH) and the NHS.

Inspired by https://bodyguide.tech/. No text, code or models were taken from it.
