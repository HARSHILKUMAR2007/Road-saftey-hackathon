// The problem, the method, a live fairness check, the limits and the sources.
import { ONE, check, ending } from './physics.js'
import { DECOYS, TYPES, make } from './scenes.js'
import { about as name, join, lang } from './text.js'

const S = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`
const REPORT = 'https://indiairf.com/wp-content/uploads/2026/08/Road-Accidents-in-India-2024.pdf'
const TX = {
  h: ['See danger one second earlier, on a bike or on foot', 'ख़तरा एक सेकंड पहले देखें, बाइक पर भी और पैदल भी'],
  lead: ['A bike has no airbag and no seat belt, and a person on foot has even less. What both have is time, and at 40 km/h one second is 11 metres of road.', 'बाइक में न एयरबैग है, न सीट बेल्ट, और पैदल चलने वाले के पास तो इतना भी नहीं। दोनों के पास सिर्फ़ समय है, और 40 की रफ़्तार पर एक सेकंड का मतलब 11 मीटर सड़क है।'],
  n1: ['81,780', '81,780'], n1t: ['people on two-wheelers were killed in India in 2024. That is 46% of all road deaths.', 'दोपहिया सवार 2024 में भारत में मारे गए। यह सड़क पर हुई सभी मौतों का 46% है।'],
  n2: ['36,526', '36,526'], n2t: ['people on foot were killed. Two-wheelers hit 10,378 of them, more than any other kind of vehicle.', 'पैदल चलने वाले मारे गए। इनमें से 10,378 को दोपहिया ने टक्कर मारी, किसी भी दूसरी गाड़ी से ज़्यादा।'],
  n3: ['66%', '66%'], n3t: ['of everyone killed was aged 18 to 45.', 'मारे गए लोगों की उम्र 18 से 45 साल थी।'],
  s0: ['What one second changes', 'एक सेकंड से क्या बदलता है'],
  p0: ['At 40 km/h, someone steps out 24 metres ahead. Same bike, same brakes. This is our calculation, with firm braking on a dry road.', '40 की रफ़्तार पर कोई 24 मीटर आगे सड़क पर आ जाता है। बाइक वही, ब्रेक वही। यह हमारा हिसाब है, सूखी सड़क पर ज़ोर से ब्रेक लगाने का।'],
  o1: ['<b>Brakes after 1 second.</b> <mark>{a} m</mark> go by first, then <mark class="safe">{b} m</mark> to stop.', '<b>1 सेकंड बाद ब्रेक।</b> पहले <mark>{a} मीटर</mark> निकल जाते हैं, फिर <mark class="safe">{b} मीटर</mark> में बाइक रुकती है।'],
  o2: ['<b>Brakes after 2 seconds.</b> <mark>{a} m</mark> go by first, and the last <mark class="hit">{b} m</mark> are not enough.', '<b>2 सेकंड बाद ब्रेक।</b> पहले <mark>{a} मीटर</mark> निकल जाते हैं, और बचे हुए <mark class="hit">{b} मीटर</mark> काफ़ी नहीं हैं।'],
  oa: ['Stops {n} cm short', '{n} सेमी पहले रुकी'], ob: ['Hits at {n} km/h', '{n} की रफ़्तार से टक्कर'], og: ['Show it again', 'फिर से देखें'],
  s1: ['What you do here', 'यहाँ आप क्या करते हैं'],
  l1: ['<b>Test.</b> Ride eight roads and brake when you see danger coming. You get your time to spare in seconds and metres, not just pass or fail.', '<b>टेस्ट।</b> आठ सड़कों पर चलाएँ और ख़तरा आता दिखे तो ब्रेक लगाएँ। नतीजा पास या फ़ेल नहीं, बल्कि सेकंड और मीटर में मिलता है।'],
  l2: ['<b>Practise.</b> The brake really works. Then the road rewinds and shows the clue you could have used.', '<b>अभ्यास।</b> यहाँ ब्रेक सच में काम करता है। फिर सड़क पीछे जाती है और वह इशारा दिखाती है जो पहले मिल सकता था।'],
  lw: ['<b>Walk.</b> Stand at the kerb, look both ways and cross. Then swap places and see yourself from the rider’s seat: how far away you were, and how far the bike needed to stop.', '<b>पैदल।</b> किनारे खड़े होकर दोनों तरफ़ देखें और सड़क पार करें। फिर जगह बदलें और ख़ुद को चालक की सीट से देखें: आप कितनी दूर थे, और बाइक को रुकने के लिए कितनी दूरी चाहिए थी।'],
  l3: ['<b>Make a road.</b> Type how a crash happened. Ek Second builds that road, so a district can train on its own crashes.', '<b>सड़क बनाएँ।</b> लिखिए कि दुर्घटना कैसे हुई। Ek Second वही सड़क बना देगा, ताकि हर ज़िला अपनी दुर्घटनाओं से सीख सके।'],
  s2: ['Every road is checked before you ride it', 'हर सड़क की पहले जाँच होती है'],
  p2: ['Roads are drawn by code, so there is no list of answers to learn by heart. A road is used only if doing nothing ends in a crash, braking in time always avoids it, there are at least 0.85 seconds to react, and an early clue is in plain view.', 'सड़कें कोड से बनती हैं, इसलिए रटने के लिए कोई जवाब नहीं हैं। सड़क तभी इस्तेमाल होती है जब कुछ न करने पर टक्कर हो, समय पर ब्रेक लगाने से हमेशा बचा जा सके, प्रतिक्रिया के लिए कम से कम 0.85 सेकंड मिलें और पहला इशारा साफ़ दिखे।'],
  p3: ['Crossings on foot have their own check. Stepping out at the wrong moment must end badly, a safe gap of at least 3 seconds must come soon, and waiting at the kerb must be safe.', 'पैदल क्रॉसिंग की अलग जाँच होती है। ग़लत पल में उतरने का नतीजा बुरा हो, कम से कम 3 सेकंड का सुरक्षित मौक़ा जल्दी मिले, और किनारे पर खड़े रहना सुरक्षित हो।'],
  run: ['Make and check 160 new roads now', 'अभी 160 नई सड़कें बनाकर जाँचें'], run2: ['Check 160 more', '160 और जाँचें'], done: ['{ok} of {n} new roads passed every check, in {s} seconds.', '{n} में से {ok} नई सड़कें हर जाँच में पास हुईं, {s} सेकंड में।'],
  s3: ['Why this could save lives', 'इससे जानें कैसे बच सकती हैं'],
  e1: ['In a California trial with 5,251 new drivers, a short hazard training made no clear difference overall. But young men who did it had a 23.7% lower crash rate over the next year.', 'कैलिफ़ोर्निया में 5,251 नए चालकों पर हुए परीक्षण में, ख़तरा पहचानने के छोटे अभ्यास से कुल मिलाकर साफ़ फ़र्क़ नहीं दिखा। लेकिन अभ्यास करने वाले युवकों की टक्कर दर अगले साल 23.7% कम रही।'],
  e2: ['The UK added a hazard perception test to its driving test in 2002. A later study linked it to about 11% fewer of some crash types, with a wide margin of error.', 'ब्रिटेन ने 2002 में अपने ड्राइविंग टेस्ट में ख़तरा पहचानने का टेस्ट जोड़ा। बाद के एक अध्ययन ने इसे कुछ तरह की टक्करों में लगभग 11% कमी से जोड़ा, पर अनुमान में अनिश्चितता ज़्यादा थी।'],
  e3: ['Kerala has announced India’s first hazard perception test for new licences, and told driving schools to train learners for it. The start has been put back by three months.', 'केरल ने नए लाइसेंस के लिए ख़तरा पहचानने के भारत के पहले टेस्ट की घोषणा की है और ड्राइविंग स्कूलों से इसका अभ्यास कराने को कहा है। इसकी शुरुआत तीन महीने आगे बढ़ा दी गई है।'],
  e5: ['In Italy, 24 teenage moped riders trained on a riding simulator. A year later they were still better at spotting and avoiding danger in it than when they started, though a year of real riding helps too.', 'इटली में 24 किशोर मोपेड चालकों ने सिम्युलेटर पर अभ्यास किया। एक साल बाद भी वे उसमें ख़तरा पहचानने और टालने में शुरुआत से बेहतर थे, हालाँकि एक साल की असली सवारी से भी मदद मिलती है।'],
  e6: ['For people on foot, there is a US trial with 231 children aged 7 and 8. Practice on a virtual street, and especially at a real roadside, led to safer crossing, and it still showed six months later. Videos and websites taught them little.', 'पैदल चलने वालों के लिए अमेरिका में 7 और 8 साल के 231 बच्चों पर परीक्षण हुआ। कंप्यूटर की सड़क पर, और ख़ासकर असली सड़क के किनारे, अभ्यास करने से बच्चे ज़्यादा सुरक्षित तरीक़े से सड़क पार करने लगे, और छह महीने बाद भी यह असर दिखा। वीडियो और वेबसाइट से उन्होंने बहुत कम सीखा।'],
  e4: ['The crash results come from car drivers. We found no study like this for two-wheeler riders in India, so a small one is built into the app.', 'टक्करों वाले नतीजे कार चालकों के हैं। भारत के दोपहिया चालकों पर ऐसा कोई अध्ययन हमें नहीं मिला, इसलिए ऐप में ही एक छोटा अध्ययन रखा गया है।'],
  s4: ['What it can’t do', 'यह क्या नहीं कर सकता'],
  m1: ['A better score here doesn’t prove fewer crashes on real roads. That needs a much larger study.', 'यहाँ बेहतर अंक का मतलब यह नहीं कि असली सड़क पर टक्करें कम होंगी। इसके लिए बहुत बड़ा अध्ययन चाहिए।'],
  m2: ['You can only brake. Real riders also swerve, and real brakes and roads differ. We assume firm braking at 5 m/s² on dry road and 3.5 m/s² on wet road.', 'यहाँ सिर्फ़ ब्रेक लगाया जा सकता है। असल में चालक मुड़ते भी हैं, और ब्रेक व सड़कें अलग-अलग होती हैं। हमने सूखी सड़क पर 5 और गीली पर 3.5 मीटर/सेकंड² का ब्रेक माना है।'],
  m3: ['The roads are drawings with twelve kinds of danger. Real traffic is messier.', 'सड़कें चित्र हैं और इनमें बारह तरह के ख़तरे हैं। असली ट्रैफ़िक इससे ज़्यादा उलझा होता है।'],
  m5: ['On foot, we assume an alert rider who brakes after one second, and a walking speed of 1.2 m/s. A real rider may not be looking, so a real road needs a bigger gap. We have not tested this side with people yet.', 'पैदल वाले हिस्से में हमने माना है कि चालक सतर्क है और एक सेकंड में ब्रेक लगाता है, और आप 1.2 मीटर/सेकंड से चलते हैं। असली चालक का ध्यान कहीं और हो सकता है, इसलिए असली सड़क पर इससे बड़ा मौक़ा चाहिए। इस हिस्से को हमने अभी लोगों पर नहीं जाँचा है।'],
  m4: ['The crash-report reader looks for key words, not meaning. On real headlines it had never seen, it built the right road for 71 of 81 and a wrong one for 2. So it always shows what it understood.', 'रिपोर्ट पढ़ने वाला हिस्सा मतलब नहीं, ख़ास शब्द ढूँढता है। जो असली ख़बरें उसने पहले नहीं देखी थीं, उनमें 81 में से 71 की सही सड़क बनी और 2 की ग़लत। इसलिए वह हमेशा दिखाता है कि उसने क्या समझा।'],
  s5: ['Sources', 'स्रोत'],
}
const x = (k, fill = {}) => join(TX[k][lang() === 'hi' ? 1 : 0].replace(/\{(\w+)\}/g, (_, q) => fill[q]))

export default function about({ app, screen, live, world }) {
  const fig = k => `<figure><img src="img/${k}.jpg" alt="" loading="lazy"><figcaption>${name(k).name}</figcaption></figure>`
  let road = null // the road seen from the side, drawn once the page is on the screen
  screen('page', `<h1>${x('h')}</h1><p class="lead">${x('lead')}</p>
    <div class="facts">${[1, 2, 3].map(i => `<p><b>${x('n' + i)}</b>${x(`n${i}t`)}</p>`).join('')}</div>
    <h2>${x('s0')}</h2><p class="body">${x('p0')}</p><div class="second">${ONE.wait.map((w, i) => { const e = ending(w); return `<figure><div class="lane"><canvas aria-hidden="true"></canvas><b class="${e.kmh ? 'hit' : 'safe'}">${e.kmh ? x('ob', { n: Math.round(e.kmh) }) : x('oa', { n: Math.round(e.spare * 100) })}</b></div><figcaption>${x('o' + (i + 1), { a: Math.round(e.before), b: Math.round(e.after) })}</figcaption></figure>` }).join('')}</div><div class="row"><button class="btn line" data-act="again">${x('og')}</button></div>
    <h2>${x('s1')}</h2><ul class="says"><li>${x('l1')}</li><li>${x('l2')}</li><li>${x('lw')}</li><li>${x('l3')}</li></ul><div class="figs">${['ball', 'overtake', 'darktruck'].map(fig).join('')}</div>
    <h2>${x('s2')}</h2><p class="body">${x('p2')}</p><p class="body">${x('p3')}</p><div class="row"><button class="btn" data-act="run">${x('run')}</button></div><div id="grid" aria-hidden="true"></div><p class="lead" id="told" role="status"></p>
    <h2>${x('s3')}</h2><ul class="says"><li>${x('e1')} <a href="#s2">[2]</a></li><li>${x('e2')} <a href="#s3">[3]</a></li><li>${x('e5')} <a href="#s4">[4]</a></li><li>${x('e6')} <a href="#s7">[7]</a></li><li>${x('e3')} <a href="#s5">[5]</a> <a href="#s6">[6]</a></li><li>${x('e4')}</li></ul>
    <h2>${x('s4')}</h2><ul class="says"><li>${x('m1')}</li><li>${x('m2')}</li><li>${x('m3')}</li><li>${x('m5')}</li><li>${x('m4')}</li></ul>
    <h2>${x('s5')}</h2><ol class="src"><li id="s1">${S(REPORT, 'MoRTH, Road Accidents in India 2024')}</li>
    <li id="s2">${S('https://rosap.ntl.bts.gov/view/dot/1986', 'Thomas and others, 2016, NHTSA DOT HS 812 235')}</li>
    <li id="s3">${S('https://impact.ref.ac.uk/casestudies/CaseStudy.aspx?Id=37241', 'REF case study 37241, on Wells and others, 2008, Cohort II, UK Department for Transport')}</li><li id="s4">${S('https://pmc.ncbi.nlm.nih.gov/articles/PMC4625563/', 'Vidotto and others, 2015, Frontiers in Psychology')}</li><li id="s5">${S('https://www.onmanorama.com/news/kerala/2026/09/14/kerala-adds-hazard-perception-test-for-driving-licences-from-dec-1-first-in-india.html', 'Onmanorama, 14 September 2026')}</li><li id="s6">${S('https://www.mediaoneonline.com/kerala/hazard-perception-test-postponed-kerala-345259', 'MediaOne, 27 November 2026, in Malayalam')}</li><li id="s7">${S('https://pmc.ncbi.nlm.nih.gov/articles/PMC4101996/', 'Schwebel, McClure and Severson, 2014, Health Psychology')}</li></ol>`, {
    again: () => road?.play(),
    run: async b => {
      b.disabled = true; const grid = app.querySelector('#grid'), T = [...Object.keys(TYPES), ...DECOYS], t0 = performance.now(); grid.replaceChildren(); let ok = 0; const seed = Math.floor(Math.random() * 1e6)
      for (let i = 0; i < 160; i++) {
        const good = !check(make(T[i % T.length], { seed: seed + i })).length; ok += good
        const d = document.createElement('i'); if (!good) d.className = 'no'; grid.append(d); if (i % 5 === 4) { await new Promise(r => requestAnimationFrame(r)); if (!live()) return }
      }
      app.querySelector('#told').textContent = x('done', { ok, n: 160, s: ((performance.now() - t0) / 1000).toFixed(1) }); b.disabled = false; b.textContent = x('run2')
    },
  })
  const box = app.querySelector('.second'), seen = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return
    seen.disconnect(); const { second } = await import('./second.js'); if (!live()) return
    road = second(world, [...box.querySelectorAll('canvas')], live); setTimeout(() => road.play(), 700)
  }, { threshold: 0.5 }); seen.observe(box)
  for (const a of app.querySelectorAll('a[href^="#s"]')) a.onclick = e => { e.preventDefault(); app.querySelector(a.getAttribute('href')).scrollIntoView({ behavior: 'smooth' }) }
}
