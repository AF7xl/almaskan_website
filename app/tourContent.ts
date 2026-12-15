// Text for the 3D house tour (English + Arabic) and the clickable hotspots.
// Edit the wording here. Hotspot positions are in metres inside each room: [x, y, z], with the room
// centre at x=0, z=0 and the floor at y=0 (they are converted to world space in the tour code).
import {CL} from './journeyCamera';

export type L10n={en:string;ar:string};
export type Room={kicker:L10n;title:L10n;text:L10n};
export type Hotspot={id:string;room:number;pos:[number,number,number];title:L10n;text:L10n};

export const ROOMS:Room[]=[
  {
    kicker:{en:'01 / TRAY & COVE-LIT CEILINGS',ar:'01 / الأسقف المتدرجة والإضاءة المخفية'},
    title:{en:'Tray & cove-lit ceilings',ar:'أسقف متدرجة بإضاءة مخفية'},
    text:{en:'Stepped gypsum ceilings with hidden LED cove lighting give double-height spaces depth, rhythm and a soft architectural glow.',ar:'أسقف جبسية متدرجة مع إضاءة LED مخفية تمنح المساحات العالية عمقاً وإيقاعاً وتوهجاً معمارياً ناعماً.'},
  },
  {
    kicker:{en:'02 / DECORATIVE & MOULDED CEILINGS',ar:'02 / الأسقف الزخرفية والكورنيش'},
    title:{en:'Decorative & moulded ceilings',ar:'أسقف زخرفية ومشغولات جبسية'},
    text:{en:'Coffers, mouldings and medallions, hand-finished to frame every chandelier and bring classical character to a room.',ar:'كوفرات ومشغولات وميدالونات مصقولة بدقة، تحتضن كل ثريا وتمنح الغرفة طابعاً كلاسيكياً أنيقاً.'},
  },
  {
    kicker:{en:'03 / DOMES & CURVED CEILINGS',ar:'03 / القباب والأسقف المنحنية'},
    title:{en:'Domes & curved ceilings',ar:'قباب وأسقف منحنية'},
    text:{en:'Seamless domes and sculpted curves with concentric light coves that turn a ceiling into the centrepiece of the space.',ar:'قباب سلسة وانحناءات منحوتة مع حلقات إضاءة متداخلة تجعل السقف نقطة الجذب الرئيسية في المكان.'},
  },
  {
    kicker:{en:'04 / CURVED COVES & BLACK AC GRILLES',ar:'04 / كوفات منحنية ومخارج تكييف سوداء'},
    title:{en:'Curved coves & slim black AC grilles',ar:'كوفات منحنية ومخارج تكييف سوداء رفيعة'},
    text:{en:'Flowing curved cove lines, with slim black air-conditioning grilles that follow the ceiling design instead of interrupting it.',ar:'خطوط إضاءة منحنية انسيابية، ومخارج تكييف سوداء رفيعة تتبع تصميم السقف بدلاً من أن تقطعه.'},
  },
  {
    kicker:{en:'05 / WALL PANELLING, NICHES & CORNICES',ar:'05 / تكسية الجدران والنيشات والكورنيش'},
    title:{en:'Wall panelling, niches & cornices',ar:'تكسية جدران ونيشات وكورنيش'},
    text:{en:'Illuminated niches, fluted panelling and crisp cornices finish the walls so they match the quality of the ceiling above.',ar:'نيشات مضاءة وتكسيات مخددة وكورنيش دقيق تُكمل الجدران بمستوى جودة السقف الذي يعلوها.'},
  },
  {
    kicker:{en:'06 / YOUR SPACE, NEXT',ar:'06 / مساحتك هي التالية'},
    title:{en:'Your ceiling, next.',ar:'السقف التالي لك.'},
    text:{en:'Tell us about your villa, apartment or office and we will design the ceiling above it.',ar:'أخبرنا عن فيلتك أو شقتك أو مكتبك، ونصمم السقف الذي يعلوه.'},
  },
];

export const HOTSPOTS:Hotspot[]=[
  {id:'h0a',room:0,pos:[2.5,7.0,7.5],
   title:{en:'Hidden cove lighting',ar:'إضاءة كوف مخفية'},
   text:{en:'LED strips sit in a concealed channel on each tray edge, washing the ceiling with warm, even light and no visible fittings.',ar:'شرائط LED داخل مجرى مخفي على حافة كل درجة، تغمر السقف بضوء دافئ متساوٍ دون ظهور أي وحدات إنارة.'}},
  {id:'h0b',room:0,pos:[-2.05,7.9,10.92],
   title:{en:'Stepped tray ceiling',ar:'سقف متدرج بدرجات'},
   text:{en:'Nested trays rise toward the centre, each with its own cove, so the ceiling feels taller and the room more generous.',ar:'درجات متداخلة ترتفع نحو المركز، لكل منها كوف خاص، فيبدو السقف أعلى والغرفة أرحب.'}},
  {id:'h0c',room:0,pos:[10.9,2.6,3.0],
   title:{en:'Walnut & marble wall',ar:'جدار خشب الجوز والرخام'},
   text:{en:'Wall finishes are planned together with the ceiling so lines, heights and lighting align from floor to cove.',ar:'تُخطَّط تشطيبات الجدران مع السقف لتتناسق الخطوط والارتفاعات والإضاءة من الأرضية حتى الكوف.'}},
  {id:'h1a',room:1,pos:[0,5.9,0],
   title:{en:'Central medallion',ar:'الميدالون المركزي'},
   text:{en:'A circular recess with its own light ring creates a focal point and a perfect setting for the chandelier.',ar:'تجويف دائري بحلقة إضاءة خاصة يصنع نقطة جذب وإطاراً مثالياً للثريا.'}},
  {id:'h1b',room:1,pos:[-3.18,5.45,11.16],
   title:{en:'Coffered panels',ar:'كوفرات الأسقف'},
   text:{en:'Each coffer is cut, framed and lit individually, giving the ceiling depth and a rhythm that suits formal salons.',ar:'يُقصّ كل كوفر ويُؤطَّر ويُضاء على حدة، فيمنح السقف عمقاً وإيقاعاً يناسب المجالس الرسمية.'}},
  {id:'h2a',room:2,pos:[-1.41,5.34,8.85],
   title:{en:'Concentric cove rings',ar:'حلقات كوف متداخلة'},
   text:{en:'Light rings follow the curve of the dome, each set into a shallow groove so the glow looks like it comes from the plaster itself.',ar:'حلقات ضوئية تتبع انحناء القبة، كل منها في مجرى ضحل ليبدو التوهج وكأنه صادر من الجبس نفسه.'}},
  {id:'h2b',room:2,pos:[-0.3,4.85,9.43],
   title:{en:'Sculpted dome',ar:'قبة منحوتة'},
   text:{en:'The dome is formed in smooth, continuous plaster, with every curve cut from precise templates so the surface stays seamless.',ar:'تُشكَّل القبة من جبس سلس متصل، وتُقصّ كل منحنياتها بقوالب دقيقة ليبقى السطح بلا فواصل.'}},
  {id:'h3a',room:3,pos:[-2.17,4.4,7.81],
   title:{en:'Curved cove line',ar:'خط كوف منحنٍ'},
   text:{en:'The cove follows a smooth wave along the room. Curves like this need precise templates so the light stays an even width.',ar:'يتبع الكوف موجة انسيابية على امتداد الغرفة، وتحتاج هذه الانحناءات إلى قوالب دقيقة ليبقى عرض الضوء ثابتاً.'}},
  {id:'h3b',room:3,pos:[-0.08,6.8,7.45],
   title:{en:'Slim black AC grille',ar:'مخرج تكييف أسود رفيع'},
   text:{en:'Linear air-conditioning grilles are set flush into the gypsum and aligned with the cove, so cooling is hidden in plain sight.',ar:'مخارج التكييف الخطية مدمجة في الجبس ومحاذية للكوف، فيصبح التبريد جزءاً من التصميم دون أن يلفت الانتباه.'}},
  {id:'h4a',room:4,pos:[7.4,2.3,0],
   title:{en:'Illuminated niche',ar:'نيش مضاء'},
   text:{en:'Recessed niches with concealed back-lighting turn display pieces and art into part of the architecture.',ar:'نيشات غائرة بإضاءة خلفية مخفية تجعل القطع الفنية جزءاً من العمارة.'}},
  {id:'h4b',room:4,pos:[6.5,4.6,4.4],
   title:{en:'Cornice & cove',ar:'الكورنيش والكوف'},
   text:{en:'A stepped cornice with a hidden light meets the wall panels and finishes the corner between wall and ceiling.',ar:'كورنيش متدرج بإضاءة مخفية يلتقي بتكسية الجدار ويُنهي الزاوية بين الجدار والسقف.'}},
];

export const worldPos=(h:Hotspot):[number,number,number]=>[h.pos[0],h.pos[1],h.room*CL+h.pos[2]];

export const UI:Record<string,L10n>={
  scroll:{en:'Scroll to enter',ar:'مرّر للدخول'},
  drag:{en:'Drag to look around · click the glowing dots',ar:'اسحب للنظر حولك · اضغط على النقاط المضيئة'},
  dragTouch:{en:'Swipe sideways to look around · tap the glowing dots',ar:'اسحب جانباً للنظر حولك · المس النقاط المضيئة'},
  next:{en:'Next room',ar:'الغرفة التالية'},
  close:{en:'Close',ar:'إغلاق'},
  rooms:{en:'Rooms',ar:'الغرف'},
  story:{en:'Our story',ar:'قصتنا'},
};
