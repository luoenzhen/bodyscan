// Attachments, nerve and action of every muscle on the 3D body. Facts from Gray's Anatomy of the Human Body, 20th edition (1918, public domain), reworded, with present-day names.
// One muscle per line:  title:model names | origin | insertion | nerve | action.  "en=zh" throughout; a title is only given when several model parts make one muscle.
const N = { fac: ['Facial nerve', '面神经'], man: ['Mandibular nerve', '下颌神经'], acc: ['Accessory nerve, C3 to C4', '副神经、C3 至 C4'], ans: ['Ansa cervicalis, C1 to C3', '颈袢，C1 至 C3'], hyp: ['C1, carried by the hypoglossal nerve', 'C1，随舌下神经走行'], myl: ['Nerve to mylohyoid', '下颌舌骨肌神经'], sub: ['Suboccipital nerve, C1', '枕下神经，C1'], pc: ['Back branches of the neck nerves', '颈神经后支'], pr: ['Back branches of the spinal nerves', '脊神经后支'], ac: ['Front branches of the neck nerves', '颈神经前支'],
  dsc: ['Dorsal scapular nerve, C5', '肩胛背神经，C5'], ic: ['Intercostal nerves', '肋间神经'], lic: ['Lower intercostal nerves', '下位肋间神经'], thd: ['Thoracodorsal nerve, C6 to C8', '胸背神经，C6 至 C8'], lss: ['Lower subscapular nerve, C5 to C6', '肩胛下神经下支，C5 至 C6'], sss: ['Upper and lower subscapular nerves, C5 to C6', '肩胛下神经，C5 至 C6'], ss: ['Suprascapular nerve, C5 to C6', '肩胛上神经，C5 至 C6'], ax: ['Axillary nerve, C5 to C6', '腋神经，C5 至 C6'], lt: ['Long thoracic nerve, C5 to C7', '胸长神经，C5 至 C7'], nsc: ['Nerve to subclavius, C5 to C6', '锁骨下肌神经，C5 至 C6'], pec: ['Medial and lateral pectoral nerves', '胸内侧、外侧神经'], mpc: ['Medial pectoral nerve, C8 to T1', '胸内侧神经，C8 至 T1'],
  msc: ['Musculocutaneous nerve', '肌皮神经'], rad: ['Radial nerve', '桡神经'], drd: ['Deep branch of the radial nerve', '桡神经深支'], med: ['Median nerve', '正中神经'], ain: ['Anterior interosseous nerve (median)', '骨间前神经（正中神经）'], uln: ['Ulnar nerve', '尺神经'], unm: ['Ulnar and median nerves', '尺神经和正中神经'], fem: ['Femoral nerve', '股神经'], obt: ['Obturator nerve', '闭孔神经'], obs: ['Obturator nerve, with a branch of the sciatic', '闭孔神经，另有坐骨神经分支'], sg: ['Superior gluteal nerve', '臀上神经'], ig: ['Inferior gluteal nerve', '臀下神经'], l23: ['L2 to L3', 'L2 至 L3'], s12: ['S1 to S2', 'S1 至 S2'], sac: ['Branches of the sacral plexus', '骶丛分支'], tib: ['Tibial nerve', '胫神经'], cfb: ['Common fibular nerve', '腓总神经'], dfb: ['Deep fibular nerve', '腓深神经'], sfb: ['Superficial fibular nerve', '腓浅神经'], mpl: ['Medial plantar nerve', '足底内侧神经'], lpl: ['Lateral plantar nerve', '足底外侧神经'], bpl: ['Medial and lateral plantar nerves', '足底内侧、外侧神经'], s4: ['S4, with the pudendal nerve', 'S4，以及阴部神经'], pud: ['Pudendal nerve', '阴部神经'], t12: ['T12', 'T12'], tl: ['T12 to L2', 'T12 至 L2'], obl: ['Lower intercostal and iliohypogastric nerves', '下位肋间神经和髂腹下神经'], dig: ['Front belly: nerve to mylohyoid. Back belly: facial nerve', '前腹：下颌舌骨肌神经；后腹：面神经'] };
const D = {
face: `
Frontalis muscle|Tendon sheet over the skull=颅顶的帽状腱膜|Skin of the eyebrows=眉部皮肤|fac|Raises the eyebrows and wrinkles the forehead=扬眉，使额头出现横纹
Occipitalis muscle|Back of the skull, above the nuchal line=枕骨上项线上方|Tendon sheet over the skull=帽状腱膜|fac|Draws the scalp back=向后牵拉头皮
Orbicularis oculi=眼轮匝肌:Orbital part of orbicularis oculi+Palpebral part of orbicularis oculi|Inner rim of the eye socket=眼眶内侧缘|Rings the eye and enters the lids=环绕眼周，进入眼睑|fac|Closes the eye: lids gently, whole ring tightly=闭眼：眼睑部轻闭，眶部用力紧闭
Corrugator supercilii|Inner end of the brow ridge=眉弓内侧端|Skin above the middle of the eyebrow=眉中部上方皮肤|fac|Draws the brows together in a frown=皱眉，把两眉拉近
Procerus muscle|Lower part of the nasal bone=鼻骨下部|Skin between the eyebrows=两眉之间的皮肤|fac|Pulls the inner brow down=把眉头往下拉
Nasalis muscle|Upper jaw beside the nose=鼻旁的上颌骨|Bridge and wing of the nose=鼻梁与鼻翼|fac|Narrows and widens the nostrils=收窄或张开鼻孔
Levator labii superioris|Lower rim of the eye socket=眶下缘|Upper lip=上唇|fac|Raises the upper lip=提起上唇
Levator nasolabialis|Upper jaw beside the nose=鼻旁的上颌骨|Nostril and upper lip=鼻翼和上唇|fac|Raises the lip and flares the nostril=提上唇，张鼻孔
Levator anguli oris|Hollow above the canine tooth=尖牙窝|Corner of the mouth=口角|fac|Lifts the corner of the mouth=上提口角
Zygomaticus major and minor=颧大肌和颧小肌:Zygomaticus major muscle+Zygomaticus minor muscle|Cheekbone=颧骨|Corner of the mouth and upper lip=口角和上唇|fac|Pulls the mouth up and back in a smile=把口角向上向后拉，形成微笑
Risorius muscle|Fascia over the masseter=咬肌表面筋膜|Skin at the corner of the mouth=口角皮肤|fac|Pulls the corner of the mouth straight back=把口角水平向后拉
Bucinator|Sides of both jaws at the molars=上下颌磨牙旁|Blends into the lips=融入口唇|fac|Presses the cheek on the teeth when chewing and blowing=咀嚼和吹气时把脸颊压向牙齿
Orbicularis oris muscle|Fibres of the muscles around the mouth=口周各肌的纤维|Skin and lining of the lips=口唇皮肤与黏膜|fac|Closes and purses the lips=闭唇、撅嘴
Depressor anguli oris|Lower edge of the jaw=下颌骨斜线|Corner of the mouth=口角|fac|Pulls the corner of the mouth down=下拉口角
Depressor labii inferioris|Lower edge of the jaw=下颌骨斜线|Lower lip=下唇|fac|Pulls the lower lip down and a little outward=把下唇向下、略向外拉
Mentalis muscle|Front of the jaw below the incisors=下切牙下方的下颌骨|Skin of the chin=颏部皮肤|fac|Pushes the lower lip up and wrinkles the chin=上推下唇，使下巴起皱
Epicranial aponeurosis|Frontalis in front=前方的额肌|Occipitalis behind=后方的枕肌||The tendon sheet under the scalp, not a muscle=头皮下的腱膜，不是肌肉
Temporoparietalis muscle|Fascia at the temple=颞部筋膜|Tendon sheet of the scalp=帽状腱膜|fac|Tightens the scalp at the side=绷紧头皮侧面
Depressor septi nasi|Upper jaw above the front teeth=上切牙上方的上颌骨|Partition of the nose=鼻中隔|fac|Draws the tip of the nose down=下拉鼻尖`,
jawmuscles: `
Temporalis muscle|Side of the skull, the temporal fossa=头颅侧面的颞窝|Coronoid process of the jaw=下颌骨冠突|man|Closes the jaw; its back part pulls it back=闭口；后部纤维把下颌向后拉
Masseter=咬肌:Superficial part of masseter+Deep part of masseter|Cheekbone arch=颧弓|Angle and side of the jaw=下颌角和下颌支|man|Closes the jaw with force=有力地闭口
Medial pterygoid muscle|Inner side of the pterygoid plate=翼突外侧板内面|Inside of the jaw angle=下颌角内面|man|Closes the jaw and helps push it forward=闭口，并帮助下颌前伸
Lateral pterygoid=翼外肌:Superior head of lateral pterygoid muscle+Inferior head of lateral pterygoid muscle|Sphenoid bone and outer side of the pterygoid plate=蝶骨大翼和翼突外侧板|Neck of the jaw joint and its disc=下颌颈和关节盘|man|Opens the mouth and pulls the jaw forward=张口，把下颌向前拉`,
throat: `
Digastric=二腹肌:Anterior belly of digastric muscle+Posterior belly of digastric muscle+Intermediate tendon of digastric muscle|Back belly: notch behind the ear. Front belly: inside of the chin=后腹：乳突切迹；前腹：下颌骨内面近中线|A shared tendon slung from the hyoid=两腹共用的腱，连于舌骨|dig|Lifts the hyoid in swallowing, or opens the mouth=吞咽时上提舌骨，或张口
Stylohyoid muscle|Styloid process of the skull=颞骨茎突|Hyoid bone=舌骨|fac|Lifts the hyoid and draws it back=上提舌骨并向后拉
Mylohyoid muscle|Inner line of the jaw=下颌骨内面的下颌舌骨肌线|Hyoid and a seam in the midline=舌骨和正中缝|myl|Forms the floor of the mouth and lifts the tongue=构成口腔底，托起舌头
Geniohyoid muscle|Inside of the chin=下颌骨颏棘|Front of the hyoid=舌骨体前面|hyp|Draws the hyoid up and forward=把舌骨向前上方拉`,
neck: `
Sternocleidomastoid muscle|Top of the breastbone and inner third of the collarbone=胸骨柄和锁骨内侧三分之一|Mastoid process behind the ear=耳后的乳突|acc|One side turns the face away and tilts the head; both bend the neck=单侧收缩使脸转向对侧、头侧倾；两侧同时屈颈
Levator scapulae|Side bumps of C1 to C4=C1 至 C4 横突|Upper inner edge of the shoulder blade=肩胛骨上角|dsc|Lifts the shoulder blade=上提肩胛骨
Splenius capitis muscle|Neck ligament and spines of C7 to T4=项韧带、C7 至 T4 棘突|Mastoid process and back of the skull=乳突和枕骨|pc|Extends the head and turns the face to its own side=仰头，并使脸转向同侧
Splenius colli muscle|Spines of T3 to T6=T3 至 T6 棘突|Side bumps of C1 to C3=C1 至 C3 横突|pc|Extends and turns the neck=伸颈并转颈
Longissimus capitis muscle|Upper chest and lower neck vertebrae=上位胸椎和下位颈椎|Mastoid process=乳突|pc|Extends the head and bends it sideways=仰头和侧屈
Semispinalis colli muscle|Side bumps of T1 to T6=T1 至 T6 横突|Spines of C2 to C5=C2 至 C5 棘突|pc|Extends the neck=伸颈
Scalenus anterior muscle|Side bumps of C3 to C6=C3 至 C6 横突|First rib=第 1 肋|ac|Bends the neck and lifts the first rib=侧屈颈部，上提第 1 肋
Scalenus medius muscle|Side bumps of C2 to C7=C2 至 C7 横突|First rib, behind the artery=第 1 肋，动脉后方|ac|Bends the neck and lifts the first rib=侧屈颈部，上提第 1 肋
Scalenus posterior muscle|Side bumps of C5 to C7=C5 至 C7 横突|Second rib=第 2 肋|ac|Bends the neck and lifts the second rib=侧屈颈部，上提第 2 肋
Longus colli muscle|Front of the upper chest and lower neck vertebrae=上位胸椎、下位颈椎前面|Front of C1 to C4=C1 至 C4 前面|ac|Bends the neck forward=屈颈
Longus capitis muscle|Side bumps of C3 to C6=C3 至 C6 横突|Underside of the skull=枕骨底部|ac|Nods the head forward=低头
Rectus posterior major capitis muscle|Spine of C2=C2 棘突|Back of the skull=枕骨下项线|sub|Tilts the head back and turns it to the same side=仰头并转向同侧
Rectus posterior minor capitis muscle|Back of C1=C1 后结节|Back of the skull=枕骨下项线|sub|Tilts the head back=仰头
Obliquus inferior capitis muscle|Spine of C2=C2 棘突|Side of C1=C1 横突|sub|Turns the head to the same side=使头转向同侧
Obliquus superior capitis muscle|Side of C1=C1 横突|Back of the skull=枕骨|sub|Tilts the head back and to its side=仰头并向同侧倾
Sternohyoid muscle|Back of the breastbone and inner collarbone=胸骨柄后面和锁骨内侧端|Hyoid bone=舌骨|ans|Pulls the hyoid down after swallowing=吞咽后把舌骨拉下来
Sternothyroid muscle|Back of the breastbone=胸骨柄后面|Thyroid cartilage=甲状软骨|ans|Pulls the voice box down=下拉喉部
Thyrohyoid muscle|Thyroid cartilage=甲状软骨|Hyoid bone=舌骨|hyp|Lifts the voice box towards the hyoid=把喉部拉向舌骨
Omohyoid muscle|Upper edge of the shoulder blade=肩胛骨上缘|Hyoid bone=舌骨|ans|Pulls the hyoid down and back=把舌骨向后下方拉
Iliocostalis colli muscle|Angles of ribs 3 to 6=第 3 至 6 肋肋角|Side bumps of C4 to C6=C4 至 C6 横突|pc|Extends the neck and bends it sideways=伸颈并侧屈
Longissimus colli muscle|Side bumps of T1 to T5=T1 至 T5 横突|Side bumps of C2 to C6=C2 至 C6 横突|pc|Extends the neck and bends it sideways=伸颈并侧屈
Spinalis=颈部棘肌:Spinalis colli muscle+Spinalis capitis muscle|Neck ligament and spine of C7=项韧带和 C7 棘突|Spine of C2 and back of the skull=C2 棘突和枕骨|pc|Extends the neck=伸颈
Multifidus colli muscle|Lower neck vertebrae=下位颈椎关节突|Spines one to four levels higher=向上 1 至 4 节的棘突|pc|Steadies the joints of the neck=稳定颈椎关节
Rectus anterior capitis muscle|Front of C1=C1 侧块前面|Skull, in front of the spinal opening=枕骨大孔前方|ac|Nods the head forward=低头
Rectus lateralis capitis muscle|Side of C1=C1 横突|Underside of the skull=枕骨颈静脉突|ac|Tilts the head to its own side=使头向同侧倾`,
traps: `
Descending part of trapezius muscle|Back of the skull and neck ligament=枕骨和项韧带|Outer third of the collarbone=锁骨外侧三分之一|acc|Lifts the shoulder and turns the shoulder blade=上提肩部，旋转肩胛骨
Transverse part of trapezius muscle|Spines of C7 to T3=C7 至 T3 棘突|Acromion and spine of the shoulder blade=肩峰和肩胛冈|acc|Pulls the shoulder blade back=把肩胛骨向后拉
Ascending part of trapezius muscle|Spines of T4 to T12=T4 至 T12 棘突|Inner end of the shoulder blade spine=肩胛冈内侧端|acc|Pulls the shoulder blade down and helps turn it=下拉并帮助旋转肩胛骨`,
midback: `
Rhomboid major muscle|Spines of T2 to T5=T2 至 T5 棘突|Inner edge of the shoulder blade=肩胛骨内侧缘|dsc|Draws the shoulder blade back and up=把肩胛骨向后上方拉
Rhomboid minor muscle|Neck ligament, spines of C7 and T1=项韧带、C7 和 T1 棘突|Inner edge at the root of the spine=肩胛冈根部内侧缘|dsc|Draws the shoulder blade back and up=把肩胛骨向后上方拉
Serratus posterior superior muscle|Neck ligament, spines of C7 to T3=项韧带、C7 至 T3 棘突|Ribs 2 to 5=第 2 至 5 肋|ic|Lifts the ribs in breathing in=吸气时上提肋骨`,
lats: `
Latissimus dorsi muscle|Spines of T7 to T12, back fascia, hip crest and lower ribs=T7 至 T12 棘突、胸腰筋膜、髂嵴和下位肋骨|Groove at the front of the upper arm bone=肱骨结节间沟|thd|Pulls the arm down, back and inward=把手臂向下、向后、向内拉
Teres major muscle|Lower corner of the shoulder blade=肩胛骨下角|Below the lesser tubercle of the humerus=肱骨小结节嵴|lss|Pulls the raised arm down and turns it in=把抬起的手臂拉下并内旋`,
lowerback: `
Iliocostalis=髂肋肌:Iliocostalis lumborum muscle+Iliocostalis thoracis muscle|Common tendon on the sacrum and hip crest; lower ribs=骶骨和髂嵴上的总腱，以及下位肋骨|Angles of the ribs above=上方各肋的肋角|pr|Straightens the back and bends it sideways=伸直脊柱并侧屈
Longissimus thoracis muscle|Common tendon on the sacrum; lumbar vertebrae=骶骨上的总腱和腰椎|Side bumps of the chest vertebrae and lower ribs=胸椎横突和下位肋骨|pr|Straightens the back=伸直脊柱
Spinalis thoracis muscle|Spines of T11 to L2=T11 至 L2 棘突|Spines of the upper chest vertebrae=上位胸椎棘突|pr|Straightens the upper back=伸直上背
Semispinalis thoracis muscle|Side bumps of T6 to T10=T6 至 T10 横突|Spines of C6 to T4=C6 至 T4 棘突|pr|Extends and turns the upper spine=伸展并旋转上段脊柱
Multifidus=多裂肌:Multifidus lumborum muscle+Multifidus thoracis muscle|Sacrum and side parts of each vertebra=骶骨和各椎骨侧部|Spines one to four levels higher=向上 1 至 4 节的棘突|pr|Steadies each joint of the spine=稳定每一节脊柱
Rotatores|Side bump of each chest vertebra=每节胸椎横突|The vertebra just above=紧邻的上一节椎骨|pr|Fine turning of the spine=脊柱的精细旋转
Quadratus lumborum muscle|Hip crest and iliolumbar ligament=髂嵴和髂腰韧带|Last rib and side bumps of L1 to L4=第 12 肋和 L1 至 L4 横突|tl|Bends the trunk sideways and fixes the last rib=侧屈躯干，固定第 12 肋
Serratus posterior inferior muscle|Spines of T11 to L2=T11 至 L2 棘突|Lower four ribs=下 4 根肋骨|ic|Draws the lower ribs down and back=把下位肋骨向后下方拉
Interspinales=棘间肌:Interspinales colli muscles+Interspinales thoracis muscles+Interspinales lumborum muscles|Spine of one vertebra=一节椎骨的棘突|Spine of the next=相邻椎骨的棘突|pr|Holds neighbouring vertebrae together=稳定相邻椎骨`,
chest: `
Clavicular head of pectoralis major muscle|Inner half of the collarbone=锁骨内侧半|Outer edge of the groove on the humerus=肱骨大结节嵴|pec|Lifts the arm forward and across=把手臂向前抬并内收
Sternocostal head of pectoralis major muscle|Breastbone and upper rib cartilages=胸骨和上位肋软骨|Outer edge of the groove on the humerus=肱骨大结节嵴|pec|Pulls the arm across the chest and turns it in=把手臂拉过胸前并内旋
Pectoralis major, abdominal part=胸大肌腹部:(Abdominal part of pectoralis major muscle)|Sheath of the abdominal muscles=腹直肌鞘|Outer edge of the groove on the humerus=肱骨大结节嵴|pec|Pulls the raised arm down=把抬起的手臂往下拉
Pectoralis minor muscle|Ribs 3 to 5=第 3 至 5 肋|Coracoid process of the shoulder blade=肩胛骨喙突|mpc|Draws the shoulder down and forward=把肩部向前下方拉`,
ribmuscles: `
Serratus anterior muscle|Outer side of the upper eight or nine ribs=上 8 至 9 根肋骨外面|Inner edge of the shoulder blade=肩胛骨内侧缘|lt|Pulls the shoulder blade forward and helps raise the arm=把肩胛骨向前拉，协助抬臂
External intercostal muscles|Lower edge of each rib=每根肋骨下缘|Upper edge of the rib below=下一根肋骨上缘|ic|Stiffens the spaces between the ribs in breathing=呼吸时绷紧肋间隙
Subclavius muscle|First rib and its cartilage=第 1 肋及其软骨|Underside of the collarbone=锁骨下面|nsc|Draws the collarbone down and steadies it=下拉并稳定锁骨`,
shoulders: `
Clavicular part of deltoid muscle|Outer third of the collarbone=锁骨外侧三分之一|Deltoid tuberosity, halfway down the humerus=肱骨中段的三角肌粗隆|ax|Draws the arm forward=把手臂向前抬
Acromial part of deltoid muscle|Acromion=肩峰|Deltoid tuberosity=三角肌粗隆|ax|Raises the arm sideways=把手臂向侧面抬起
Scapular spinal part of deltoid muscle|Spine of the shoulder blade=肩胛冈|Deltoid tuberosity=三角肌粗隆|ax|Draws the arm back=把手臂向后拉`,
rotator: `
Supraspinatus muscle|Hollow above the shoulder blade spine=冈上窝|Top of the greater tubercle=肱骨大结节上部|ss|Starts lifting the arm sideways=启动手臂外展
Infraspinatus muscle|Hollow below the shoulder blade spine=冈下窝|Middle of the greater tubercle=肱骨大结节中部|ss|Turns the arm outward=手臂外旋
Teres minor muscle|Outer edge of the shoulder blade=肩胛骨外侧缘|Bottom of the greater tubercle=肱骨大结节下部|ax|Turns the arm outward=手臂外旋
Subscapularis muscle|Front of the shoulder blade=肩胛骨前面的肩胛下窝|Lesser tubercle=肱骨小结节|sss|Turns the arm inward and guards the front of the joint=手臂内旋，并保护关节前方`,
biceps: `
Long head of biceps brachii|Just above the shoulder socket=肩胛骨盂上结节|Radial tuberosity below the elbow=桡骨粗隆|msc|Bends the elbow and turns the palm up=屈肘并使掌心向上
Short head of biceps brachii|Coracoid process=喙突|Radial tuberosity below the elbow=桡骨粗隆|msc|Bends the elbow and turns the palm up=屈肘并使掌心向上
Brachialis muscle|Lower half of the front of the humerus=肱骨前面下半部|Front of the ulna, at the coronoid process=尺骨冠突和尺骨粗隆|msc|Bends the elbow=屈肘
Coracobrachialis muscle|Coracoid process=喙突|Middle of the inner side of the humerus=肱骨内侧面中部|msc|Draws the arm forward and inward=把手臂向前、向内拉`,
triceps: `
Long head of triceps brachii|Just below the shoulder socket=肩胛骨盂下结节|Olecranon, the point of the elbow=尺骨鹰嘴|rad|Straightens the elbow and draws the arm back=伸肘，并把手臂向后拉
Lateral head of triceps brachii|Back of the humerus, above the radial groove=肱骨后面，桡神经沟上方|Olecranon=尺骨鹰嘴|rad|Straightens the elbow=伸肘
Medial head of triceps brachii|Back of the humerus, below the radial groove=肱骨后面，桡神经沟下方|Olecranon=尺骨鹰嘴|rad|Straightens the elbow=伸肘
Anconeus muscle|Outer bump of the elbow, at the back=肱骨外上髁后面|Olecranon and upper ulna=鹰嘴和尺骨上部|rad|Helps straighten the elbow=协助伸肘`,
forearms: `
Brachioradialis muscle|Outer ridge above the elbow=肱骨外上髁上嵴|Styloid process of the radius=桡骨茎突|rad|Bends the elbow, thumb side up=拇指朝上时屈肘
Extensor carpi radialis longus|Outer ridge above the elbow=肱骨外上髁上嵴|Base of the index hand bone=第 2 掌骨底|rad|Bends the wrist back and to the thumb side=伸腕并偏向拇指侧
Extensor carpi radialis brevis|Outer bump of the elbow=肱骨外上髁|Base of the middle hand bone=第 3 掌骨底|rad|Bends the wrist back=伸腕
Extensor digitorum|Outer bump of the elbow=肱骨外上髁|Backs of the four fingers=四指背面|drd|Straightens the fingers=伸直四指
Extensor digiti minimi|Common extensor tendon=伸肌总腱|Back of the little finger=小指背面|drd|Straightens the little finger=伸直小指
Extensor carpi ulnaris=尺侧腕伸肌:Humeral head of extensor carpi ulnaris+Ulnar head of extensor carpi ulnaris|Outer bump of the elbow and back of the ulna=肱骨外上髁和尺骨后缘|Base of the little-finger hand bone=第 5 掌骨底|drd|Bends the wrist back and to the little-finger side=伸腕并偏向小指侧
Supinator|Outer bump of the elbow and upper ulna=肱骨外上髁和尺骨上部|Upper third of the radius=桡骨上三分之一|drd|Turns the palm up=使掌心向上
Abductor pollicis longus|Back of the ulna and radius=尺骨和桡骨后面|Base of the thumb hand bone=第 1 掌骨底|drd|Draws the thumb away from the hand=使拇指外展
Extensor pollicis brevis|Back of the radius=桡骨后面|First bone of the thumb=拇指近节指骨|drd|Straightens the base of the thumb=伸直拇指根部
Extensor pollicis longus|Back of the ulna=尺骨后面|Last bone of the thumb=拇指远节指骨|drd|Straightens the tip of the thumb=伸直拇指末节
Extensor indicis|Back of the ulna=尺骨后面|Back of the index finger=食指背面|drd|Points the index finger=单独伸直食指
Pronator teres=旋前圆肌:Superficial head of pronator teres+Deep head of pronator teres|Inner bump of the elbow and coronoid process=肱骨内上髁和尺骨冠突|Middle of the outer radius=桡骨外侧面中部|med|Turns the palm down and helps bend the elbow=使掌心向下，协助屈肘
Flexor carpi radialis|Inner bump of the elbow=肱骨内上髁|Base of the index hand bone=第 2 掌骨底|med|Bends the wrist forward and to the thumb side=屈腕并偏向拇指侧
Palmaris longus muscle|Inner bump of the elbow=肱骨内上髁|Tough sheet of the palm=掌腱膜|med|Helps bend the wrist; missing in some people=协助屈腕；有些人天生没有
Flexor carpi ulnaris=尺侧腕屈肌:Humeral head of flexor carpi ulnaris+Ulnar head of flexor carpi ulnaris|Inner bump of the elbow and upper ulna=肱骨内上髁和尺骨上部|Pisiform, hamate and fifth hand bone=豌豆骨、钩骨和第 5 掌骨|uln|Bends the wrist forward and to the little-finger side=屈腕并偏向小指侧
Flexor digitorum superficialis=指浅屈肌:Humero-ulnar head of flexor digitorum superficialis+Radial head of flexor digitorum superficialis|Inner bump of the elbow, coronoid process and radius=肱骨内上髁、尺骨冠突和桡骨|Middle bones of the four fingers=四指中节指骨|med|Bends the middle finger joints=屈手指中间关节
Flexor digitorum profundus|Upper ulna and the membrane between the bones=尺骨上部和骨间膜|Tips of the four fingers=四指远节指骨|unm|Bends the fingertips=屈指尖
Flexor pollicis longus|Front of the radius=桡骨前面|Last bone of the thumb=拇指远节指骨|ain|Bends the tip of the thumb=屈拇指末节
Pronator quadratus|Lower front of the ulna=尺骨前面下部|Lower front of the radius=桡骨前面下部|ain|Turns the palm down=使掌心向下`,
handmuscles: `
Abductor pollicis brevis|Wrist band, scaphoid and trapezium=屈肌支持带、手舟骨和大多角骨|First bone of the thumb=拇指近节指骨|med|Lifts the thumb away from the palm=把拇指抬离掌面
Opponens pollicis muscle|Trapezium and wrist band=大多角骨和屈肌支持带|Edge of the thumb hand bone=第 1 掌骨外侧缘|med|Swings the thumb across to meet the fingers=使拇指与其他手指对捏
Flexor pollicis brevis=拇短屈肌:Superficial head of flexor pollicis brevis+Deep head of flexor pollicis brevis|Wrist band and trapezium=屈肌支持带和大多角骨|First bone of the thumb=拇指近节指骨|unm|Bends the base of the thumb=屈拇指根部
Adductor pollicis=拇收肌:Oblique head of adductor pollicis+Transverse head of adductor pollicis|Capitate, second and third hand bones=头状骨、第 2 和第 3 掌骨|First bone of the thumb=拇指近节指骨|uln|Pulls the thumb against the palm, as in a key grip=把拇指压向手掌，如捏钥匙
Abductor digiti minimi of hand|Pisiform bone=豌豆骨|First bone of the little finger=小指近节指骨|uln|Spreads the little finger=张开小指
Flexor digiti minimi of hand|Hook of the hamate=钩骨钩|First bone of the little finger=小指近节指骨|uln|Bends the little finger at the knuckle=在指根处屈小指
Opponens digiti minimi muscle of hand|Hook of the hamate=钩骨钩|Edge of the fifth hand bone=第 5 掌骨内侧缘|uln|Cups the palm=使手掌凹成杯状
Lumbrical muscles of hand|Tendons of the deep finger flexor=指深屈肌腱|Extensor sheet on the back of each finger=各指伸肌腱膜|unm|Bends the knuckles while straightening the fingers=屈指根同时伸直手指
Dorsal interossei muscles of hand|Facing sides of the hand bones=相邻掌骨的对面|First bones of the fingers=近节指骨|uln|Spreads the fingers=张开手指
Palmar interossei muscles|Hand bones of index, ring and little fingers=第 2、4、5 掌骨|First bone of the same finger=同指近节指骨|uln|Brings the fingers together=并拢手指
Palmar aponeurosis|Tendon of palmaris longus and wrist band=掌长肌腱和屈肌支持带|Bases of the four fingers=四指根部||A tough sheet that protects the palm, not a muscle=保护手掌的坚韧筋膜，不是肌肉
Dorsal fascia of hand|Wrist band on the back=腕背支持带|Backs of the fingers=手指背面||A thin sheet over the back of the hand, not a muscle=覆盖手背的薄筋膜，不是肌肉`,
abs: `
Rectus abdominis muscle|Pubic crest and symphysis=耻骨嵴和耻骨联合|Cartilages of ribs 5 to 7 and tip of the breastbone=第 5 至 7 肋软骨和剑突|lic|Bends the trunk forward and tightens the belly=使躯干前屈，收紧腹部
Pyramidalis muscle|Front of the pubic bone=耻骨前面|Midline, below the navel=脐下的腹白线|t12|Tightens the midline; absent in some people=绷紧腹白线；有些人没有
Linea alba|Tip of the breastbone=剑突|Pubic symphysis=耻骨联合||A tendon seam that joins the two sides, not a muscle=连接左右两侧的腱性接缝，不是肌肉`,
obliques: `
External abdominal oblique muscle|Outer side of the lower eight ribs=下 8 根肋骨外面|Hip crest, pubic tubercle and midline=髂嵴、耻骨结节和腹白线|lic|Turns the trunk to the other side and bends it=使躯干转向对侧并前屈
Internal abdominal oblique muscle|Groin ligament, hip crest and back fascia=腹股沟韧带、髂嵴和胸腰筋膜|Lower three ribs and midline=下 3 根肋骨和腹白线|obl|Turns the trunk to the same side and bends it=使躯干转向同侧并前屈
Transversus abdominis muscle|Groin ligament, hip crest, back fascia and lower six rib cartilages=腹股沟韧带、髂嵴、胸腰筋膜和下 6 根肋软骨|Midline and pubic crest=腹白线和耻骨嵴|obl|Draws the belly in, like a belt=像腰带一样把腹部向内收`,
glutes: `
Gluteus maximus muscle|Back of the hip bone, sacrum and tailbone=髂骨后部、骶骨和尾骨|Outer thigh band and back of the femur=髂胫束和股骨臀肌粗隆|ig|Drives the thigh back and holds you upright=伸髋，保持站直
Gluteus medius muscle|Outer side of the hip bone=髂骨外面|Outer side of the greater trochanter=大转子外侧|sg|Lifts the leg sideways and keeps the pelvis level=外展大腿，走路时保持骨盆水平
Gluteus minimus muscle|Outer side of the hip bone, deeper=髂骨外面深层|Front of the greater trochanter=大转子前缘|sg|Lifts the leg sideways and turns it in=外展并内旋大腿
Piriformis muscle|Front of the sacrum=骶骨前面|Top of the greater trochanter=大转子上缘|s12|Turns the thigh outward=大腿外旋
Obturator internus|Inner wall of the pelvis=骨盆内侧壁|Inner side of the greater trochanter=大转子内侧|sac|Turns the thigh outward=大腿外旋
Gemelli=上孖肌和下孖肌:Superior gemellus muscle+Inferior gemellus muscle|Spine and tuberosity of the ischium=坐骨棘和坐骨结节|Inner side of the greater trochanter=大转子内侧|sac|Turns the thigh outward=大腿外旋
Quadratus femoris muscle|Sitting bone=坐骨结节|Back of the femur, between the trochanters=股骨转子间嵴|sac|Turns the thigh outward=大腿外旋
Obturator externus|Outside of the pubis and ischium=耻骨和坐骨外面|Pit behind the greater trochanter=转子窝|obt|Turns the thigh outward=大腿外旋`,
hipflexors: `
Psoas major|Sides of the lumbar vertebrae=腰椎椎体侧面和横突|Lesser trochanter of the femur=股骨小转子|l23|Lifts the thigh; with the leg fixed, bends the lower back=抬大腿；腿固定时使腰部前屈
Iliacus muscle|Hollow on the inside of the hip bone=髂窝|Joins the psoas tendon to the lesser trochanter=与腰大肌腱合并，止于小转子|fem|Lifts the thigh=抬大腿
Sartorius muscle|Front point of the hip bone=髂前上棘|Upper inner shin=胫骨上端内侧|fem|Bends hip and knee and turns the thigh out, as when sitting cross-legged=屈髋屈膝并外旋，如盘腿坐
Tensor fasciae latae|Front of the hip crest=髂嵴前部|Outer thigh band=髂胫束|sg|Tightens the outer thigh band and lifts the thigh outward=绷紧髂胫束，外展大腿`,
itband: `
Iliotibial tract|Hip crest, tensor fasciae latae and gluteus maximus=髂嵴、阔筋膜张肌和臀大肌|Outer side of the upper shin=胫骨外侧髁||A thick strap of fascia that steadies the outer knee=一条厚筋膜带，稳定膝外侧`,
quads: `
Rectus femoris muscle|Hip bone, just above the socket=髂前下棘和髋臼上方|Kneecap, then the shin by the patellar ligament=髌骨，再经髌韧带到胫骨|fem|Straightens the knee and helps lift the thigh=伸膝，并协助抬大腿
Vastus lateralis muscle|Greater trochanter and back ridge of the femur=大转子和股骨粗线外侧唇|Outer edge of the kneecap=髌骨外侧缘|fem|Straightens the knee=伸膝
Vastus medialis muscle|Inner back ridge of the femur=股骨粗线内侧唇|Inner edge of the kneecap=髌骨内侧缘|fem|Straightens the knee and keeps the kneecap on track=伸膝，并让髌骨保持在轨道上
Vastus intermedius muscle|Front of the femur=股骨前面|Deep part of the quadriceps tendon=股四头肌腱深层|fem|Straightens the knee=伸膝`,
adductors: `
Pectineus muscle|Upper edge of the pubis=耻骨梳|Back of the upper femur=股骨耻骨肌线|fem|Draws the thigh in and helps lift it=内收大腿并协助抬腿
Adductor longus|Front of the pubis=耻骨前面|Middle of the back ridge of the femur=股骨粗线中部|obt|Draws the thigh in=内收大腿
Adductor brevis|Lower branch of the pubis=耻骨下支|Upper back ridge of the femur=股骨粗线上部|obt|Draws the thigh in=内收大腿
Adductor magnus=大收肌:Adductor magnus+(Adductor minimus)|Pubis, ischium and sitting bone=耻骨下支、坐骨支和坐骨结节|Whole back ridge of the femur and a bump above the inner knee=整条股骨粗线和收肌结节|obs|Draws the thigh in with power=有力地内收大腿
Gracilis muscle|Beside the pubic symphysis=耻骨联合旁|Upper inner shin=胫骨上端内侧|obt|Draws the thigh in and bends the knee=内收大腿并屈膝`,
hamstrings: `
Long head of biceps femoris|Sitting bone=坐骨结节|Head of the fibula=腓骨头|tib|Bends the knee and turns the shin out=屈膝并使小腿外旋
Short head of biceps femoris|Back ridge of the femur=股骨粗线|Head of the fibula=腓骨头|cfb|Bends the knee and turns the shin out=屈膝并使小腿外旋
Semitendinosus muscle|Sitting bone=坐骨结节|Upper inner shin=胫骨上端内侧|tib|Bends the knee and turns the shin in=屈膝并使小腿内旋
Semimembranosus muscle|Sitting bone=坐骨结节|Back of the inner shin condyle=胫骨内侧髁后面|tib|Bends the knee and turns the shin in=屈膝并使小腿内旋`,
calves: `
Medial head of gastrocnemius|Back of the inner femur condyle=股骨内侧髁后面|Heel, by the Achilles tendon=经跟腱止于跟骨|tib|Points the foot and helps bend the knee=踮脚，并协助屈膝
Lateral head of gastrocnemius|Back of the outer femur condyle=股骨外侧髁后面|Heel, by the Achilles tendon=经跟腱止于跟骨|tib|Points the foot and helps bend the knee=踮脚，并协助屈膝
Soleus muscle|Back of the fibula head and the tibia=腓骨头后面和胫骨比目鱼肌线|Heel, by the Achilles tendon=经跟腱止于跟骨|tib|Points the foot and keeps you from tipping forward when standing=踮脚，站立时防止身体前倾
Plantaris muscle|Above the outer femur condyle=股骨外上髁上方|Heel, beside the Achilles tendon=跟腱旁的跟骨|tib|A weak helper of the calf=小腿后侧的微弱助手
Popliteus muscle|Outer femur condyle=股骨外侧髁|Back of the upper tibia=胫骨后面上部|tib|Unlocks the straight knee=解开伸直锁定的膝盖
Tibialis posterior muscle|Tibia, fibula and the membrane between=胫骨、腓骨和骨间膜|Navicular and the bones around it=足舟骨及邻近各骨|tib|Turns the sole in and holds up the arch=使足内翻，撑住足弓
Flexor digitorum longus|Back of the tibia=胫骨后面|Tips of the four small toes=第 2 至 5 趾远节趾骨|tib|Bends the four small toes=屈四个小趾
Flexor hallucis longus|Lower two thirds of the fibula=腓骨后面下三分之二|Tip of the big toe=拇趾远节趾骨|tib|Pushes off with the big toe=走路时用拇趾蹬地
Calcaneal tendon|Gastrocnemius and soleus=腓肠肌和比目鱼肌|Heel bone=跟骨||The Achilles tendon, thickest and strongest in the body=即跟腱，全身最粗最强的肌腱`,
shins: `
Tibialis anterior muscle|Outer side of the upper tibia=胫骨外侧面上部|Inner side of the foot, at the first foot bone=内侧楔骨和第 1 跖骨底|dfb|Lifts the foot and turns the sole in=抬起足部并内翻
Extensor hallucis longus|Middle of the fibula=腓骨前面中部|Tip of the big toe=拇趾远节趾骨|dfb|Lifts the big toe=抬起拇趾
Extensor digitorum longus=趾长伸肌:Extensor digitorum longus+Tendon of extensor digitorum longus|Outer tibia condyle and fibula=胫骨外侧髁和腓骨|Backs of the four small toes=第 2 至 5 趾背面|dfb|Lifts the small toes and the foot=抬起四个小趾和足部
Fibularis tertius muscle|Lower front of the fibula=腓骨前面下部|Base of the fifth foot bone=第 5 跖骨底|dfb|Lifts the foot and turns the sole out=抬起足部并外翻
Fibularis longus muscle|Head and upper two thirds of the fibula=腓骨头和腓骨外侧上三分之二|Under the foot to the first foot bone=经足底到第 1 跖骨底|sfb|Turns the sole out and supports the arch=使足外翻，支撑足弓
Fibularis brevis muscle|Lower two thirds of the fibula=腓骨外侧下三分之二|Bump at the base of the fifth foot bone=第 5 跖骨粗隆|sfb|Turns the sole out=使足外翻`,
footmuscles: `
Extensor digitorum brevis|Top of the heel bone=跟骨上面|Tendons of toes 2 to 4=第 2 至 4 趾的伸肌腱|dfb|Lifts the toes=抬起脚趾
Extensor hallucis brevis|Top of the heel bone=跟骨上面|First bone of the big toe=拇趾近节趾骨|dfb|Lifts the big toe=抬起拇趾
Abductor hallucis|Inner side of the heel bone=跟骨结节内侧|First bone of the big toe=拇趾近节趾骨|mpl|Draws the big toe away from the others and holds the arch=使拇趾外展，支撑足弓
Flexor digitorum brevis|Heel bone and plantar fascia=跟骨结节和足底腱膜|Middle bones of toes 2 to 5=第 2 至 5 趾中节趾骨|mpl|Bends the small toes=屈四个小趾
Abductor digiti minimi of foot|Outer side of the heel bone=跟骨结节外侧|First bone of the little toe=小趾近节趾骨|lpl|Draws the little toe outward=使小趾外展
Quadratus plantae muscle|Two heads from the heel bone=跟骨两侧两个头|Tendon of the long toe flexor=趾长屈肌腱|lpl|Straightens the pull of the long toe flexor=校正趾长屈肌的拉力方向
Lumbrical muscles of foot|Tendons of the long toe flexor=趾长屈肌腱|Extensor sheets of toes 2 to 5=第 2 至 5 趾伸肌腱膜|bpl|Bends the toes at the ball of the foot=在前脚掌处屈趾
Flexor hallucis brevis=拇短屈肌（足）:Medial head of flexor hallucis brevis+Lateral head of flexor hallucis brevis|Cuboid and third cuneiform=骰骨和外侧楔骨|Both sides of the big toe base=拇趾根部两侧|mpl|Bends the big toe=屈拇趾
Adductor hallucis=拇收肌（足）:Oblique head of adductor hallucis+Transverse head of adductor hallucis|Foot bones 2 to 4 and the ligaments across the ball=第 2 至 4 跖骨和前脚掌横韧带|Outer side of the big toe base=拇趾根部外侧|lpl|Draws the big toe in and keeps the ball of the foot narrow=内收拇趾，收紧前脚掌
Flexor digiti minimi of foot|Base of the fifth foot bone=第 5 跖骨底|First bone of the little toe=小趾近节趾骨|lpl|Bends the little toe=屈小趾
Interossei of the foot=足骨间肌:Dorsal interossei muscles of foot+Plantar interossei muscles|Sides of the foot bones=跖骨侧面|First bones of the toes=近节趾骨|lpl|Spreads the toes and brings them together=张开和并拢脚趾
Plantar aponeurosis|Heel bone=跟骨结节|Bases of the toes=各趾根部||The plantar fascia: a strong band that ties the arch, not a muscle=即足底筋膜，拉住足弓的强韧带状组织，不是肌肉`,
pelvicfloor: `
Levator ani=肛提肌:Pubococcygeus muscle+Iliococcygeus muscle+Pubo-analis muscle|Back of the pubis, side wall of the pelvis and ischial spine=耻骨后面、骨盆侧壁和坐骨棘|Tailbone and the seam behind the anus=尾骨和肛尾缝|s4|Holds up the pelvic organs and closes the lower bowel=托住盆腔器官，收紧直肠下端
Coccygeus muscle|Ischial spine=坐骨棘|Side of the tailbone and sacrum=尾骨和骶骨侧缘|s4|Closes the back of the pelvic outlet=封闭骨盆出口后部
External anal sphincter|Tip of the tailbone=尾骨尖|Rings the anus=环绕肛门|pud|Keeps the anus closed=保持肛门关闭`,
};
const two = (s) => { const i = s.indexOf('='); return i < 0 ? [s, s] : [s.slice(0, i), s.slice(i + 1)]; };
export const ATTACH = Object.fromEntries(Object.entries(D).map(([g, t]) => [g, t.trim().split('\n').map((l) => { const [a, o, i, n, act] = l.split('|'), k = a.indexOf(':'), title = k > 0 ? two(a.slice(0, k)) : null; return { title, parts: a.slice(k + 1).split('+'), o: two(o), i: two(i), n: N[n] || null, act: two(act) }; })]));
