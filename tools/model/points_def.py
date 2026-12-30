# All 362 meridian points: code | Chinese | pinyin | placement | English location | Chinese location.
# Empty location text is written from the placement rule. Distances are bone-proportional cun.
T='''
LU1|中府|Zhongfu|C 6 1|Outer chest, level with the first rib space, 6 cun from the midline|前胸，横平第1肋间隙，前正中线旁开6寸
LU2|云门|Yunmen|F 5.95 1.392|Outer chest, in the hollow below the collarbone, 6 cun from the midline|前胸，锁骨下窝凹陷中，前正中线旁开6寸
LU3|天府|Tianfu|U 6 45|Upper arm, 3 cun below the front armpit fold, outer edge of the biceps|臂前区，腋前纹头下3寸，肱二头肌桡侧缘
LU4|侠白|Xiabai|U 5 45|Upper arm, 4 cun below the front armpit fold, outer edge of the biceps|臂前区，腋前纹头下4寸，肱二头肌桡侧缘
LU5|尺泽|Chize|U 0 25|Elbow crease, in the hollow on the thumb side of the biceps tendon|肘横纹上，肱二头肌腱桡侧凹陷中
LU6|孔最|Kongzui|A 7 50|Forearm, 7 cun above the wrist crease, on the line from Chize to Taiyuan|前臂，腕掌侧远端横纹上7寸，尺泽与太渊连线上
LU7|列缺|Lieque|A 1.5 82|Thumb side of the forearm, 1.5 cun above the wrist crease|前臂桡侧，腕掌侧远端横纹上1.5寸
LU8|经渠|Jingqu|A 1 60|1 cun above the wrist crease, between the radius and the radial artery|腕掌侧远端横纹上1寸，桡骨茎突与桡动脉之间
LU9|太渊|Taiyuan|A 0.1 45|Thumb end of the wrist crease, where the radial pulse beats|腕前区，桡骨茎突与舟状骨之间，桡动脉搏动处
LU10|鱼际|Yuji|H 1 0.5 rp|Middle of the thumb's palm bone, where red and white skin meet|第1掌骨桡侧中点，赤白肉际处
LU11|少商|Shaoshang|H 1 2.6 rd|Thumb, just beside the outer corner of the nail|拇指末节桡侧，指甲根角旁0.1寸
LI1|商阳|Shangyang|H 2 3.6 rd|Index finger, beside the thumb-side corner of the nail|食指末节桡侧，指甲根角旁0.1寸
LI2|二间|Erjian|H 2 1.3 r|Index finger, hollow just beyond the knuckle, thumb side|第2掌指关节桡侧远端，赤白肉际处
LI3|三间|Sanjian|H 2 0.88 r|Hand, hollow just before the index knuckle, thumb side|第2掌指关节桡侧近端凹陷中
LI4|合谷|Hegu|H 2 0.5 rd|Back of the hand, beside the middle of the second hand bone, thumb side|手背，第2掌骨桡侧的中点处
LI5|阳溪|Yangxi|A 0 120|Back of the wrist, hollow between the two thumb tendons|腕背侧远端横纹桡侧，“鼻烟窝”凹陷中
LI6|偏历|Pianli|A 3 115||
LI7|温溜|Wenliu|A 5 112||
LI8|下廉|Xialian|A 8 108|Forearm, 4 cun below the elbow crease, on the line from Quchi to Yangxi|前臂，肘横纹下4寸，阳溪与曲池连线上
LI9|上廉|Shanglian|A 9 105|Forearm, 3 cun below the elbow crease, on the line from Quchi to Yangxi|前臂，肘横纹下3寸，阳溪与曲池连线上
LI10|手三里|Shousanli|A 10 100|Forearm, 2 cun below the elbow crease, on the line from Quchi to Yangxi|前臂，肘横纹下2寸，阳溪与曲池连线上
LI11|曲池|Quchi|U 0 85|Outer end of the elbow crease, midway between Chize and the bony point outside the elbow|肘区，尺泽与肱骨外上髁连线的中点处
LI12|肘髎|Zhouliao|U 1 115|Just above the bony point outside the elbow, front edge of the bone|肘区，肱骨外上髁上缘，髁上嵴的前缘
LI13|手五里|Shouwuli|U 3 80|Outer upper arm, 3 cun above the elbow crease|臂部，肘横纹上3寸，曲池与肩髃连线上
LI14|臂臑|Binao|U 7 85|Outer upper arm, 7 cun above Quchi, at the front edge of the deltoid|臂部，曲池上7寸，三角肌前缘处
LI15|肩髃|Jianyu|P .190 1.402 .004|Shoulder, front hollow that appears when the arm is raised sideways|肩部，肩峰外侧缘前端与肱骨大结节之间的凹陷中
LI16|巨骨|Jugu|P .140 1.445 -.030|Shoulder, hollow between the outer end of the collarbone and the shoulder blade spine|肩部，锁骨肩峰端与肩胛冈之间的凹陷中
LI17|天鼎|Tianding|P .047 1.446 .012|Neck, level with the cricoid cartilage, back edge of the big front neck muscle|颈部，横平环状软骨，胸锁乳突肌后缘
LI18|扶突|Futu|P .046 1.470 .016|Neck, level with the Adam's apple, between the two heads of the big front neck muscle|颈部，横平喉结，胸锁乳突肌前后缘中间
LI19|口禾髎|Kouheliao|P .009 1.534 .105|Below the outer edge of the nostril, level with the groove under the nose|面部，横平人中沟上1/3与下2/3交点，鼻孔外缘直下
LI20|迎香|Yingxiang|P .021 1.549 .090|Beside the middle of the nostril wing, in the smile fold|面部，鼻翼外缘中点旁，鼻唇沟中
ST1|承泣|Chengqi|P .031 1.584 .090|Directly below the pupil, between the eyeball and the lower rim of the socket|面部，眼球与眶下缘之间，瞳孔直下
ST2|四白|Sibai|P .031 1.574 .088|Directly below the pupil, in the small hollow of the cheekbone|面部，眶下孔处，瞳孔直下
ST3|巨髎|Juliao|P .031 1.549 .085|Below the pupil, level with the lower edge of the nostril|面部，横平鼻翼下缘，瞳孔直下
ST4|地仓|Dicang|P .035 1.523 .080|Just beside the corner of the mouth|面部，口角旁开0.4寸
ST5|大迎|Daying|P .052 1.503 .040|Front of the jaw angle, where the facial artery pulse is felt|面部，下颌角前方，咬肌附着部前缘，面动脉搏动处
ST6|颊车|Jiache|P .063 1.520 .018|One finger-width in front of and above the jaw angle; it bulges when you bite|面部，下颌角前上方一横指，咬紧牙时肌肉隆起处
ST7|下关|Xiaguan|P .069 1.572 .022|In front of the ear, hollow below the cheekbone arch; it closes when the mouth opens|面部，颧弓下缘中央与下颌切迹之间凹陷中
ST8|头维|Touwei|K 0.5 4.5|Corner of the forehead, 0.5 cun above the hairline, 4.5 cun from the midline|头部，额角发际直上0.5寸，头正中线旁开4.5寸
ST9|人迎|Renying|P .032 1.470 .036|Beside the Adam's apple, over the carotid pulse|颈部，横平喉结，胸锁乳突肌前缘，颈总动脉搏动处
ST10|水突|Shuitu|P .030 1.447 .038|Neck, level with the cricoid cartilage, front edge of the big neck muscle|颈部，横平环状软骨，胸锁乳突肌前缘
ST11|气舍|Qishe|P .030 1.424 .038|Upper edge of the inner collarbone, between the two muscle heads|锁骨胸骨端上缘，胸锁乳突肌两头之间的凹陷中
ST12|缺盆|Quepen|P .092 1.434 .010|Hollow above the middle of the collarbone, 4 cun from the midline|颈外侧，锁骨上大窝，锁骨上缘凹陷中，前正中线旁开4寸
ST13|气户|Qihu|F 4 1.392|Below the middle of the collarbone, 4 cun from the midline|胸部，锁骨下缘，前正中线旁开4寸
ST14|库房|Kufang|C 4 1||
ST15|屋翳|Wuyi|C 4 2||
ST16|膺窗|Yingchuang|C 4 3||
ST17|乳中|Ruzhong|N 0|Centre of the nipple. A landmark only: not needled or pressed|乳头中央，仅作定位标志，不针不灸
ST18|乳根|Rugen|C 4 5||
ST19|不容|Burong|B 2 6||
ST20|承满|Chengman|B 2 5||
ST21|梁门|Liangmen|B 2 4||
ST22|关门|Guanmen|B 2 3||
ST23|太乙|Taiyi|B 2 2||
ST24|滑肉门|Huaroumen|B 2 1||
ST25|天枢|Tianshu|B 2 0||
ST26|外陵|Wailing|B 2 -1||
ST27|大巨|Daju|B 2 -2||
ST28|水道|Shuidao|B 2 -3||
ST29|归来|Guilai|B 2 -4||
ST30|气冲|Qichong|B 2 -5|Groin, level with the upper edge of the pubic bone, 2 cun from the midline, over the pulse|腹股沟区，耻骨联合上缘，前正中线旁开2寸，动脉搏动处
ST31|髀关|Biguan|L .795 18|Top of the thigh, below the front point of the hip bone, in the hollow of three muscles|股前区，髂前上棘直下，股直肌、缝匠肌和阔筋膜张肌之间的凹陷中
ST32|伏兔|Futu|L .595 18|Front of the thigh, 6 cun above the kneecap|股前区，髌底上6寸，髂前上棘与髌底外侧端连线上
ST33|阴市|Yinshi|L .530 22|Front of the thigh, 3 cun above the kneecap|股前区，髌底上3寸，股直肌肌腱外侧缘
ST34|梁丘|Liangqiu|L .508 26|Front of the thigh, 2 cun above the outer edge of the kneecap|股前区，髌底上2寸，股外侧肌与股直肌肌腱外侧缘之间
ST35|犊鼻|Dubi|L .420 28|Knee, hollow on the outer side below the kneecap (outer knee eye)|膝前区，髌韧带外侧凹陷中（外膝眼）
ST36|足三里|Zusanli|L .355 32|Lower leg, 3 cun below the outer knee eye, one finger-width outside the shin bone|小腿外侧，犊鼻下3寸，胫骨前嵴外一横指
ST37|上巨虚|Shangjuxu|L .293 32|Lower leg, 6 cun below the outer knee eye|小腿外侧，犊鼻下6寸，犊鼻与解溪连线上
ST38|条口|Tiaokou|L .251 32|Lower leg, 8 cun below the outer knee eye, halfway down the shin|小腿外侧，犊鼻下8寸，犊鼻与解溪连线上
ST39|下巨虚|Xiajuxu|L .230 32|Lower leg, 9 cun below the outer knee eye|小腿外侧，犊鼻下9寸，犊鼻与解溪连线上
ST40|丰隆|Fenglong|L .251 56|Outer lower leg, 8 cun above the ankle bone, two finger-widths outside the shin|小腿外侧，外踝尖上8寸，胫骨前肌外缘
ST41|解溪|Jiexi|P .078 .092 -.004|Front of the ankle, middle of the crease between two tendons|踝区，踝关节前面中央凹陷中，两肌腱之间
ST42|冲阳|Chongyang|P .088 .070 .028|Highest part of the top of the foot, over the pulse|足背最高处，足背动脉搏动处
ST43|陷谷|Xiangu|P .103 .045 .064|Top of the foot, hollow between the second and third foot bones|足背，第2、3跖骨间，第2跖趾关节近端凹陷中
ST44|内庭|Neiting|P .112 .024 .096|Top of the foot, at the web between the second and third toes|足背，第2、3趾间，趾蹼缘后方赤白肉际处
ST45|厉兑|Lidui|P .109 .018 .137|Second toe, beside the outer corner of the nail|第2趾末节外侧，趾甲根角旁0.1寸
SP1|隐白|Yinbai|P .076 .017 .133|Big toe, beside the inner corner of the nail|大趾末节内侧，趾甲根角旁0.1寸
SP2|大都|Dadu|P .062 .016 .098|Inner edge of the big toe, just beyond the ball joint|第1跖趾关节内侧远端，赤白肉际处
SP3|太白|Taibai|P .052 .018 .070|Inner edge of the foot, just behind the ball joint|第1跖趾关节内侧近端，赤白肉际处
SP4|公孙|Gongsun|P .049 .026 .034|Inner edge of the foot, below the base of the first foot bone|第1跖骨底的前下缘，赤白肉际处
SP5|商丘|Shangqiu|P .052 .062 -.012|Inner ankle, hollow in front of and below the ankle bone|内踝前下方，舟骨粗隆与内踝尖连线中点凹陷中
SP6|三阴交|Sanyinjiao|L .149 252|Inner lower leg, 3 cun above the ankle bone, behind the shin bone|小腿内侧，内踝尖上3寸，胫骨内侧缘后际
SP7|漏谷|Lougu|L .217 256|Inner lower leg, 6 cun above the ankle bone, behind the shin bone|小腿内侧，内踝尖上6寸，胫骨内侧缘后际
SP8|地机|Diji|L .316 262|Inner lower leg, 3 cun below Yinlingquan, behind the shin bone|小腿内侧，阴陵泉下3寸，胫骨内侧缘后际
SP9|阴陵泉|Yinlingquan|L .383 270|Inner lower leg, hollow under the top of the shin bone|小腿内侧，胫骨内侧髁下缘与胫骨内侧缘之间的凹陷中
SP10|血海|Xuehai|L .508 318|Front inner thigh, 2 cun above the kneecap, on the muscle bulge|股前区，髌底内侧端上2寸，股内侧肌隆起处
SP11|箕门|Jimen|L .634 305|Inner thigh, two thirds of the way from the knee to the groin|股前区，髌底内侧端与冲门连线上1/3与下2/3交点
SP12|冲门|Chongmen|F 3.5 .855|Groin crease, just outside the femoral pulse|腹股沟区，腹股沟斜纹中，股动脉搏动处的外侧
SP13|府舍|Fushe|B 4 -4.3||
SP14|腹结|Fujie|B 4 -1.3||
SP15|大横|Daheng|B 4 0||
SP16|腹哀|Fuai|B 4 3||
SP17|食窦|Shidou|C 6 5||
SP18|天溪|Tianxi|C 6 4||
SP19|胸乡|Xiongxiang|C 6 3||
SP20|周荣|Zhourong|C 6 2||
SP21|大包|Dabao|P .175 1.215 -.015|Side of the chest, sixth rib space, on the mid-armpit line|胸外侧区，第6肋间隙，腋中线上
HT1|极泉|Jiquan|P .150 1.318 -.012|Centre of the armpit, over the pulse|腋窝中央，腋动脉搏动处
HT2|青灵|Qingling|U 3 295|Inner upper arm, 3 cun above the elbow crease, in the groove beside the biceps|臂前区，肘横纹上3寸，肱二头肌内侧沟中
HT3|少海|Shaohai|U 0 298|Inner end of the elbow crease|肘前区，横平肘横纹，肱骨内上髁前缘
HT4|灵道|Lingdao|A 1.5 312||
HT5|通里|Tongli|A 1 311||
HT6|阴郄|Yinxi|A 0.5 310||
HT7|神门|Shenmen|A 0.05 308|Little-finger end of the wrist crease, thumb side of the tendon|腕前区，腕掌侧远端横纹尺侧端，尺侧腕屈肌腱的桡侧缘
HT8|少府|Shaofu|M 4 5 0.82 p|Palm, between the fourth and fifth hand bones, where the little fingertip lands in a fist|手掌，横平第5掌指关节近端，第4、5掌骨之间
HT9|少冲|Shaochong|H 5 3.6 rd|Little finger, beside the thumb-side corner of the nail|小指末节桡侧，指甲根角旁0.1寸
SI1|少泽|Shaoze|H 5 3.6 ud|Little finger, beside the outer corner of the nail|小指末节尺侧，指甲根角旁0.1寸
SI2|前谷|Qiangu|H 5 1.3 u|Little finger, just beyond the knuckle, outer edge|第5掌指关节尺侧远端赤白肉际凹陷中
SI3|后溪|Houxi|H 5 0.86 u|Outer edge of the hand, just behind the little-finger knuckle|第5掌指关节尺侧近端赤白肉际凹陷中
SI4|腕骨|Wangu|H 5 0.08 u|Outer edge of the hand, hollow between the hand bone and the wrist|腕区，第5掌骨底与三角骨之间的赤白肉际凹陷中
SI5|阳谷|Yanggu|A 0 245|Outer wrist, hollow beside the end of the ulna|腕后区，尺骨茎突与三角骨之间的凹陷中
SI6|养老|Yanglao|A 1 215|Back of the forearm, 1 cun above the wrist, thumb side of the ulna's head|前臂后区，腕背横纹上1寸，尺骨头桡侧凹陷中
SI7|支正|Zhizheng|A 5 235|Little-finger edge of the forearm, 5 cun above the wrist|前臂后区，腕背侧远端横纹上5寸，尺骨尺侧与尺侧腕屈肌之间
SI8|小海|Xiaohai|U 0 232|Back of the elbow, groove beside the elbow tip (the "funny bone")|肘后区，尺骨鹰嘴与肱骨内上髁之间凹陷中
SI9|肩贞|Jianzhen|R .150 1.300|Back of the shoulder, 1 cun above the rear armpit fold|肩胛区，腋后纹头直上1寸
SI10|臑俞|Naoshu|R .150 1.375|Back of the shoulder, above the rear armpit fold, below the shoulder blade spine|肩胛区，腋后纹头直上，肩胛冈下缘凹陷中
SI11|天宗|Tianzong|R .112 1.335|Shoulder blade, in the hollow a third of the way down from its spine|肩胛区，肩胛冈中点与肩胛骨下角连线上1/3与下2/3交点凹陷中
SI12|秉风|Bingfeng|R .115 1.418|Above the middle of the shoulder blade spine|肩胛区，肩胛冈中点上方冈上窝中
SI13|曲垣|Quyuan|R .080 1.405|Inner end of the hollow above the shoulder blade spine|肩胛区，肩胛冈内侧端上缘凹陷中
SI14|肩外俞|Jianwaishu|V 3 T1||
SI15|肩中俞|Jianzhongshu|V 2 C7||
SI16|天窗|Tianchuang|P .050 1.470 .004|Neck, level with the Adam's apple, back edge of the big neck muscle|颈部，横平喉结，胸锁乳突肌的后缘
SI17|天容|Tianrong|P .057 1.520 .000|Neck, behind the jaw angle, front edge of the big neck muscle|颈部，下颌角后方，胸锁乳突肌的前缘凹陷中
SI18|颧髎|Quanliao|P .045 1.557 .070|Below the cheekbone, straight down from the outer corner of the eye|面部，颧骨下缘，目外眦直下的凹陷中
SI19|听宫|Tinggong|P .073 1.578 .002|In front of the ear flap; a hollow appears when the mouth opens|面部，耳屏正中与下颌骨髁突之间的凹陷中
BL1|睛明|Jingming|P .015 1.597 .088|Hollow just above the inner corner of the eye|面部，目内眦内上方眶内侧壁凹陷中
BL2|攒竹|Cuanzhu|P .016 1.612 .095|Inner end of the eyebrow|面部，眉头凹陷中
BL3|眉冲|Meichong|K 0.5 0.6|Above the inner end of the eyebrow, 0.5 cun inside the hairline|头部，额切迹直上入发际0.5寸
BL4|曲差|Quchai|K 0.5 1.5||
BL5|五处|Wuchu|K 1 1.5||
BL6|承光|Chengguang|K 2.5 1.5||
BL7|通天|Tongtian|K 4 1.5||
BL8|络却|Luoque|K 5.5 1.5||
BL9|玉枕|Yuzhen|K 9.5 1.3|Back of the head, level with the top of the occipital bump, 1.3 cun from the midline|头部，横平枕外隆凸上缘，后发际正中旁开1.3寸
BL10|天柱|Tianzhu|K 11.7 1.3|Back of the neck, outer edge of the trapezius, just inside the hairline|颈后区，横平第2颈椎棘突上际，斜方肌外缘凹陷中
BL11|大杼|Dazhu|V 1.5 T1||
BL12|风门|Fengmen|V 1.5 T2||
BL13|肺俞|Feishu|V 1.5 T3||
BL14|厥阴俞|Jueyinshu|V 1.5 T4||
BL15|心俞|Xinshu|V 1.5 T5||
BL16|督俞|Dushu|V 1.5 T6||
BL17|膈俞|Geshu|V 1.5 T7||
BL18|肝俞|Ganshu|V 1.5 T9||
BL19|胆俞|Danshu|V 1.5 T10||
BL20|脾俞|Pishu|V 1.5 T11||
BL21|胃俞|Weishu|V 1.5 T12||
BL22|三焦俞|Sanjiaoshu|V 1.5 L1||
BL23|肾俞|Shenshu|V 1.5 L2||
BL24|气海俞|Qihaishu|V 1.5 L3||
BL25|大肠俞|Dachangshu|V 1.5 L4||
BL26|关元俞|Guanyuanshu|V 1.5 L5||
BL27|小肠俞|Xiaochangshu|V 1.5 S1||
BL28|膀胱俞|Pangguangshu|V 1.5 S2||
BL29|中膂俞|Zhonglushu|V 1.5 S3||
BL30|白环俞|Baihuanshu|V 1.5 S4||
BL31|上髎|Shangliao|V 0.95 S1|Sacrum, over the first sacral opening|骶区，正对第1骶后孔中
BL32|次髎|Ciliao|V 0.85 S2|Sacrum, over the second sacral opening|骶区，正对第2骶后孔中
BL33|中髎|Zhongliao|V 0.75 S3|Sacrum, over the third sacral opening|骶区，正对第3骶后孔中
BL34|下髎|Xialiao|V 0.65 S4|Sacrum, over the fourth sacral opening|骶区，正对第4骶后孔中
BL35|会阳|Huiyang|R .014 .850|Beside the tip of the tailbone, 0.5 cun from the midline|骶区，尾骨端旁开0.5寸
BL36|承扶|Chengfu|L .785 180|Back of the thigh, middle of the crease under the buttock|股后区，臀沟的中点
BL37|殷门|Yinmen|L .633 180|Back of the thigh, 6 cun below the buttock crease|股后区，臀沟下6寸，股二头肌与半腱肌之间
BL38|浮郄|Fuxi|L .460 155|Back of the knee, 1 cun above the crease, inner edge of the outer hamstring tendon|膝后区，腘横纹上1寸，股二头肌腱的内侧缘
BL39|委阳|Weiyang|L .437 152|Outer end of the crease behind the knee|膝部，腘横纹上，股二头肌腱的内侧缘
BL40|委中|Weizhong|L .435 180|Middle of the crease behind the knee|膝后区，腘横纹中点
BL41|附分|Fufen|V 3 T2||
BL42|魄户|Pohu|V 3 T3||
BL43|膏肓|Gaohuang|V 3 T4||
BL44|神堂|Shentang|V 3 T5||
BL45|譩譆|Yixi|V 3 T6||
BL46|膈关|Geguan|V 3 T7||
BL47|魂门|Hunmen|V 3 T9||
BL48|阳纲|Yanggang|V 3 T10||
BL49|意舍|Yishe|V 3 T11||
BL50|胃仓|Weicang|V 3 T12||
BL51|肓门|Huangmen|V 3 L1||
BL52|志室|Zhishi|V 3 L2||
BL53|胞肓|Baohuang|V 3 S2||
BL54|秩边|Zhibian|V 3 S4||
BL55|合阳|Heyang|L .388 180||
BL56|承筋|Chengjin|L .322 180||
BL57|承山|Chengshan|L .258 180|Back of the calf, where the muscle bellies meet the tendon in a tented hollow|小腿后区，腓肠肌两肌腹与肌腱交角处
BL58|飞扬|Feiyang|L .222 152|Outer back of the calf, 7 cun above Kunlun|小腿后区，昆仑直上7寸，腓肠肌外下缘与跟腱移行处
BL59|跗阳|Fuyang|L .136 142|Outer back of the lower leg, 3 cun above Kunlun|小腿后区，昆仑直上3寸，腓骨与跟腱之间
BL60|昆仑|Kunlun|P .102 .072 -.064|Hollow between the outer ankle bone and the Achilles tendon|踝区，外踝尖与跟腱之间的凹陷中
BL61|仆参|Pucan|P .100 .036 -.074|Outer heel, straight below Kunlun|跟区，昆仑直下，跟骨外侧，赤白肉际处
BL62|申脉|Shenmai|P .116 .048 -.044|Hollow just below the outer ankle bone|踝区，外踝尖直下，外踝下缘与跟骨之间凹陷中
BL63|金门|Jinmen|P .118 .032 -.020|Outer foot, straight below the front edge of the outer ankle bone|足背，外踝前缘直下，第5跖骨粗隆后方，骰骨下缘凹陷中
BL64|京骨|Jinggu|P .128 .020 .008|Outer foot, below the bump of the fifth foot bone|跖区，第5跖骨粗隆前下方，赤白肉际处
BL65|束骨|Shugu|P .147 .014 .052|Outer foot, just behind the little-toe joint|跖区，第5跖趾关节的近端，赤白肉际处
BL66|足通谷|Zutonggu|P .150 .012 .076|Outer foot, just beyond the little-toe joint|足趾，第5跖趾关节的远端，赤白肉际处
BL67|至阴|Zhiyin|P .153 .014 .104|Little toe, beside the outer corner of the nail|小趾末节外侧，趾甲根角旁0.1寸
KI1|涌泉|Yongquan|P .094 -.004 .052|Sole, hollow that appears when the toes curl, a third of the way back|足底，屈足卷趾时足心最凹陷中
KI2|然谷|Rangu|P .048 .036 .008|Inner foot, below the navicular bump|足内侧，足舟骨粗隆下方，赤白肉际处
KI3|太溪|Taixi|P .054 .076 -.062|Hollow between the inner ankle bone and the Achilles tendon|踝区，内踝尖与跟腱之间的凹陷中
KI4|大钟|Dazhong|P .058 .060 -.074|Inner heel, below and behind the ankle bone, front edge of the Achilles tendon|跟区，内踝后下方，跟骨上缘，跟腱附着部前缘凹陷中
KI5|水泉|Shuiquan|P .052 .050 -.064|Inner heel, 1 cun below Taixi|跟区，太溪直下1寸，跟骨结节内侧凹陷中
KI6|照海|Zhaohai|P .045 .056 -.036|Hollow 1 cun below the inner ankle bone|踝区，内踝尖下1寸，内踝下缘边际凹陷中
KI7|复溜|Fuliu|L .122 222|Inner lower leg, 2 cun above the ankle bone, front edge of the Achilles tendon|小腿内侧，内踝尖上2寸，跟腱的前缘
KI8|交信|Jiaoxin|L .122 243|Inner lower leg, 2 cun above the ankle bone, behind the shin bone|小腿内侧，内踝尖上2寸，胫骨内侧缘后际凹陷中
KI9|筑宾|Zhubin|L .192 222|Inner calf, 5 cun above the ankle bone|小腿内侧，太溪直上5寸，比目鱼肌与跟腱之间
KI10|阴谷|Yingu|L .436 215|Inner end of the crease behind the knee|膝后区，腘横纹上，半腱肌腱外侧缘
KI11|横骨|Henggu|B 0.5 -5||
KI12|大赫|Dahe|B 0.5 -4||
KI13|气穴|Qixue|B 0.5 -3||
KI14|四满|Siman|B 0.5 -2||
KI15|中注|Zhongzhu|B 0.5 -1||
KI16|肓俞|Huangshu|B 0.5 0||
KI17|商曲|Shangqu|B 0.5 2||
KI18|石关|Shiguan|B 0.5 3||
KI19|阴都|Yindu|B 0.5 4||
KI20|腹通谷|Futonggu|B 0.5 5||
KI21|幽门|Youmen|B 0.5 6||
KI22|步廊|Bulang|C 2 5||
KI23|神封|Shenfeng|C 2 4||
KI24|灵墟|Lingxu|C 2 3||
KI25|神藏|Shencang|C 2 2||
KI26|彧中|Yuzhong|C 2 1||
KI27|俞府|Shufu|F 2 1.392|Below the inner end of the collarbone, 2 cun from the midline|胸部，锁骨下缘，前正中线旁开2寸
PC1|天池|Tianchi|C 5 4||
PC2|天泉|Tianquan|U 7 350|Front of the upper arm, 2 cun below the armpit fold, between the biceps heads|臂前区，腋前纹头下2寸，肱二头肌的长、短头之间
PC3|曲泽|Quze|U 0 340|Elbow crease, on the little-finger side of the biceps tendon|肘前区，肘横纹上，肱二头肌腱的尺侧缘凹陷中
PC4|郄门|Ximen|A 5 0||
PC5|间使|Jianshi|A 3 0||
PC6|内关|Neiguan|A 2 0||
PC7|大陵|Daling|A 0.05 0|Middle of the wrist crease, between the two tendons|腕前区，腕掌侧远端横纹中，掌长肌腱与桡侧腕屈肌腱之间
PC8|劳宫|Laogong|M 2 3 0.8 p|Palm, between the second and third hand bones, where the middle fingertip lands in a fist|掌区，横平第3掌指关节近端，第2、3掌骨之间偏于第3掌骨
PC9|中冲|Zhongchong|H 3 3.95 t|Tip of the middle finger|手指，中指末端最高点
TE1|关冲|Guanchong|H 4 3.6 ud|Ring finger, beside the little-finger corner of the nail|环指末节尺侧，指甲根角旁0.1寸
TE2|液门|Yemen|M 4 5 1.12 d|Back of the hand, at the web between the ring and little fingers|手背，第4、5指间，指蹼缘上方赤白肉际凹陷中
TE3|中渚|Zhongzhu|M 4 5 0.8 d|Back of the hand, hollow between the fourth and fifth hand bones|手背，第4、5掌骨间，第4掌指关节近端凹陷中
TE4|阳池|Yangchi|A 0 195|Middle of the back of the wrist crease, beside the finger tendons|腕后区，腕背侧远端横纹上，指伸肌腱的尺侧缘凹陷中
TE5|外关|Waiguan|A 2 182||
TE6|支沟|Zhigou|A 3 182||
TE7|会宗|Huizong|A 3 205|Back of the forearm, 3 cun above the wrist, beside the ulna|前臂后区，腕背侧远端横纹上3寸，尺骨的桡侧缘
TE8|三阳络|Sanyangluo|A 4 182||
TE9|四渎|Sidu|A 7 182||
TE10|天井|Tianjing|U 1 180|Hollow 1 cun above the tip of the elbow|肘后区，肘尖上1寸凹陷中
TE11|清冷渊|Qinglengyuan|U 2 178|Back of the upper arm, 2 cun above the tip of the elbow|臂后区，肘尖与肩峰角连线上，肘尖上2寸
TE12|消泺|Xiaoluo|U 5 172|Back of the upper arm, 5 cun above the tip of the elbow|臂后区，肘尖与肩峰角连线上，肘尖上5寸
TE13|臑会|Naohui|U 8 150|Back of the upper arm, 3 cun below the shoulder point, behind the deltoid|臂后区，肩峰角下3寸，三角肌的后下缘
TE14|肩髎|Jianliao|P .186 1.402 -.050|Shoulder, rear hollow that appears when the arm is raised sideways|三角肌区，肩峰角与肱骨大结节两骨间凹陷中
TE15|天髎|Tianliao|R .100 1.425|Above the inner corner of the shoulder blade, 1 cun below Jianjing|肩胛区，肩胛骨上角骨际凹陷中
TE16|天牖|Tianyou|P .055 1.505 -.022|Neck, level with the jaw angle, back edge of the big neck muscle|颈部，横平下颌角，胸锁乳突肌的后缘凹陷中
TE17|翳风|Yifeng|P .066 1.553 -.024|Hollow behind the ear lobe|颈部，耳垂后方，乳突下端前方凹陷中
TE18|瘈脉|Chimai|P .068 1.566 -.036|Behind the ear, on the bony bump, a third of the way up the ear root|头部，乳突中央，角孙与翳风沿耳轮弧形连线的下1/3处
TE19|颅息|Luxi|P .076 1.584 -.038|Behind the ear, two thirds of the way up the ear root|头部，角孙与翳风沿耳轮弧形连线的上1/3处
TE20|角孙|Jiaosun|P .083 1.607 -.018|Head, directly above the tip of the ear|头部，耳尖正对发际处
TE21|耳门|Ermen|P .074 1.588 .003|In front of the ear, just above the ear flap|耳区，耳屏上切迹与下颌骨髁突之间的凹陷中
TE22|耳和髎|Erheliao|P .075 1.597 .012|In front of the top of the ear root, behind the sideburn, over the pulse|头部，鬓发后缘，耳郭根的前方，颞浅动脉的后缘
TE23|丝竹空|Sizhukong|P .053 1.613 .062|Hollow at the outer end of the eyebrow|面部，眉梢凹陷中
GB1|瞳子髎|Tongziliao|P .053 1.594 .062|Hollow just outside the outer corner of the eye|面部，目外眦外侧0.5寸凹陷中
GB2|听会|Tinghui|P .070 1.567 .003|In front of the ear, just below the ear flap; opens when the mouth opens|面部，耳屏间切迹与下颌骨髁突之间的凹陷中
GB3|上关|Shangguan|P .070 1.590 .026|Above the middle of the cheekbone arch|面部，颧弓上缘中央凹陷中
GB4|颔厌|Hanyan|P .074 1.650 .042|Temple, a quarter of the way from Touwei to Qubin|头部，头维至曲鬓弧形连线的上1/4与下3/4交点处
GB5|悬颅|Xuanlu|P .077 1.638 .034|Temple, halfway from Touwei to Qubin|头部，头维至曲鬓弧形连线的中点处
GB6|悬厘|Xuanli|P .079 1.624 .026|Temple, three quarters of the way from Touwei to Qubin|头部，头维至曲鬓弧形连线的上3/4与下1/4交点处
GB7|曲鬓|Qubin|P .080 1.610 .012|Temple, in front of the ear, level with the ear tip|头部，耳前鬓角发际后缘与耳尖水平线的交点处
GB8|率谷|Shuaigu|P .086 1.642 -.018|1.5 cun directly above the tip of the ear|头部，耳尖直上入发际1.5寸
GB9|天冲|Tianchong|P .085 1.640 -.034|Head, 0.5 cun behind Shuaigu, above the back of the ear root|头部，耳根后缘直上，入发际2寸
GB10|浮白|Fubai|P .081 1.614 -.046|Behind the ear, a third of the way down the ear curve|头部，耳后乳突的后上方，天冲与完骨弧形连线的上1/3处
GB11|头窍阴|Touqiaoyin|P .076 1.590 -.050|Behind the ear, two thirds of the way down the ear curve|头部，耳后乳突的后上方，天冲与完骨弧形连线的下1/3处
GB12|完骨|Wangu|P .066 1.560 -.046|Hollow behind and below the bony bump behind the ear|头部，耳后乳突的后下方凹陷中
GB13|本神|Benshen|K 0.5 3||
GB14|阳白|Yangbai|P .031 1.634 .090|Forehead, 1 cun above the middle of the eyebrow|头部，眉上1寸，瞳孔直上
GB15|头临泣|Toulinqi|K 0.5 2.25||
GB16|目窗|Muchuang|K 1.5 2.25||
GB17|正营|Zhengying|K 2.5 2.25||
GB18|承灵|Chengling|K 4 2.25||
GB19|脑空|Naokong|K 9.5 2.25||
GB20|风池|Fengchi|K 11 2.3|Base of the skull, hollow between the two big neck muscles|颈后区，枕骨之下，胸锁乳突肌上端与斜方肌上端之间的凹陷中
GB21|肩井|Jianjing|P .092 1.450 -.030|Top of the shoulder, halfway between the neck bump and the shoulder tip|肩胛区，第7颈椎棘突与肩峰最外侧点连线的中点
GB22|渊腋|Yuanye|P .175 1.272 -.012|Side of the chest, fourth rib space, on the mid-armpit line|胸外侧区，第4肋间隙中，腋中线上
GB23|辄筋|Zhejin|P .172 1.270 .014|Side of the chest, fourth rib space, 1 cun in front of the mid-armpit line|胸外侧区，第4肋间隙中，腋中线前1寸
GB24|日月|Riyue|C 4 7||
GB25|京门|Jingmen|P .100 1.056 -.055|Flank, below the free end of the twelfth rib|上腹部，第12肋骨游离端的下际
GB26|带脉|Daimai|P .160 1.000 .000|Side of the waist, below the tip of the eleventh rib, level with the navel|侧腹部，第11肋骨游离端垂线与脐水平线的交点上
GB27|五枢|Wushu|P .118 .925 .070|Lower belly, just inside the front point of the hip bone, 3 cun below navel level|下腹部，横平脐下3寸，髂前上棘内侧
GB28|维道|Weidao|P .112 .908 .075|Lower belly, just below and inside the front point of the hip bone|下腹部，髂前上棘内下0.5寸
GB29|居髎|Juliao|P .165 .905 .010|Hip, midway between the front point of the hip bone and the thigh bone's bump|臀区，髂前上棘与股骨大转子最凸点连线的中点处
GB30|环跳|Huantiao|P .128 .862 -.085|Buttock, two thirds of the way from the tailbone to the hip bump|臀区，股骨大转子最凸点与骶管裂孔连线的外1/3与内2/3交点处
GB31|风市|Fengshi|L .600 93|Outer thigh, where the middle fingertip rests when standing|股部，直立垂手，掌心贴大腿时中指尖所指凹陷中
GB32|中渎|Zhongdu|L .555 94|Outer thigh, 5 cun above the crease behind the knee|股部，腘横纹上5寸，髂胫束后缘
GB33|膝阳关|Xiyangguan|L .462 100|Outer knee, hollow behind and above the bony bump|膝部，股骨外上髁后上缘，股二头肌腱与髂胫束之间的凹陷中
GB34|阳陵泉|Yanglingquan|L .386 72|Outer lower leg, hollow in front of and below the head of the fibula|小腿外侧，腓骨头前下方凹陷中
GB35|阳交|Yangjiao|L .222 112||
GB36|外丘|Waiqiu|L .222 82||
GB37|光明|Guangming|L .178 82||
GB38|阳辅|Yangfu|L .156 80||
GB39|悬钟|Xuanzhong|L .135 88||
GB40|丘墟|Qiuxu|P .108 .062 -.018|Hollow in front of and below the outer ankle bone|踝区，外踝的前下方，趾长伸肌腱的外侧凹陷中
GB41|足临泣|Zulinqi|P .126 .036 .040|Top of the foot, hollow at the join of the fourth and fifth foot bones|足背，第4、5跖骨底结合部的前方凹陷中
GB42|地五会|Diwuhui|P .132 .030 .058|Top of the foot, between the fourth and fifth foot bones|足背，第4、5跖骨间，第4跖趾关节近端凹陷中
GB43|侠溪|Xiaxi|P .138 .020 .084|Top of the foot, at the web between the fourth and little toes|足背，第4、5趾间，趾蹼缘后方赤白肉际处
GB44|足窍阴|Zuqiaoyin|P .143 .016 .120|Fourth toe, beside the outer corner of the nail|第4趾末节外侧，趾甲根角旁0.1寸
LR1|大敦|Dadun|P .094 .019 .133|Big toe, beside the outer corner of the nail|大趾末节外侧，趾甲根角旁0.1寸
LR2|行间|Xingjian|P .094 .026 .096|Top of the foot, at the web between the big and second toes|足背，第1、2趾间，趾蹼缘后方赤白肉际处
LR3|太冲|Taichong|P .086 .050 .058|Top of the foot, hollow between the first and second foot bones|足背，第1、2跖骨间，跖骨底结合部前方凹陷中，或触及动脉搏动
LR4|中封|Zhongfeng|P .062 .080 -.006|Inner ankle, hollow in front of the ankle bone|踝区，内踝前，胫骨前肌肌腱的内侧缘凹陷中
LR5|蠡沟|Ligou|L .195 285|Inner lower leg, 5 cun above the ankle bone, on the shin bone|小腿内侧，内踝尖上5寸，胫骨内侧面的中央
LR6|中都|Zhongdu|L .240 285|Inner lower leg, 7 cun above the ankle bone, on the shin bone|小腿内侧，内踝尖上7寸，胫骨内侧面的中央
LR7|膝关|Xiguan|L .381 256|Inner lower leg, 1 cun behind Yinlingquan|膝部，胫骨内侧髁的下方，阴陵泉后1寸
LR8|曲泉|Ququan|L .437 248|Inner knee, end of the crease when the knee is bent|膝部，腘横纹内侧端，半腱肌肌腱内缘凹陷中
LR9|阴包|Yinbao|L .552 272|Inner thigh, 4 cun above the kneecap|股前区，髌底上4寸，股薄肌与缝匠肌之间
LR10|足五里|Zuwuli|L .772 325|Upper inner thigh, 3 cun below Qichong, over the pulse|股前区，气冲直下3寸，动脉搏动处
LR11|阴廉|Yinlian|L .794 330|Upper inner thigh, 2 cun below Qichong|股前区，气冲直下2寸
LR12|急脉|Jimai|F 2.5 .838|Groin, level with the pubic bone, 2.5 cun from the midline|腹股沟区，横平耻骨联合上缘，前正中线旁开2.5寸
LR13|章门|Zhangmen|P .150 1.062 .010|Side of the belly, below the free end of the eleventh rib|侧腹部，第11肋游离端的下际
LR14|期门|Qimen|C 4 6||
CV1|会阴|Huiyin|X 0 .772 .0|Perineum, between the genitals and the anus|会阴区，生殖器与肛门之间
CV2|曲骨|Qugu|B 0 -5|Midline, at the upper edge of the pubic bone|下腹部，耻骨联合上缘，前正中线上
CV3|中极|Zhongji|B 0 -4||
CV4|关元|Guanyuan|B 0 -3||
CV5|石门|Shimen|B 0 -2||
CV6|气海|Qihai|B 0 -1.5||
CV7|阴交|Yinjiao|B 0 -1||
CV8|神阙|Shenque|B 0 0|Centre of the navel. Never needled|脐中央。禁针
CV9|水分|Shuifen|B 0 1||
CV10|下脘|Xiawan|B 0 2||
CV11|建里|Jianli|B 0 3||
CV12|中脘|Zhongwan|B 0 4||
CV13|上脘|Shangwan|B 0 5||
CV14|巨阙|Juque|B 0 6||
CV15|鸠尾|Jiuwei|B 0 7||
CV16|中庭|Zhongting|F 0 1.241|Midline of the chest, where the breastbone meets its lower tip|胸部，剑胸结合中点处，前正中线上
CV17|膻中|Danzhong|C 0 4||
CV18|玉堂|Yutang|C 0 3||
CV19|紫宫|Zigong|C 0 2||
CV20|华盖|Huagai|C 0 1||
CV21|璇玑|Xuanji|F 0 1.392|Midline of the chest, 1 cun below the notch at the base of the throat|胸部，胸骨上窝下1寸，前正中线上
CV22|天突|Tiantu|X 0 1.412 .1|Hollow at the base of the throat, above the breastbone|颈前区，胸骨上窝中央，前正中线上
CV23|廉泉|Lianquan|X 0 1.488 .1|Midline of the neck, above the Adam's apple|颈前区，喉结上方，舌骨上缘凹陷中，前正中线上
CV24|承浆|Chengjiang|X 0 1.506 .1|Groove between the lower lip and the chin|面部，颏唇沟的正中凹陷处
GV1|长强|Changqiang|X 0 .835 -.1|Between the tip of the tailbone and the anus|会阴区，尾骨下方，尾骨端与肛门连线的中点处
GV2|腰俞|Yaoshu|X 0 .885 -.1|Lower end of the sacrum, over the sacral opening|骶区，正对骶管裂孔，后正中线上
GV3|腰阳关|Yaoyangguan|V 0 L4||
GV4|命门|Mingmen|V 0 L2||
GV5|悬枢|Xuanshu|V 0 L1||
GV6|脊中|Jizhong|V 0 T11||
GV7|中枢|Zhongshu|V 0 T10||
GV8|筋缩|Jinsuo|V 0 T9||
GV9|至阳|Zhiyang|V 0 T7||
GV10|灵台|Lingtai|V 0 T6||
GV11|神道|Shendao|V 0 T5||
GV12|身柱|Shenzhu|V 0 T3||
GV13|陶道|Taodao|V 0 T1||
GV14|大椎|Dazhui|V 0 C7||
GV15|哑门|Yamen|K 11.5 0|Back of the neck, 0.5 cun above the hairline. Deep needling is dangerous|颈后区，后发际正中直上0.5寸。不可深刺
GV16|风府|Fengfu|K 11 0|Hollow just below the bump at the back of the skull. Deep needling is dangerous|颈后区，枕外隆凸直下凹陷中。不可深刺
GV17|脑户|Naohu|K 9.5 0|Back of the head, just above the bony bump|头部，枕外隆凸的上缘凹陷中
GV18|强间|Qiangjian|K 8 0||
GV19|后顶|Houding|K 6.5 0||
GV20|百会|Baihui|K 5 0|Top of the head, on the line joining the tips of the ears|头部，前发际正中直上5寸，两耳尖连线中点
GV21|前顶|Qianding|K 3.5 0||
GV22|囟会|Xinhui|K 2 0||
GV23|上星|Shangxing|K 1 0||
GV24|神庭|Shenting|K 0.5 0||
GV29|印堂|Yintang|X 0 1.611 .13|Between the inner ends of the eyebrows|头部，两眉毛内侧端中间的凹陷中
GV25|素髎|Suliao|X 0 1.556 .14|Tip of the nose|面部，鼻尖的正中央
GV26|水沟|Shuigou|X 0 1.537 .12|Groove between the nose and the upper lip, a third of the way down (also called Renzhong)|面部，人中沟的上1/3与中1/3交点处（又名人中）
GV27|兑端|Duiduan|X 0 1.529 .12|Centre of the upper lip's edge|面部，上唇结节的中点
GV28|龈交|Yinjiao|X 0 1.526 .12|Inside the upper lip, where it joins the gum|上唇内，上唇系带与上牙龈的交点
EX1|太阳|Taiyang|P .063 1.603 .046|Temple, about one finger-width behind the space between the brow and the eye|头部，眉梢与目外眦之间，向后约一横指的凹陷中（经外奇穴 EX-HN5）
'''.strip().split('\n')
