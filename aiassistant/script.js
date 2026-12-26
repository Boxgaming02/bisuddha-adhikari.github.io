// Offline assistant. To teach it more, add entries to KB: [keywords, English answer, Nepali answer]
const KB = [
 [["hello","hi","hey","namaste","नमस्ते","नमस्कार"], "Hello! Ask me about Bisuddha’s work or English grammar, or say “quiz me”.", "नमस्ते! विशुद्धको काम वा अंग्रेजी व्याकरणबारे सोध्नुहोस्, वा “क्विज” लेख्नुहोस्।"],
 [["who","bisuddha","about him","about you","introduce","owner","creator","को हुन्","विशुद्ध","बिशुद्ध","परिचय"], "Bisuddha Adhikari is a Grade 12 student from Bharatpur, Chitwan, Nepal, interested in web design and creativity. Bisuddha speaks Nepali and English.", "विशुद्ध अधिकारी भरतपुर, चितवनका कक्षा १२ का विद्यार्थी हुन्। उनको रुचि वेब डिजाइन र सिर्जनात्मक काममा छ। उनी नेपाली र अंग्रेजी बोल्छन्।"],
 [["project","projects","work","built","made","game","games","scoreboard","parivarik","प्रोजेक्ट","परियोजना","काम","खेल"], "Bisuddha has built Hamro Parivarik Quiz 2083, a family quiz app with a live 4-team scoreboard, as well as browser games. See the Projects section of the portfolio.", "विशुद्धले ४ टोलीको लाइभ स्कोरबोर्ड भएको पारिवारिक क्विज एप “हाम्रो पारिवारिक क्विज २०८३” र ब्राउजर खेलहरू बनाएका छन्। पोर्टफोलियोको Projects खण्ड हेर्नुहोस्।"],
 [["certificate","certificates","achievement","achievements","प्रमाणपत्र","उपलब्धि"], "The portfolio lists 11 certificates. Open its Certificates section to see them.", "पोर्टफोलियोमा ११ वटा प्रमाणपत्र छन्। Certificates खण्ड खोलेर हेर्नुहोस्।"],
 [["contact","email","reach","message him","सम्पर्क","इमेल"], "Use the Contact section of the portfolio.", "पोर्टफोलियोको Contact खण्ड प्रयोग गर्नुहोस्।"],
 [["noun","नाम"], "A noun names a person, place, thing or idea. Example: Sita, school, book, honesty.", "नाम (noun) ले व्यक्ति, ठाउँ, वस्तु वा विचारलाई जनाउँछ। जस्तै: सीता, विद्यालय, किताब, इमानदारी।"],
 [["pronoun","सर्वनाम"], "A pronoun is used in place of a noun. Example: he, she, it, they.", "सर्वनाम (pronoun) नामको सट्टामा प्रयोग हुन्छ। जस्तै: he, she, it, they।"],
 [["verb","क्रिया"], "A verb shows an action or a state. Example: run, eat, is.", "क्रिया (verb) ले काम वा अवस्था जनाउँछ। जस्तै: run, eat, is।"],
 [["adjective","विशेषण"], "An adjective describes a noun or pronoun. Example: a red flower.", "विशेषण (adjective) ले नाम वा सर्वनामको विशेषता बताउँछ। जस्तै: a red flower।"],
 [["adverb","क्रियाविशेषण"], "An adverb describes a verb, adjective or another adverb. Example: She runs quickly.", "क्रियाविशेषण (adverb) ले क्रिया, विशेषण वा अर्को क्रियाविशेषणबारे बताउँछ। जस्तै: She runs quickly।"],
 [["preposition"], "A preposition shows how a noun relates to another word. Example: in, on, at, under.", "Preposition ले नामको अरू शब्दसँगको सम्बन्ध देखाउँछ। जस्तै: in, on, at, under।"],
 [["conjunction","संयोजक"], "A conjunction joins words or sentences. Example: and, but, because.", "संयोजक (conjunction) ले शब्द वा वाक्य जोड्छ। जस्तै: and, but, because।"],
 [["article","articles","a an the"], "Use “a” before a consonant sound and “an” before a vowel sound: a book, a university, an egg, an hour. Use “the” for a particular thing.", "व्यञ्जन ध्वनि अघि “a” र स्वर ध्वनि अघि “an” लाग्छ: a book, a university, an egg, an hour। निश्चित वस्तुका लागि “the” लाग्छ।"],
 [["tense","tenses","काल"], "There are three main tenses:\nPresent: I eat.\nPast: I ate.\nFuture: I will eat.", "मुख्य तीन काल हुन्छन्:\nवर्तमान: I eat.\nभूत: I ate.\nभविष्यत्: I will eat."],
 [["active","passive","voice","वाच्य"], "Active: Ram writes a letter.\nPassive: A letter is written by Ram.", "Active: Ram writes a letter.\nPassive: A letter is written by Ram.\nPassive मा कर्म अगाडि आउँछ र क्रिया be + past participle हुन्छ।"],
 [["their","there","they’re","theyre"], "Their: belonging to them. There: that place. They’re: they are.", "Their: उनीहरूको। There: त्यहाँ। They’re: they are।"]
];
const QUIZ = [
 ["Which word is a noun?","कुन शब्द नाम (noun) हो?",["quickly","school","run"],1,"A school is a place.","School ठाउँ हो।"],
 ["Choose the article: ___ hour","सही article छान्नुहोस्: ___ hour",["a","an","the only"],1,"“Hour” starts with a vowel sound.","“Hour” स्वर ध्वनिबाट सुरु हुन्छ।"],
 ["She ___ to school every day.","She ___ to school every day.",["go","goes","going"],1,"With “she”, the present verb takes -es.","“She” सँग वर्तमानकालको क्रियामा -es लाग्छ।"],
 ["What is the past tense of “eat”?","“eat” को भूतकाल के हो?",["eated","eaten","ate"],2,"Eat, ate, eaten.","Eat, ate, eaten।"],
 ["Which word is an adjective?","कुन शब्द विशेषण (adjective) हो?",["beautiful","sing","slowly"],0,"It describes a noun.","यसले नामको विशेषता बताउँछ।"],
 ["They ___ playing now.","They ___ playing now.",["is","am","are"],2,"“They” takes “are”.","“They” सँग “are” लाग्छ।"]
];
const $ = id => document.getElementById(id);
let qi = 0, score = 0, speaking = null, ne = false;
const isNepali = t => /[\u0900-\u097F]/.test(t);
const toNepali = n => String(n).replace(/\d/g,d=>"०१२३४५६७८९"[d]);

// Calculator (no eval). Returns null when the text is not a calculation.
function calculate(text){
  let s=text.toLowerCase().replace(/[०-९]/g,d=>"०१२३४५६७८९".indexOf(d))
    .replace(/(\d),(?=\d)/g,"$1").replace(/प्रतिशत|percent/g,"%")
    .replace(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)/g,"(($1/100)*$2)")
    .replace(/(\d+(?:\.\d+)?)\s*को\s*(\d+(?:\.\d+)?)\s*%/g,"(($2/100)*$1)")
    .replace(/square root( of)?|sqrt|वर्गमूल/g,"√")
    .replace(/plus|जोड/g,"+").replace(/minus|घटाउ|−/g,"-")
    .replace(/multiplied by|times|गुणा|×/g,"*").replace(/divided by|भाग|÷/g,"/")
    .replace(/(\d)\s*x\s*(?=\d)/g,"$1*")
    .replace(/what is|what's|calculate|solve|how much is|please|कति|हुन्छ|हो|[=?।]/g," ").trim();
  if(!/^[\d\s.+\-*\/^()√]+$/.test(s)||!/\d/.test(s)||!/[+\-*\/^√]/.test(s))return null;
  const t=s.match(/\d*\.?\d+|\S/g);let i=0;
  const atom=()=>{const x=t[i++];
    if(x==="(") {const v=sum();if(t[i++]!==")")throw 0;return v}
    if(x==="√")return Math.sqrt(atom());
    const v=Number(x);if(x===undefined||isNaN(v))throw 0;return v};
  const power=()=>{const v=atom();if(t[i]==="^"){i++;return v**unary()}return v};
  const unary=()=>{if(t[i]==="-"){i++;return -unary()}if(t[i]==="+"){i++;return unary()}return power()};
  const product=()=>{let v=unary();while(t[i]==="*"||t[i]==="/"){const o=t[i++],r=unary();v=o==="*"?v*r:v/r}return v};
  function sum(){let v=product();while(t[i]==="+"||t[i]==="-"){const o=t[i++],r=product();v=o==="+"?v+r:v-r}return v}
  try{const v=sum();if(i<t.length)throw 0;
    if(!Number.isFinite(v))return ne?"यो गणना गर्न मिल्दैन।":"That can’t be calculated.";
    const r=+v.toPrecision(12);return ne?`उत्तर: ${toNepali(r)}`:`Answer: ${r}`;
  }catch{return null}
}

// Allow small typos in longer English words; Nepali words may carry endings (प्रोजेक्टहरू)
function distance(a,b){let r=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=r[0];r[0]=i;for(let j=1;j<=b.length;j++){const t=r[j];r[j]=Math.min(r[j]+1,r[j-1]+1,p+(a[i-1]!==b[j-1]));p=t}}return r[b.length]}
const same=(w,k)=>w===k||(isNepali(k)&&k.length>=3&&w.startsWith(k))||(!isNepali(k)&&k.length>=5&&!/\d/.test(k)&&distance(w,k)<=(k.length>=8?2:1));
function answer(text){
  const sumResult=calculate(text);
  if(sumResult) return sumResult;
  const words=text.toLowerCase().match(/[a-z0-9’\u0900-\u0963\u0966-\u097F]+/g)||[];
  const scored=KB.map(([keys,en,np])=>[keys.reduce((n,k)=>{const p=k.split(" ");return n+(p.every(x=>words.some(w=>same(w,x)))?p.length*(k==="who"?1:2):0)},0),ne?np:en]).sort((x,y)=>y[0]-x[0]);
  if(!scored[0][0]) return ne?"मलाई यो अझै थाहा छैन। म अफलाइन काम गर्छु।":"I don’t know that yet. I work offline, so I only know a limited set of things.";
  return scored.filter(q=>q[0]===scored[0][0]).slice(0,2).map(q=>q[1]).join("\n\n");
}

const speakable = t => t.replace(/\+/g," plus ").replace(/=/g," equals ");

function stop(){window.speechSynthesis?.cancel();if(speaking){speaking.textContent=speaking.dataset.label;speaking=null}}
function readButton(text){
  const b=document.createElement("button");b.type="button";b.textContent=b.dataset.label=isNepali(text)?"सुन्नुहोस्":"Read aloud";
  b.onclick=()=>{
    if(!("speechSynthesis" in window)){b.textContent="This browser can’t read aloud";return}
    const again=speaking===b;stop();if(again)return;
    const u=new SpeechSynthesisUtterance(speakable(text));u.lang=isNepali(text)?"ne-NP":"en-US";u.rate=0.95;
    if(isNepali(text)){const v=speechSynthesis.getVoices();const voice=v.find(x=>x.lang.startsWith("ne"))||v.find(x=>x.lang.startsWith("hi"));if(voice){u.voice=voice;u.lang=voice.lang}}
    u.onend=u.onerror=()=>{if(speaking===b){b.textContent=b.dataset.label;speaking=null}};
    speaking=b;b.textContent=isNepali(text)?"रोक्नुहोस्":"Stop";speechSynthesis.speak(u);
  };
  return b;
}
function add(text,me){
  const d=document.createElement("div");d.className="msg"+(me?" me":"");d.textContent=text;
  if(!me){const t=document.createElement("div");t.className="tools";t.append(readButton(text));d.append(t)}
  $("chat").append(d);d.scrollIntoView({block:"nearest"});return d;
}
function ask(){
  if(qi>=QUIZ.length){add(ne?`क्विज सकियो। तपाईंको अंक: ${toNepali(QUIZ.length)} मा ${toNepali(score)}।`:`Quiz finished. You scored ${score} out of ${QUIZ.length}.`);qi=score=0;return}
  const [en,np,options,right,why,whyNe]=QUIZ[qi];
  const d=add(ne?`प्रश्न ${toNepali(qi+1)}: ${np}\nविकल्प: ${options.join(", ")}`:`Question ${qi+1}: ${en}\nOptions: ${options.join(", ")}.`);
  options.forEach((o,i)=>{
    const b=document.createElement("button");b.type="button";b.textContent=o;b.className="opt";
    b.onclick=()=>{d.querySelectorAll(".opt").forEach(x=>x.disabled=true);add(o,true);
      if(i===right)score++;
      add(ne?`${i===right?"सही!":"मिलेन। सही उत्तर: "+options[right]+"।"} ${whyNe}`:`${i===right?"Correct!":"Not quite. The answer is "+options[right]+"."} ${why}`);qi++;ask()};
    d.lastChild.append(b);
  });
}
function send(text){
  stop();add(text,true);ne=isNepali(text);
  if(/\bquiz\b|test me|क्विज/i.test(text)){qi=score=0;ask()}else add(answer(text));
}
$("form").onsubmit=e=>{e.preventDefault();const t=$("q").value.trim();if(t){$("q").value="";send(t)}};
["Who is Bisuddha?","What projects?","What is a noun?","Explain tenses","विशुद्ध को हुन्?","Quiz me"].forEach(t=>{
  const b=document.createElement("button");b.type="button";b.textContent=t;b.onclick=()=>send(t);$("chips").append(b)});
function theme(dark){document.documentElement.dataset.theme=dark?"dark":"light";$("theme").textContent=dark?"Light mode":"Dark mode"}
theme(matchMedia("(prefers-color-scheme: dark)").matches);
$("theme").onclick=()=>theme(document.documentElement.dataset.theme!=="dark");
add("Hello! Ask me about Bisuddha’s work or English grammar, in English or नेपाली.");
