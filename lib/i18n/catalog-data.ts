/**
 * Translations for data the bakery entered once: the built-in categories and
 * the eight seeded products. The owner edits those rows in the panel in
 * Persian; the public site shows the Persian text exactly as typed unless it
 * still matches the built-in seed, in which case the visitor gets the
 * matching English or Arabic copy.
 *
 * Keyed by the product slug (stable) — never by the Persian title — so an
 * owner edit to the title alone still shows the edited title.
 */
import type { Locale } from "../i18n";
import { categoryLabel } from "./category-label";

/** Persian titles of products the bakery owner added after the seed set. */
const EXTRA_PRODUCT_TITLES: Record<string, { en: string; ar: string }> = {
  "جار کیک تیرامیسو": { en: "Tiramisu jar cake", ar: "كيكة المرطبان بالتيراميسو" },
};

export {
  categoryLabel,
};

export type LocalizedProductText = {
  title?: string;
  description?: string;
  ingredients?: string;
  bakingHistory?: string;
};

const PRODUCT_TEXT: Record<string, Partial<Record<"en" | "ar", LocalizedProductText>>> = {
  "jar-kik-tiramisu": {
    en: {
      title: "Tiramisu jar cake",
      description:
        "<p>Tiramisu is not just a dessert. It is a one-way ticket to the paradise of coffee aroma. Imagine a cloud-soft, velvety layer of mascarpone cream resting delicately on tender ladyfingers drowned in strong espresso. With the first spoonful, a bitter, pleasant dusting of cocoa lands on your tongue and immediately blends with the gentle sweetness and intoxicating scent of coffee. Its texture is so soft and creamy that it seems to melt in the mouth.</p><p>This legendary Italian dessert, whose name means “pick me up”, is exactly the most tempting way to escape tiredness and caress your soul and your palate.</p>",
      ingredients:
        "Coffee cream\nTiramisu cake\nMascarpone cheese\nCocoa powder",
      bakingHistory:
        "Tiramisu is not just a dessert; it is a one-way ticket to the paradise of coffee aroma. Picture a cloud-like, velvety layer of mascarpone cream that rests delicately on delicate biscuits drowned in thick espresso. With the first spoon, the bitter and pleasant dust of cocoa settles on the tongue, and at once it blends with the gentle sweetness and intoxicating aroma of coffee. Its texture is so soft and creamy that it seems to melt in the mouth. This legendary Italian dessert, whose name means “lift me up”, is exactly the most tempting way to escape fatigue and caress your soul and palate.",
    },
    ar: {
      title: "كيكة المرطبان بالتيراميسو",
      description:
        "<p>التيراميسو ليس مجرد حلوى؛ بل هو تذكرة باتجاه واحد إلى جنة عطر القهوة. تصوّروا طبقة سحابية مخملية من كريمة الماسكاربوني تستلقي برقة على بسكويت لطيف غارق في إسبرسو كثيف. مع أول ملعقة، يستقرّ على اللسان غبار الكاكاو المرّ والممتع، ويختلط فورًا بحلاوة القهوة الرقيقة وعطرها المُسكر. قوامه ناعم وكريمي جدًّا حتى يبدو أنه يذوب في الفم.</p><p>هذه الحلوى الإيطالية الأسطورية، التي يعني اسمها «ارفعني»، هي بالضبط أكثر الطرق إغواءً للهرب من التعب وملاطفة روحكم وذوقكم.</p>",
      ingredients:
        "كريمة القهوة\nكيكة التيراميسو\nجبنة الماسكاربوني\nمسحوق الكاكاو",
      bakingHistory:
        "التيراميسو ليس مجرد حلوى؛ بل هو تذكرة باتجاه واحد إلى جنة عطر القهوة. تصوّروا طبقة سحابية مخملية من كريمة الماسكاربوني تستلقي برقة على بسكويت لطيف غارق في إسبرسو كثيف. مع أول ملعقة، يستقرّ على اللسان غبار الكاكاو المرّ والممتع، ويختلط فورًا بحلاوة القهوة الرقيقة وعطرها المُسكر. قوامه ناعم وكريمي جدًّا حتى يبدو أنه يذوب في الفم. هذه الحلوى الإيطالية الأسطورية، التي يعني اسمها «ارفعني»، هي بالضبط أكثر الطرق إغواءً للهرب من التعب وملاطفة روحكم وذوقكم.",
    },
  },
  "kik-banafshe-dey": {
    en: {
      title: "The violet cake of Dey",
      description:
        "<p>The violet cake of Dey is our signature: three layers of almond sponge soaked in violet-blossom syrup, with a layer of steeped violet cream in between. The cake is coated in white-chocolate ganache and finished with fresh violet petals.</p><p>The violets are picked from the foothills of the Alborz in late Farvardin and the syrup is made the same week — which is why this cake is served with fresh petals until the end of summer and with shade-dried violets the rest of the year.</p>",
      ingredients:
        "Almond flour\nFree-range eggs\nConfectioner's sugar\nAnimal butter\nViolet-blossom syrup\nBelgian white chocolate\nFresh violet petals\nSea salt",
      bakingHistory:
        "This recipe comes from the founder's grandmother's ruled notebook — a page with a pencilled note beside it: “Take the violets patiently, or they turn bitter.” In 1398, in the first week of opening, this cake was the only thing in the window. We still keep the same ratios today; only the bake has moved to a precise temperature and a convection oven.",
    },
    ar: {
      title: "كيكة البنفسج في دي",
      description:
        "<p>كيكة البنفسج هي بصمة الحلويات لدينا: ثلاث طبقات من إسفنج اللوز منقوعة في شراب زهر البنفسج، وبينها طبقة من كريمة البنفسج المنقوعة. تُغطّى الكيكة بغاناش الشوكولاتة البيضاء وتُزيَّن ببتلات البنفسج الطازجة.</p><p>نقطف البنفسج من سفوح البرز في أواخر فروردين ونصنع الشراب في الأسبوع نفسه؛ لذلك تُقدَّم هذه الكيكة ببتلات طازجة حتى نهاية الصيف، وببنفسج مجفف في الظل بقية السنة.</p>",
      ingredients:
        "دقيق اللوز\nبيض بلدي\nسكر الحلوى\nزبدة حيوانية\nشراب زهر البنفسج\nشوكولاتة بيضاء بلجيكية\nبتلات بنفسج طازجة\nملح البحر",
      bakingHistory:
        "جاءت هذه الوصفة من دفتر جدّة المؤسِّس المسطّر؛ صفحة كُتب بجانبها بالقلم الرصاص: «خذ البنفسج بصبر، وإلا صار مرًّا.» عام ١٣٩٨، في الأسبوع الأول للافتتاح، كانت هذه الكيكة هي المنتج الوحيد في الواجهة. ما زلنا نحفظ النسب نفسها اليوم؛ فقط انتقل الخبز إلى حرارة دقيقة وفرن حراري.",
    },
  },
  "nan-khamirtorsh-deyrooz": {
    en: {
      title: "“Deyrooz” sourdough",
      description:
        "<p>“Deyrooz” is a bread that waits a full day to reach you. Our mother starter has been kept alive for three years, and every loaf spends thirty-six hours of slow room-temperature fermentation, then eighteen hours in the fridge.</p><p>The crust is caramelised and thick, the crumb moist and gently tangy — the balance that is completed by salted butter and a cup of tea.</p>",
      ingredients:
        "Stone-milled wheat flour\nSpring water\nMother starter (3 years)\nSea salt\nWheat bran",
      bakingHistory:
        "The mother starter began with flour and water and no industrial yeast at all, and has been fed every day since. In the first year we baked in a clay oven; today an electric oven with a refractory stone has taken its place, but the timing is the same: knead at night, bake in the morning.",
    },
    ar: {
      title: "خبز الخميرة الطبيعية «ديروز»",
      description:
        "<p>«ديروز» خبز ينتظر يومًا كاملًا ليصلكم. خميرتنا الأمّ تعيش منذ ثلاث سنوات، وكل رغيف يمضي ستًّا وثلاثين ساعة من التخمير البطيء بدرجة حرارة الغرفة، ثم ثماني عشرة ساعة في الثلاجة.</p><p>قشرته مكرملة وسميكة، ولبُّه رطب وحامض قليلًا؛ وهو التوازن الذي يكتمل بزبدة مملّحة وفنجان شاي.</p>",
      ingredients:
        "دقيق قمح حجري\nماء عين\nالخميرة الأمّ (ثلاث سنوات)\nملح البحر\nنخالة القمح",
      bakingHistory:
        "بدأت الخميرة الأمّ بالدقيق والماء دون أي خميرة صناعية، وتُغذّى كل يوم منذ ذلك الحين. في السنة الأولى خبزنا في فرن طيني؛ واليوم حلّ فرن كهربائي بحجر مقاوم للحرارة مكانه، لكن التوقيت نفسه: العجن ليلًا والخبز صباحًا.",
    },
  },
  "cookie-peste-zaferan": {
    en: {
      title: "Pistachio and saffron cookie",
      description:
        "<p>A soft, buttery cookie with Kerman pistachios and Qaenat saffron. The dough rests overnight in the fridge so the saffron aroma settles and the cookie turns crisp at the edge and soft in the middle.</p><p>A few whole pistachio pieces sit on top of each cookie — no powder, no colouring. The saffron is steeped only in rosewater.</p>",
      ingredients:
        "Wheat flour\nAnimal butter\nBrown sugar\nKerman pistachios\nQaenat saffron\nRosewater\nEggs\nSea salt",
      bakingHistory:
        "This cookie was first baked as a Nowruz gift for old customers — six in a paper box with string. The feedback was so great that it returned to the window the following year, and it is now one of our three best sellers.",
    },
    ar: {
      title: "كوكي الفستق والزعفران",
      description:
        "<p>كوكي طريّ غنيّ بالزبدة مع فستق كرمان وزعفران قائنات. ترتاح العجينة ليلة كاملة في الثلاجة حتى يستقرّ عطر الزعفران، ويصير الكوكي مقرمش الحافة وطريّ الوسط.</p><p>توضع قطع من الفستق الكامل على كل كوكي؛ لا مسحوق ولا ملوّن. ويُنقع الزعفران فقط في ماء الورد.</p>",
      ingredients:
        "دقيق القمح\nزبدة حيوانية\nسكر بني\nفستق كرمان\nزعفران قائنات\nماء الورد\nالبيض\nملح البحر",
      bakingHistory:
        "خُبز هذا الكوكي لأول مرة هديةَ نوروز للزبائن القدامى؛ ست قطع في علبة ورقية بخيط. كانت الردود كثيرة جدًّا حتى عاد إلى الواجهة في السنة التالية، وهو اليوم أحد أكثر منتجاتنا مبيعًا.",
    },
  },
  "kik-shokolat-gilas": {
    en: {
      title: "Chocolate and cherry cake",
      description:
        "<p>A dark chocolate cake with glossy ganache and black cherries. This recipe spent three summers in the window and is now kept in the archive.</p><p>We poached the cherries in their own syrup and chose chocolate at 70% cacao, so the sweetness of the cake stayed low and deep.</p>",
      ingredients:
        "Wheat flour\n70% cacao\nDark chocolate\nAnimal butter\nEggs\nBrown sugar\nBlack cherries\nBreakfast cream",
      bakingHistory:
        "This cake was designed in 1401 for a customer's anniversary celebration and later joined the summer menu. When the cherry season ended and the autumn menu changed, we stopped baking it — but we kept the recipe and its photos, for the day the cherries ripen again.",
    },
    ar: {
      title: "كيكة الشوكولاتة والكرز",
      description:
        "<p>كيكة شوكولاتة داكنة بغاناش لامع وكرز أسود. بقيت هذه الوصفة ثلاثة صيفيات في الواجهة، وهي اليوم محفوظة في الأرشيف.</p><p>كنّا نسلق الكرز في شرابه نفسه، ونختار شوكولاتة بنسبة ٧٠٪ كاكاو حتى تبقى حلاوة الكيكة منخفضة وعميقة.</p>",
      ingredients:
        "دقيق القمح\nكاكاو ٧٠٪\nشوكولاتة داكنة\nزبدة حيوانية\nالبيض\nسكر بني\nكرز أسود\nكريمة الفطور",
      bakingHistory:
        "صُمّمت هذه الكيكة عام ١٤٠١ لعيد ذكرى أحد الزبائن ثم انضمت إلى قائمة الصيف. ومع انتهاء موسم الكرز وتغيّر قائمة الخريف، توقفنا عن خبزها؛ لكننا احتفظنا بالوصفة وصورها ليوم يعود الكرز لينضج.",
    },
  },
  "croissant-kore-faransavi": {
    en: {
      title: "French-butter croissant",
      description:
        "<p>A croissant with 27 layers of Isigny butter and an overnight cold ferment. The dough is laminated by hand, with fridge rests at every stage, so the layers open up before baking.</p><p>The crust gives a short, dry crack when cut, and the crumb is fresh and stringy. It comes out of the oven before ten in the morning.</p>",
      ingredients:
        "Bread flour\nIsigny butter 82%\nWhole milk\nSugar\nYeast\nSea salt",
      bakingHistory:
        "We learned to laminate croissants from a baker in Lyon who used to say, “Butter must never be hurried.” It took three months for the layer thickness to become even in our kitchen. Since then, the morning croissant has been a permanent part of the window.",
    },
    ar: {
      title: "كرواسون زبدة فرنسية",
      description:
        "<p>كرواسون بسبع وعشرين طبقة من زبدة إيزيني وتخمير بارد طوال الليل. يُرقّق العجين يدويًّا مع راحات في الثلاجة عند كل مرحلة، حتى تنفتح الطبقات قبل الخبز.</p><p>تصدر القشرة صوتًا جافًّا قصيرًا عند القطع، واللبّ طازج وخيطي. يخرج من الفرن قبل العاشرة صباحًا.</p>",
      ingredients:
        "دقيق الخبز\nزبدة إيزيني ٨٢٪\nحليب كامل\nالسكر\nالخميرة\nملح البحر",
      bakingHistory:
        "تعلّمنا ترقيق الكرواسون من خبّاز في ليون كان يقول: «لا تُعجَّل الزبدة أبدًا.» استغرق ثلاثة أشهر حتى صار سُمك الطبقات متساويًا في مطبخنا. ومنذ ذلك الحين صار كرواسون الصباح جزءًا ثابتًا من الواجهة.",
    },
  },
  "macaron-gol-roz-peste": {
    en: {
      title: "Rose and pistachio macaron",
      description:
        "<p>Macarons with an almond shell and a rose-and-pistachio cream centre. The pink came from rose-petal powder, not food colouring.</p><p>Because of the rose season's sensitivity, this recipe could only run for a few weeks a year, and it is now kept in the archive.</p>",
      ingredients:
        "Almond flour\nConfectioner's sugar\nEgg whites\nRose cream\nAnimal butter\nRaw pistachios\nDamask-rose powder",
      bakingHistory:
        "In the spring of 1402, the garden Damask roses we used for the cream became expensive overnight. We decided not to sacrifice quality for price and took the macaron out of the window. This page is a souvenir of that spring.",
    },
    ar: {
      title: "ماكارون الورد والفستق",
      description:
        "<p>ماكارون بقشرة اللوز وحشوة كريمة الورد والفستق. جاء اللون الوردي من مسحوق بتلات الورد، لا من ملوّن الطعام.</p><p>وبسبب حساسية موسم الورد، لم يكن بالإمكان تنفيذ هذه الوصفة إلا بضعة أسابيع في السنة، وهي اليوم محفوظة في الأرشيف.</p>",
      ingredients:
        "دقيق اللوز\nسكر الحلوى\nبياض البيض\nكريمة الورد\nزبدة حيوانية\nفستق خام\nمسحوق الورد الجوري",
      bakingHistory:
        "في ربيع ١٤٠٢، غلا ثمن وردات حديقتنا الجورية التي كنّا نستخدمها للكريمة بين ليلة وضحاها. قررنا ألا نضحّي بالجودة لأجل السعر، وأخرجنا الماكارون من الواجهة. هذه الصفحة تذكار لذلك الربيع.",
    },
  },
  "tart-limoo-reyhan": {
    en: {
      title: "Lemon and basil tart",
      description:
        "<p>A tart with a buttery sweet shell and a fresh-lemon filling steeped at low temperature with basil leaves. On top sit a gentle torched meringue and a few fresh basil leaves.</p><p>The lemon tartness here is deliberate; the meringue's sweetness only accompanies it. Best eaten half an hour after leaving the fridge.</p>",
      ingredients:
        "Wheat flour\nAnimal butter\nSugar\nEggs\nFresh lemon\nLemon zest\nBasil\nCream\nSalt",
      bakingHistory:
        "This tart was first served at a family evening gathering, and right there we decided it belonged on the menu. Three versions were tested until the balance of tartness and sweetness was right; the third version is the one you see today.",
    },
    ar: {
      title: "تارت الليمون والريحان",
      description:
        "<p>تارت بقشرة حلوة بالزبدة وحشوة ليمون طازجة منقوعة مع ورق الريحان على حرارة منخفضة. تعلوه مرينغ محمّص لطيف وبضع ورقات ريحان طازجة.</p><p>حموضة الليمون هنا مقصودة؛ وحلاوة المرينغ ترافقها فقط. أفضل وقت لأكله بعد نصف ساعة من الخروج من الثلاجة.</p>",
      ingredients:
        "دقيق القمح\nزبدة حيوانية\nالسكر\nالبيض\nليمون طازج\nقشر الليمون\nالريحان\nالكريمة\nالملح",
      bakingHistory:
        "قُدّم هذا التارت لأول مرة في سهرة عائلية، وهناك قررنا إدخاله في القائمة. جُرّبت ثلاث نسخ حتى تحقّق توازن الحموضة والحلاوة؛ النسخة الثالثة هي التي ترونها اليوم.",
    },
  },
  "nan-shirin-hel-kenjed": {
    en: {
      title: "Cardamom and sesame sweet bread",
      description:
        "<p>A braided bread with green cardamom, toasted sesame and a little honey. Its texture sits between bread and brioche — with tea in the mornings and with butter and jam in the evenings.</p><p>We fold the dough three times and keep the texture soft with warm milk and butter. The sesame on top is stuck on with a little milk before baking.</p>",
      ingredients:
        "Wheat flour\nWarm milk\nAnimal butter\nHoney\nGreen cardamom\nToasted sesame\nYeast\nSalt",
      bakingHistory:
        "We took our cue from an old bakery in Tehran's bazaar that baked its bread with cardamom. Our version, with honey and more butter, turned out softer, and after a few weeks of trial and error it found its place in the morning window.",
    },
    ar: {
      title: "خبز حلو بالهيل والسمسم",
      description:
        "<p>خبز مضفور بالهيل الأخضر والسمسم المحمّص وقليل من العسل. قوامه بين الخبز والبريوش؛ صباحًا مع الشاي ومساءً مع الزبدة والمربّى.</p><p>نطوي العجينة ثلاث مرات ونحفظ قوامها الطريّ بالحليب الدافئ والزبدة اللينة. ويُلصق السمسم على الخبز بقليل من الحليب قبل الخبز.</p>",
      ingredients:
        "دقيق القمح\nحليب دافئ\nزبدة حيوانية\nالعسل\nهيل أخضر\nسمسم محمّص\nالخميرة\nالملح",
      bakingHistory:
        "استلهمنا الهيل والسمسم من مخبز قديم في سوق طهران كان يخبز خبزه بالهيل. ونسختنا، بعسل وزبدة أكثر، صارت أطرى، وبعد أسابيع من التجربة والخطأ وجدت مكانها في واجهة الصباح.",
    },
  },
};

/**
 * The display text for a product in the visitor's language. The translation
 * is used only while the stored Persian field still equals the seed text;
 * anything the owner edited in the panel is shown exactly as typed.
 */
export function localizedProductText(
  product: {
    slug: string;
    id?: string;
    title: string;
    description: string;
    ingredients: string;
    bakingHistory: string;
  },
  seed: LocalizedProductText | undefined,
  locale: Locale,
): { title: string; description: string; ingredients: string; bakingHistory: string } {
  const base = {
    title: product.title,
    description: product.description,
    ingredients: product.ingredients,
    bakingHistory: product.bakingHistory,
  };
  if (locale === "fa") return base;

  if (!seed) {
    const extraTitle = EXTRA_PRODUCT_TITLES[product.title.trim()]?.[locale];
    if (!extraTitle) return base;
    const translatedExtra = PRODUCT_TEXT[product.slug]?.[locale];
    return {
      title: extraTitle,
      description: translatedExtra?.description ?? product.description,
      ingredients: translatedExtra?.ingredients ?? product.ingredients,
      bakingHistory: translatedExtra?.bakingHistory ?? product.bakingHistory,
    };
  }

  const translated = PRODUCT_TEXT[product.slug]?.[locale];
  if (!translated) return base;

  // Only the fields that still match the seed are swapped; an edited field
  // (owner changed it in the panel) stays exactly as typed.
  const pick = (stored: string, seedValue: string | undefined, translatedValue: string | undefined): string =>
    seedValue !== undefined && stored.trim() === seedValue.trim() && translatedValue !== undefined
      ? translatedValue
      : stored;

  return {
    title: pick(product.title, seed.title, translated.title),
    description: pick(product.description, seed.description, translated.description),
    ingredients: pick(product.ingredients, seed.ingredients, translated.ingredients),
    bakingHistory: pick(product.bakingHistory, seed.bakingHistory, translated.bakingHistory),
  };
}
