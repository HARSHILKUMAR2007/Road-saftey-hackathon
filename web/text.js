// Every word on screen, in English and Hindi.
export const LANGS = { en: 'English', hi: 'हिंदी' }
let L = 'en'
try { L = localStorage.getItem('lang') || (navigator.language.startsWith('hi') ? 'hi' : 'en') } catch { /* private mode */ }
const asked = new URLSearchParams(location.search).get('lang'); if (LANGS[asked]) L = asked
export const lang = () => L
export function setLang(x) { L = x; document.documentElement.lang = x; try { localStorage.setItem('lang', x) } catch { /* private mode */ } }
/** Text by key, with {name} filled in. */
export function t(key, fill = {}) {
  const p = TEXT[key]; if (!p) throw new Error('No text for ' + key)
  return join(p[L === 'hi' ? 1 : 0].replace(/\{(\w+)\}/g, (_, k) => fill[k]))
}
/** Keep a number and its unit on one line. */
export const join = s => s.replace(/(\d) (s|m|km\/h|सेकंड|मीटर|किमी)(?![\p{L}\p{M}])/gu, '$1\u00a0$2')
export const about = type => { const [name, who, clue, why] = TYPE[type].map(p => p[L === 'hi' ? 1 : 0]); return { name, who, clue, why } }
export function speak(text) {
  if (!('speechSynthesis' in window)) return
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = L === 'hi' ? 'hi-IN' : 'en-IN'; u.rate = 0.95; speechSynthesis.speak(u)
}

// name, who you hit, the clue, what to do about it
const TYPE = {
  ball: [['Child after a ball', 'गेंद के पीछे बच्चा'], ['the child', 'बच्चे'], ['A ball rolls out', 'गेंद सड़क पर आई'],
    ['A child often runs after it. Brake for the ball. Don’t wait to see the child.', 'गेंद के पीछे अक्सर बच्चा दौड़ता है। गेंद दिखते ही ब्रेक लगाएँ, बच्चे के दिखने का इंतज़ार न करें।']],
  elder: [['Person stepping off the kerb', 'किनारे से उतरता व्यक्ति'], ['the person crossing', 'सड़क पार करते व्यक्ति'], ['Someone steps up to the edge', 'कोई सड़क के किनारे आया'],
    ['They are looking for a gap and may misjudge your speed. Slow down before they step out.', 'वे सड़क पार करने का मौक़ा देख रहे हैं और आपकी रफ़्तार का ग़लत अंदाज़ा लगा सकते हैं। उनके उतरने से पहले धीमे हो जाएँ।']],
  busfront: [['Passenger in front of a bus', 'बस के आगे से निकलता यात्री'], ['the passenger', 'यात्री'], ['A bus has stopped at the side', 'बस किनारे रुकी है'],
    ['People get off and cross in front of it, where you can’t see them. Pass slowly, ready to stop.', 'लोग उतरकर बस के आगे से सड़क पार करते हैं, जहाँ वे आपको नहीं दिखते। धीरे निकलें और रुकने को तैयार रहें।']],
  door: [['Car door opening', 'कार का खुलता दरवाज़ा'], ['the car door', 'कार के दरवाज़े'], ['Just parked, driver still inside', 'कार अभी रुकी है, ड्राइवर अंदर है'],
    ['The door may open without a look back. Keep a door’s width away, or slow down.', 'ड्राइवर बिना पीछे देखे दरवाज़ा खोल सकता है। एक दरवाज़े जितनी दूरी रखें या धीमे हो जाएँ।']],
  uturn: [['Auto turning across you', 'अचानक मुड़ता ऑटो'], ['the auto', 'ऑटो'], ['The auto slows at the edge', 'ऑटो किनारे धीमा हुआ'],
    ['An auto that slows for no clear reason may swing right, across your path. Hang back until you know.', 'बिना वजह धीमा होता ऑटो अचानक दाएँ मुड़ सकता है। पक्का होने तक पीछे रहें।']],
  sidecar: [['Car from a side road', 'बगल की सड़क से आती कार'], ['the car', 'कार'], ['The nose of a car in the side road', 'बगल की सड़क पर कार दिखी'],
    ['The driver may not notice a bike. Be ready to stop until you are sure they have seen you.', 'हो सकता है ड्राइवर को बाइक न दिखे। जब तक पक्का न हो कि उसने आपको देख लिया है, रुकने को तैयार रहें।']],
  wrongside: [['Bike on the wrong side', 'उल्टी दिशा से आती बाइक'], ['the other bike', 'दूसरी बाइक'], ['A headlight on your side', 'आपकी तरफ़ एक हेडलाइट'],
    ['The cart will push him into your path. Slow down now and let him come through.', 'ठेले से बचने के लिए वह आपके रास्ते में आएगा। अभी धीमे हों और उसे निकलने दें।']],
  overtake: [['Car overtaking towards you', 'सामने से ओवरटेक करती कार'], ['the oncoming car', 'सामने से आती कार'], ['A car peeks out from behind', 'सामने से आती गाड़ी के पीछे से कार झाँकी'],
    ['It is looking for a chance to overtake and may use your lane. Slow down and keep left.', 'वह ओवरटेक का मौक़ा ढूँढ रही है और आपकी लेन में आ सकती है। धीमे हों और बाएँ रहें।']],
  leadbrake: [['Vehicle ahead brakes hard', 'आगे की गाड़ी का अचानक ब्रेक'], ['the vehicle ahead', 'आगे की गाड़ी'], ['Something is crossing further ahead', 'आगे कोई सड़क पार कर रहा है'],
    ['Look past the vehicle in front. What makes it stop will make you stop.', 'आगे की गाड़ी के पार देखें। जो उसे रोकेगा, वही आपको भी रोकेगा।']],
  swerve: [['Bike ahead cuts across', 'आगे की बाइक का अचानक मुड़ना'], ['the bike ahead', 'आगे की बाइक'], ['A barricade blocks his lane', 'उसकी लेन में बैरिकेड है'],
    ['He has to come round it, into your path. Hold back and let him move first.', 'बैरिकेड से बचने के लिए वह आपके रास्ते में आएगा। पीछे रहें और उसे पहले निकलने दें।']],
  darktruck: [['Parked truck with no lights', 'बिना लाइट खड़ा ट्रक'], ['the parked truck', 'खड़े ट्रक'], ['A dark shape past your headlight', 'हेडलाइट के पार एक काली आकृति'],
    ['At this speed your headlight shows you barely enough road to stop. Ride slower at night.', 'इस रफ़्तार पर हेडलाइट मुश्किल से उतनी सड़क दिखाती है जितनी रुकने के लिए चाहिए। रात में धीमे चलें।']],
  cow: [['Cow walking on to the road', 'सड़क पर आती गाय'], ['the cow', 'गाय'], ['A cow walks up to the edge', 'गाय किनारे की ओर चली'],
    ['Animals don’t look, and they often move in groups. Slow down early.', 'जानवर देखकर नहीं चलते और अक्सर झुंड में होते हैं। पहले ही धीमे हो जाएँ।']],
  calm_elder: [['Person waiting well back', 'पीछे खड़ा व्यक्ति'], ['', ''], ['', ''], ['', '']],
  calm_cow: [['Cow standing still', 'चुपचाप खड़ी गाय'], ['', ''], ['', ''], ['', '']],
  calm_car: [['Car waiting in a side road', 'बगल की सड़क पर रुकी कार'], ['', ''], ['', ''], ['', '']],
  calm_auto: [['Parked auto', 'किनारे खड़ा ऑटो'], ['', ''], ['', ''], ['', '']],
}

const TEXT = {
  // Menu
  menu_test: ['Test', 'टेस्ट'], menu_practise: ['Practise', 'अभ्यास'], menu_walk: ['Walk', 'पैदल'], menu_make: ['Make a road', 'सड़क बनाएँ'], menu_study: ['Study', 'अध्ययन'], menu_results: ['Results', 'नतीजे'], menu_about: ['How it works', 'यह कैसे काम करता है'],
  home: ['Home', 'होम'], quit: ['Stop', 'बंद करें'], sound: ['Sound', 'आवाज़'], listen: ['Listen', 'सुनें'], error: ['Something went wrong: {why}', 'कुछ गड़बड़ हुई: {why}'],
  // Home
  h1: ['See danger one second earlier', 'ख़तरा एक सेकंड पहले देखें'],
  lead: ['At 40 km/h a bike covers 11 metres every second. Ride eight Indian roads, or cross six on foot, and see how much time you leave yourself.', '40 की रफ़्तार पर बाइक हर सेकंड 11 मीटर आगे बढ़ती है। आठ भारतीय सड़कों पर चलाइए, या छह सड़कें पैदल पार कीजिए, और देखिए कि आपके पास कितना समय बचता है।'],
  home_ride: ['I ride', 'बाइक से चलें'], home_walk: ['I walk', 'पैदल चलें'],
  start: ['Start the test', 'टेस्ट शुरू करें'], practise: ['Practise', 'अभ्यास करें'], home_note: ['2 minutes. No login.', '2 मिनट। लॉगिन नहीं।'],
  // Before a test
  ready_h: ['Brake when you see danger coming', 'ख़तरा आता दिखे तो ब्रेक लगाएँ'],
  ready_1: ['Watch the road ahead.', 'आगे की सड़क पर नज़र रखें।'],
  ready_2: ['Press {brake} the moment you see danger coming.', 'ख़तरा आता दिखते ही {brake} दबाएँ।'],
  ready_3: ['Some roads are safe. Don’t brake there.', 'कुछ सड़कें सुरक्षित हैं। वहाँ ब्रेक न लगाएँ।'],
  ready_4: ['In the test the bike keeps going. Your result comes at the end.', 'टेस्ट में बाइक चलती रहेगी। नतीजा आख़िर में मिलेगा।'],
  brake: ['Brake', 'ब्रेक'], braking: ['Braking', 'रुक रहे हैं'], try_brake: ['Try it now.', 'अभी दबाकर देखें।'], tried: ['That’s it. That is how you stop.', 'बस यही। ऐसे ही रुकते हैं।'], noted: ['Noted. In the test the bike keeps going. Presses left on this road: {n}', 'दर्ज हो गया। टेस्ट में बाइक चलती रहती है। इस सड़क पर बाक़ी: {n}'],
  ready_go: ['I’m ready', 'मैं तैयार हूँ'], sit: ['Use this sitting down, never while riding.', 'इसे बैठकर इस्तेमाल करें, गाड़ी चलाते समय कभी नहीं।'], turn: ['Turn your phone sideways for a wider view.', 'चौड़े दृश्य के लिए फ़ोन को आड़ा करें।'],
  road_n: ['Road {n} of {of}', 'सड़क {n} / {of}'], froze: ['The picture froze for a moment, so that road doesn’t count. Here is another one.', 'तस्वीर कुछ पल रुक गई थी, इसलिए वह सड़क नहीं गिनी जाएगी। यह लीजिए दूसरी सड़क।'],
  // Report
  rep_some: ['You would have crashed on {k} of 6 roads', '6 में से {k} सड़कों पर टक्कर हो जाती'], rep_one: ['You would have crashed on 1 of 6 roads', '6 में से 1 सड़क पर टक्कर हो जाती'], rep_none: ['You avoided all 6 crashes', 'आपने सभी 6 टक्करें टाल दीं'],
  rep_early: ['On average you braked {x} s before it was too late. That is {m} m of road.', 'औसतन आपने आख़िरी मौक़े से {x} सेकंड पहले ब्रेक लगाया। यानी {m} मीटर सड़क।'],
  rep_late: ['On average you braked {x} s too late. That is {m} m of road.', 'औसतन आपने {x} सेकंड देर से ब्रेक लगाया। यानी {m} मीटर सड़क।'],
  rep_gain: ['Last time: {a}. Now: {b}. You see danger {d} s sooner, which is {m} m of road.', 'पिछली बार: {a}। अब: {b}। आप ख़तरा {d} सेकंड पहले देख रहे हैं, यानी {m} मीटर पहले।'],
  rep_nogain: ['Last time: {a}. Now: {b}. No gain yet. Try another practice round.', 'पिछली बार: {a}। अब: {b}। अभी सुधार नहीं हुआ। एक बार और अभ्यास करें।'],
  spare: ['{x} s to spare', '{x} सेकंड बाक़ी'], late: ['{x} s too late', '{x} सेकंड देर'], late_hit: ['{x} s too late, hit at {k}', '{x} सेकंड देर, {k} पर टक्कर'], none_hit: ['Didn’t brake, hit at {k}', 'ब्रेक नहीं लगाया, {k} पर टक्कर'], kmh: ['{k} km/h', '{k} किमी/घंटा'], kmh2: ['{k} km/h, both speeds together', 'दोनों की कुल {k} किमी/घंटा रफ़्तार'], taps: ['{n} presses left', '{n} बार और दबा सकते हैं'], menu: ['Menu', 'मेन्यू'], k_space: ['Space', 'Space'], k_enter: ['Enter', 'Enter'],
  calm_ok: ['Safe road. You rode on.', 'सुरक्षित सड़क। आप चलते रहे।'], calm_bad: ['Safe road, but you braked', 'सुरक्षित सड़क, पर आपने ब्रेक लगाया'],
  rep_train: ['Practise these', 'इनका अभ्यास करें'], rep_retest: ['Take the second test', 'दूसरा टेस्ट दें'], rep_again: ['Test again', 'फिर से टेस्ट दें'],
  key_clue: ['first clue', 'पहला इशारा'], key_danger: ['danger appears', 'ख़तरा सामने'], key_you: ['you braked', 'आपने ब्रेक लगाया'], key_late: ['too late to start braking', 'ब्रेक के लिए बहुत देर'],
  strip_alt: ['First clue {c} m before the crash point, danger {d} m, last chance to brake {l} m, you braked at {y} m.', 'टक्कर की जगह से पहला इशारा {c} मीटर पहले, ख़तरा {d} मीटर, आख़िरी मौक़ा {l} मीटर, आपने {y} मीटर पर ब्रेक लगाया।'], strip_alt0: ['First clue {c} m before the crash point, danger {d} m, last chance to brake {l} m. You didn’t brake.', 'टक्कर की जगह से पहला इशारा {c} मीटर पहले, ख़तरा {d} मीटर, आख़िरी मौक़ा {l} मीटर। आपने ब्रेक नहीं लगाया।'],
  // Practice
  tr_stop: ['Stopped with {m} m to spare', '{m} मीटर पहले रुक गए'], tr_clear: ['You let it pass safely', 'आपने उसे सुरक्षित निकलने दिया'], tr_hit: ['You hit {who} at {k}', '{k} पर {who} से टक्कर'], tr_none: ['No brake. You hit {who} at {k}', 'ब्रेक नहीं लगा। {k} पर {who} से टक्कर'],
  tr_early: ['You braked at the clue, before the danger showed. That is the skill.', 'आपने ख़तरा दिखने से पहले, इशारे पर ही ब्रेक लगाया। यही हुनर है।'], tr_ok: ['You braked {x} s before it was too late.', 'आपने आख़िरी मौक़े से {x} सेकंड पहले ब्रेक लगाया।'],
  tr_sooner: ['One second sooner and you would have stopped in time.', 'एक सेकंड पहले ब्रेक लगाते तो समय पर रुक जाते।'], tr_sooner2: ['There were {x} s between the first clue and the crash.', 'पहले इशारे और टक्कर के बीच {x} सेकंड थे।'],
  tr_slow: ['From the same spot at 30 km/h you would have stopped.', 'उसी जगह से 30 की रफ़्तार पर आप रुक जाते।'], tr_fast: ['From the same spot at {v} km/h you would have hit at {k} km/h.', 'उसी जगह से {v} की रफ़्तार पर {k} किमी/घंटा पर टक्कर होती।'],
  tr_show: ['Show me the clue', 'इशारा दिखाएँ'], tr_next: ['Next road', 'अगली सड़क'], tr_done: ['Finish', 'समाप्त'], tr_again: ['Ride it again', 'फिर से चलाएँ'], tr_wait: ['Nothing to brake for yet', 'अभी ब्रेक की ज़रूरत नहीं'], tr_tap: ['Press Brake to stop', 'रुकने के लिए ब्रेक दबाएँ'],
  dead_person: ['36,526 people on foot were killed on India’s roads in 2024.', '2024 में भारत की सड़कों पर पैदल चलने वाले 36,526 लोग मारे गए।'], dead_side: ['21,716 people were killed in side-on crashes in India in 2024.', '2024 में भारत में बगल से हुई टक्करों में 21,716 लोग मारे गए।'],
  dead_headon: ['28,400 people were killed in head-on crashes in India in 2024.', '2024 में भारत में आमने-सामने की टक्करों में 28,400 लोग मारे गए।'], dead_back: ['37,404 people were killed in hit-from-behind crashes in India in 2024.', '2024 में भारत में पीछे से हुई टक्करों में 37,404 लोग मारे गए।'], dead_parked: ['4,486 people were killed hitting parked vehicles in India in 2024.', '2024 में भारत में खड़ी गाड़ियों से टकराकर 4,486 लोग मारे गए।'],
  // Practice list
  pr_h: ['Practise', 'अभ्यास'], pr_p: ['Here the brake works. Press it to stop, then see the clue you could have used. Every road is newly made, so you can’t learn the answers by heart.', 'यहाँ ब्रेक काम करता है। रुकने के लिए ब्रेक दबाएँ, फिर वह इशारा देखें जो पहले मिल सकता था। हर सड़क नई बनती है, इसलिए जवाब रटे नहीं जा सकते।'],
  pr_mix: ['Ride a mix of six', 'मिले-जुले छह रास्ते'], pr_pick: ['Or pick one danger', 'या कोई एक ख़तरा चुनें'], pr_end: ['Practice done', 'अभ्यास पूरा'], pr_end_p: ['You stopped in time on {k} of {n} roads.', 'आप {n} में से {k} सड़कों पर समय से रुके।'],
  // Make a road
  mk_h: ['Turn a crash report into a road', 'दुर्घटना रिपोर्ट से सड़क बनाएँ'], mk_p: ['Write what happened, one crash per line. Ek Second builds that road so riders can practise it.', 'लिखिए कि क्या हुआ, हर दुर्घटना एक लाइन में। Ek Second वही सड़क बना देगा, ताकि लोग उस पर अभ्यास कर सकें।'],
  mk_label: ['Crash reports', 'दुर्घटना रिपोर्ट'], mk_go: ['Build the road', 'सड़क बनाएँ'], mk_try: ['Try an example (made up)', 'एक उदाहरण आज़माएँ (काल्पनिक)'], mk_ride: ['Ride it', 'चलाएँ'], mk_walk: ['Walk it', 'पैदल पार करें'], mk_rideall: ['Ride all {n}', 'सभी {n} चलाएँ'],
  mk_none: ['I couldn’t tell what kind of crash this is. Say who or what was hit, for example “pedestrian”, “parked truck” or “cow”.', 'समझ नहीं आया कि यह किस तरह की दुर्घटना है। लिखें कि टक्कर किससे हुई, जैसे “पैदल यात्री”, “खड़ा ट्रक” या “गाय”।'], mk_empty: ['Write at least one crash first.', 'पहले कम से कम एक दुर्घटना लिखें।'],
  mk_found: ['Found in the text', 'रिपोर्ट से मिला'], mk_checked: ['Checked: the crash happens if you do nothing, and there are {x} s to react.', 'जाँचा गया: कुछ न करने पर टक्कर होती है, और प्रतिक्रिया के लिए {x} सेकंड मिलते हैं।'], mk_unfair: ['This road failed the fairness check, so it can’t be used: {why}', 'यह सड़क निष्पक्षता जाँच में फ़ेल हुई, इसलिए इस्तेमाल नहीं होगी: {why}'],
  f_type: ['crash', 'दुर्घटना'], f_time: ['time', 'समय'], f_weather: ['weather', 'मौसम'], f_env: ['place', 'जगह'], f_kmh: ['speed', 'रफ़्तार'],
  v_night: ['night', 'रात'], v_dusk: ['evening', 'शाम'], v_day: ['day', 'दिन'], v_gold: ['morning sun', 'सुबह की धूप'], v_rain: ['rain', 'बारिश'], v_fog: ['fog', 'कोहरा'], v_market: ['market', 'बाज़ार'], v_school: ['school', 'स्कूल'], v_village: ['village', 'गाँव'], v_highway: ['highway', 'हाईवे'], v_hill: ['hill road', 'पहाड़ी सड़क'],
  // Study
  st_h: ['Take part in the study', 'अध्ययन में हिस्सा लें'], st_p: ['We want to know if practising here really helps riders see danger sooner. You ride eight roads, do a short activity, then ride eight more. It takes about 8 minutes.', 'हम जानना चाहते हैं कि यहाँ अभ्यास करने से क्या सच में ख़तरा जल्दी दिखता है। आप आठ सड़कों पर चलाएँगे, एक छोटी गतिविधि करेंगे, फिर आठ और सड़कों पर चलाएँगे। लगभग 8 मिनट लगेंगे।'],
  st_1: ['A computer picks your activity at random: practice roads or a road-sign quiz.', 'आपकी गतिविधि कंप्यूटर लॉटरी की तरह चुनता है: अभ्यास वाली सड़कें या सड़क-चिह्न क्विज़।'], st_2: ['We save when you braked, your age group and your riding experience. No name, no phone number.', 'हम सिर्फ़ यह सहेजते हैं कि आपने कब ब्रेक लगाया, आपका आयु वर्ग और चलाने का अनुभव। नाम या फ़ोन नंबर नहीं।'], st_3: ['You can stop at any time. Then nothing is counted.', 'आप कभी भी रुक सकते हैं। तब कुछ नहीं गिना जाएगा।'],
  st_age: ['Your age', 'आपकी उम्र'], st_rides: ['How long have you ridden a scooter or motorcycle?', 'आप कितने समय से स्कूटर या मोटरसाइकिल चला रहे हैं?'], st_no: ['I don’t ride', 'नहीं चलाता/चलाती'], st_lt1: ['Under 1 year', '1 साल से कम'], st_15: ['1 to 5 years', '1 से 5 साल'], st_5: ['Over 5 years', '5 साल से ज़्यादा'],
  st_adult: ['I am 18 or older', 'मेरी उम्र 18 साल या ज़्यादा है'], st_agree: ['I agree to take part', 'मैं हिस्सा लेने के लिए सहमत हूँ'], st_go: ['Begin', 'शुरू करें'], st_fill: ['Please answer both questions and tick both boxes.', 'कृपया दोनों सवालों के जवाब दें और दोनों बॉक्स पर निशान लगाएँ।'], st_off: ['The study needs the Ek Second server. Start it with: python server.py', 'अध्ययन के लिए Ek Second सर्वर चाहिए। इसे ऐसे चलाएँ: python server.py'],
  st_warm: ['First, one road to try the controls. It doesn’t count.', 'पहले एक सड़क पर कंट्रोल आज़माएँ। यह गिनी नहीं जाएगी।'], st_part: ['Part {n} of 3', 'भाग {n} / 3'], st_t1: ['First test: eight roads', 'पहला टेस्ट: आठ सड़कें'], st_mid_train: ['Practice: six roads where the brake works', 'अभ्यास: छह सड़कें जहाँ ब्रेक काम करता है'], st_mid_quiz: ['Quiz: what do these signs mean?', 'क्विज़: इन चिह्नों का मतलब क्या है?'], st_t2: ['Last test: eight more roads', 'आख़िरी टेस्ट: आठ और सड़कें'],
  st_done: ['Thank you. Your answers are saved.', 'धन्यवाद। आपके जवाब सहेज लिए गए हैं।'], st_done_p: ['First test: {a}. Last test: {b}.', 'पहला टेस्ट: {a}। आख़िरी टेस्ट: {b}।'], st_offer: ['You had the quiz. Would you like to try the practice roads too?', 'आपको क्विज़ मिली थी। क्या आप अभ्यास वाली सड़कें भी आज़माना चाहेंगे?'], st_next: ['Next person', 'अगला व्यक्ति'], st_phone: ['To use your own phone, join the same Wi-Fi and scan this, or open {url}', 'अपने फ़ोन पर करने के लिए उसी Wi-Fi से जुड़ें और इसे स्कैन करें, या {url} खोलें'], st_fail: ['Could not save. Keep this page open and try again.', 'सहेजा नहीं जा सका। यह पेज खुला रखें और फिर कोशिश करें।'], st_retry: ['Save again', 'फिर से सहेजें'], cont: ['Continue', 'आगे बढ़ें'],
  qz_right: ['Right', 'सही'], qz_wrong: ['It means: {x}', 'इसका मतलब है: {x}'], qz_n: ['Sign {n} of {of}', 'चिह्न {n} / {of}'],
}
