/* Mind Cases: shared ad helper for city.html and daily.html (index.html has its own copy of the ids).
   Real AdMob units. While localStorage "mc_ads_live" is not "1", the plugin shows Google's TEST ads instead
   (safe for testing, earns nothing). Switch on from GitHub: cases/config.json  "adsLive": true  */
(function(){
  const IDS={banner:"ca-app-pub-5697535841849939/6826745601",inter:"ca-app-pub-5697535841849939/3054508205",reward:"ca-app-pub-5697535841849939/5322092243"};
  const live=()=>{try{return localStorage.getItem("mc_ads_live")==="1"}catch(e){return false}};
  const AD=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.AdMob;
  const isPro=()=>{try{return !!(JSON.parse(localStorage.getItem("mindcases_demo_v1"))||{}).pro}catch(e){return false}};
  const lang=()=>{try{return (JSON.parse(localStorage.getItem("mindcases_demo_v1"))||{}).lang||"en"}catch(e){return "en"}};
  const TX={
    en:{fail:"Ad didn't load. Try again in a moment.",no:"Not now"},
    hi:{fail:"विज्ञापन लोड नहीं हुआ। थोड़ी देर में फिर कोशिश करें।",no:"अभी नहीं"},
    mr:{fail:"जाहिरात लोड झाली नाही. थोड्या वेळाने पुन्हा प्रयत्न करा.",no:"आत्ता नको"},
    bn:{fail:"বিজ্ঞাপন লোড হয়নি। একটু পরে আবার চেষ্টা করুন।",no:"এখন না"},
    gu:{fail:"જાહેરાત લોડ ન થઈ. થોડી વારમાં ફરી પ્રયાસ કરો.",no:"હમણાં નહીં"},
    ur:{fail:"اشتہار لوڈ نہیں ہوا۔ تھوڑی دیر میں دوبارہ کوشش کریں۔",no:"ابھی نہیں"},
    ta:{fail:"விளம்பரம் ஏறவில்லை. சிறிது நேரம் கழித்து முயலுங்கள்.",no:"இப்போது வேண்டாம்"},
    te:{fail:"ప్రకటన లోడ్ కాలేదు. కాసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.",no:"ఇప్పుడు కాదు"},
    kn:{fail:"ಜಾಹೀರಾತು ಲೋಡ್ ಆಗಲಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",no:"ಈಗ ಬೇಡ"},
    ml:{fail:"പരസ്യം ലോഡ് ആയില്ല. അൽപം കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കൂ.",no:"ഇപ്പോൾ വേണ്ട"}};
  const tx=k=>(TX[lang()]||TX.en)[k]||TX.en[k];
  let inited=null,rReady=false,iReady=false;
  async function init(){if(!AD)return false;if(!inited)inited=(async()=>{try{await AD.initialize({initializeForTesting:!live()});loadR();loadI();return true}catch(e){return false}})();return inited}
  async function loadR(){try{await AD.prepareRewardVideoAd({adId:IDS.reward,isTesting:!live()});rReady=true}catch(e){rReady=false}}
  async function loadI(){try{await AD.prepareInterstitial({adId:IDS.inter,isTesting:!live()});iReady=true}catch(e){iReady=false}}
  /* rewarded: then() runs only after the ad was fully watched. Pro (and the website, which has no ads) get it free. */
  async function reward(then,toast){
    if(!AD||isPro()){then();return true}
    await init();if(!rReady)await loadR();
    if(!rReady){toast&&toast(tx("fail"));loadR();return false}
    rReady=false;let ok=false;try{const r=await AD.showRewardVideoAd();ok=!!r}catch(e){}
    loadR();if(ok)then();else toast&&toast(tx("fail"));return ok}
  /* full-screen ad, at most once every 3 minutes, never for Pro */
  async function inter(){
    if(!AD||isPro())return;let last=0;try{last=+localStorage.getItem("mc_inter_t")||0}catch(e){}
    if(Date.now()-last<180000)return;
    await init();if(!iReady)return;iReady=false;try{localStorage.setItem("mc_inter_t",String(Date.now()))}catch(e){}
    try{await AD.showInterstitial()}catch(e){}loadI()}
  /* +20 coins for a rewarded ad, once every 3 hours (city coin pill) */
  const CT={en:['🎬 Watch a short ad and get +20 coins?','▶ Watch','Free coins again in {m} min','+20 coins!'],
    hi:['🎬 छोटा विज्ञापन देखें और +20 सिक्के पाएं?','▶ देखें','{m} मिनट बाद फिर मुफ़्त सिक्के','+20 सिक्के!'],
    mr:['🎬 छोटी जाहिरात पहा आणि +20 नाणी मिळवा?','▶ पहा','{m} मिनिटांनी पुन्हा मोफत नाणी','+20 नाणी!'],
    bn:['🎬 ছোট বিজ্ঞাপন দেখে +20 কয়েন নিন?','▶ দেখুন','{m} মিনিট পরে আবার ফ্রি কয়েন','+20 কয়েন!'],
    gu:['🎬 નાની જાહેરાત જુઓ અને +20 સિક્કા મેળવો?','▶ જુઓ','{m} મિનિટ પછી ફરી મફત સિક્કા','+20 સિક્કા!'],
    ur:['🎬 مختصر اشتہار دیکھیں اور +20 سکے پائیں؟','▶ دیکھیں','{m} منٹ بعد پھر مفت سکے','+20 سکے!'],
    ta:['🎬 சிறிய விளம்பரம் பார்த்து +20 நாணயங்கள் பெறவா?','▶ பார்','{m} நிமிடத்தில் மீண்டும் இலவச நாணயங்கள்','+20 நாணயங்கள்!'],
    te:['🎬 చిన్న ప్రకటన చూసి +20 నాణేలు పొందండి?','▶ చూడండి','{m} నిమిషాల తర్వాత మళ్లీ ఉచిత నాణేలు','+20 నాణేలు!'],
    kn:['🎬 ಚಿಕ್ಕ ಜಾಹೀರಾತು ನೋಡಿ +20 ನಾಣ್ಯ ಪಡೆಯಿರಿ?','▶ ನೋಡಿ','{m} ನಿಮಿಷದ ನಂತರ ಮತ್ತೆ ಉಚಿತ ನಾಣ್ಯ','+20 ನಾಣ್ಯ!'],
    ml:['🎬 ചെറിയ പരസ്യം കണ്ട് +20 നാണയം നേടൂ?','▶ കാണൂ','{m} മിനിറ്റിന് ശേഷം വീണ്ടും സൗജന്യ നാണയം','+20 നാണയം!']};
  const COOL=3*3600000;
  function coinOffer(addCoins,toast){
    const c=CT[lang()]||CT.en;let last=0;try{last=+localStorage.getItem('mc_coinad_t')||0}catch(e){}
    const left=COOL-(Date.now()-last);if(left>0){toast&&toast(c[2].replace('{m}',Math.ceil(left/60000)));return}
    if(!AD){return}   /* website: no ads, no free coins */
    let o=document.getElementById('mcCoinAd');if(o)o.remove();o=document.createElement('div');o.id='mcCoinAd';
    o.style.cssText='position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px';
    const b=document.createElement('div');b.style.cssText='background:#1d1630;color:#fff;border:1px solid #ffd678;border-radius:16px;padding:18px;max-width:340px;width:100%;text-align:center;font:600 16px Mukta,sans-serif';
    const p=document.createElement('div');p.textContent=c[0];p.style.marginBottom='14px';
    const y=document.createElement('button');y.textContent=c[1];y.style.cssText='background:#ffd678;color:#2a1a00;border:0;border-radius:999px;padding:10px 22px;font:800 16px Mukta,sans-serif;margin:4px;cursor:pointer';
    const n=document.createElement('button');n.textContent=tx('no');n.style.cssText='background:transparent;color:#ddd;border:1px solid #888;border-radius:999px;padding:10px 18px;font:600 15px Mukta,sans-serif;margin:4px;cursor:pointer';
    b.append(p,y,n);o.append(b);document.body.append(o);
    n.onclick=()=>o.remove();o.onclick=e=>{if(e.target===o)o.remove()};
    y.onclick=async()=>{y.disabled=true;n.disabled=true;await reward(()=>{try{localStorage.setItem('mc_coinad_t',String(Date.now()))}catch(e){}addCoins(20);toast&&toast(c[3])},toast);o.remove()}}
  window.MCAds={has:!!AD,init,reward,inter,isPro,tx,coinOffer};
  if(AD&&!isPro())setTimeout(init,1500);
})();
