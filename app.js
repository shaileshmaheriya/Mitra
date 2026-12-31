
"use strict";

/* ============================================================
   state
   ============================================================ */
var S = {
  level: "Intermediate",
  strict: "normal",
  voice: "airy",
  voicePicked: false,
  rate: 1,
  lang: "none",           // mother tongue for explanations
  speakFix: false,
  wake: false,
  mute: false,
  hands: false,
  scenario: "free",
  focus: null,            // {id,title}
  screen: "talk",
  learnTab: "course",
  coach: "art",
  coachPicked: false,
  onboarded: false,
  turns: [],              // {role:'user'|'coach', text}
  stats: {sent:0, clean:0, days:[], rules:{}},
  journal: [],            // {wrong,right,rule,why,ts}
  done: {}                // completed lesson ids
};

var LANGS = [
  {v:"none", n:"English only"},
  {v:"Hindi", n:"हिन्दी Hindi"},
  {v:"Tamil", n:"தமிழ் Tamil"},
  {v:"Telugu", n:"తెలుగు Telugu"},
  {v:"Bengali", n:"বাংলা Bengali"},
  {v:"Marathi", n:"मराठी Marathi"},
  {v:"Gujarati", n:"ગુજરાતી Gujarati"},
  {v:"Kannada", n:"ಕನ್ನಡ Kannada"},
  {v:"Malayalam", n:"മലയാളം Malayalam"},
  {v:"Punjabi", n:"ਪੰਜਾਬੀ Punjabi"},
  {v:"Odia", n:"ଓଡ଼ିଆ Odia"},
  {v:"Urdu", n:"اردو Urdu"},
  {v:"Arabic", n:"العربية Arabic"},
  {v:"Spanish", n:"Español Spanish"},
  {v:"Portuguese", n:"Português"},
  {v:"Indonesian", n:"Bahasa Indonesia"},
  {v:"Vietnamese", n:"Tiếng Việt"},
  {v:"Japanese", n:"日本語 Japanese"},
  {v:"Korean", n:"한국어 Korean"},
  {v:"Chinese", n:"中文 Chinese"}
];

var dict = null, tts = null, sample = null, db = null, userNs = null, uid = null;
var listening = false, busy = false, buffer = "", silenceTimer = null;
var autoRestartOk = true;

/* ============================================================
   content
   ============================================================ */
var SCENARIOS = [
  {id:"free",      label:"Free talk",     open:"Let's start easy — tell me, how was your day today?"},
  {id:"smalltalk", label:"Small talk",    open:"Hey! Nice to see you. So, what do you usually do on the weekend?"},
  {id:"interview", label:"Job interview", open:"Good morning, thanks for coming in. Could you tell me a little about yourself?"}
];

/* structured course: 5 stages, 8 lessons each */
var COURSE = [
 {st:"Stage 1 · Survival English", sub:"Say your first real sentences", items:[
  {id:"c101", t:"Greet & introduce yourself", goal:"Say who you are with confidence.",
   p:["Hi, I'm Rahul. Nice to meet you.","I'm from Pune, but I live in Bangalore now.","I work as a software engineer.","And you? What do you do?"],
   task:"Introduce yourself to me in five sentences."},
  {id:"c102", t:"Numbers, time & money", goal:"Say times, prices and dates clearly.",
   p:["It's a quarter past seven.","The meeting is on the twelfth of March.","That costs two hundred and fifty rupees.","Can you give me your number?"],
   task:"Tell me your daily timetable with exact times."},
  {id:"c103", t:"Family & home", goal:"Describe the people and place around you.",
   p:["There are five of us in my family.","My elder sister is a teacher.","We live in a two-bedroom flat.","Our house is near the railway station."],
   task:"Describe your family and your home to me."},
  {id:"c104", t:"Your daily routine", goal:"Use the present simple naturally.",
   p:["I usually get up at six.","I leave for work around nine.","I hardly ever watch TV on weekdays.","On Sundays I relax at home."],
   task:"Tell me everything you do from morning to night."},
  {id:"c105", t:"Asking simple questions", goal:"Build correct questions, not statements.",
   p:["Where do you live?","How long does it take?","What time does the shop open?","Could you say that again, please?"],
   task:"Ask me ten questions about my life."},
  {id:"c106", t:"Likes & dislikes", goal:"Give opinions about everyday things.",
   p:["I really enjoy listening to music.","I'm not very keen on spicy food.","I'd rather stay in tonight.","I can't stand traffic jams."],
   task:"Tell me five things you love and five you hate."},
  {id:"c107", t:"Shopping", goal:"Buy things without freezing.",
   p:["How much is this one?","Do you have it in a larger size?","That's a bit too expensive for me.","I'll take it, thanks."],
   task:"Buy a phone from me. I am the shopkeeper."},
  {id:"c108", t:"Asking for directions", goal:"Ask and understand the answer.",
   p:["Excuse me, how do I get to the station?","Is it within walking distance?","Take the second left after the signal.","It's opposite the bank."],
   task:"Ask me the way to the airport, then repeat my directions back."}
 ]},
 {st:"Stage 2 · Everyday conversation", sub:"Talk about your life easily", items:[
  {id:"c201", t:"Small talk that doesn't die", goal:"Keep a conversation going for two minutes.",
   p:["So, how's it going?","Any plans for the weekend?","That sounds interesting — tell me more.","Same here, actually."],
   task:"Make small talk with me for two minutes without stopping."},
  {id:"c202", t:"Ordering food", goal:"Order confidently in a restaurant.",
   p:["Could we see the menu, please?","I'll have the chicken biryani.","Is this dish very spicy?","Could we get the bill, please?"],
   task:"Order a full dinner from me, the waiter."},
  {id:"c203", t:"Travel & transport", goal:"Handle tickets, platforms and delays.",
   p:["One return ticket to Chennai, please.","Which platform does it leave from?","Is this seat taken?","The flight has been delayed by an hour."],
   task:"Book a train ticket and ask three questions."},
  {id:"c204", t:"Talking about the past", goal:"Use past simple without slipping.",
   p:["Last weekend I went to my cousin's wedding.","We didn't stay long because it was raining.","It was the best trip I've ever had.","Did you enjoy it?"],
   task:"Tell me in detail what you did last weekend."},
  {id:"c205", t:"Future plans", goal:"Separate will, going to and present continuous.",
   p:["I'm meeting my manager tomorrow.","I'm going to apply for a new job.","I'll let you know as soon as I hear.","By next year I'll have finished the course."],
   task:"Tell me your plans for the next six months."},
  {id:"c206", t:"On the phone", goal:"Survive a call you can't see.",
   p:["Hello, may I speak to Mr Sharma, please?","Sorry, the line is breaking up.","Could you hold on a second?","I'll call you back in ten minutes."],
   task:"Call me to complain about a late delivery."},
  {id:"c207", t:"Health & problems", goal:"Explain what's wrong.",
   p:["I've had a headache since yesterday.","It hurts when I move my arm.","I think I've caught a cold.","How often should I take this?"],
   task:"You are at the doctor. Describe your symptoms to me."},
  {id:"c208", t:"Describing people & things", goal:"Use adjectives in the right order.",
   p:["She's tall, with short curly hair.","It's a small black leather bag.","He's quite easy-going.","It looks a bit like a tablet, only smaller."],
   task:"Describe three people you know, in detail."}
 ]},
 {st:"Stage 3 · English at work", sub:"Be clear in the office", items:[
  {id:"c301", t:"Professional introduction", goal:"A 60-second self-introduction.",
   p:["I've been working in data analytics for four years.","Currently I'm handling the reporting side.","Before that I was with an insurance firm.","I'm looking to move into product."],
   task:"Give me your 60-second professional introduction."},
  {id:"c302", t:"Daily stand-up update", goal:"Report progress in three sentences.",
   p:["Yesterday I finished the login module.","Today I'm working on the payment flow.","I'm blocked on the API credentials.","I should have it done by Thursday."],
   task:"Give me your stand-up update for today."},
  {id:"c303", t:"Meetings: agree & disagree", goal:"Push back without sounding rude.",
   p:["That's a fair point, but I see it differently.","I'm not entirely convinced, to be honest.","Could we come back to that later?","So, just to confirm — we're going ahead?"],
   task:"Disagree with me politely three times."},
  {id:"c304", t:"Explaining your work", goal:"Explain something technical simply.",
   p:["Basically, it works like this.","Let me walk you through it step by step.","In other words, it saves us two days a week.","Does that make sense so far?"],
   task:"Explain what you do at work to a ten-year-old."},
  {id:"c305", t:"Short presentations", goal:"Open, deliver and close.",
   p:["Today I'd like to talk about three things.","Firstly… secondly… and finally…","As you can see from this slide…","To sum up, the main point is…"],
   task:"Give me a two-minute presentation about your city."},
  {id:"c306", t:"Asking for help", goal:"Ask without sounding helpless.",
   p:["Do you have a minute?","I'm a bit stuck on this — could you take a look?","Would it be possible to extend the deadline?","Thanks, that really helps."],
   task:"Ask me for help with three different work problems."},
  {id:"c307", t:"Handling customers", goal:"Calm an unhappy person.",
   p:["I'm sorry for the inconvenience.","Let me check that for you right away.","I completely understand your frustration.","I'll make sure this is sorted today."],
   task:"I am an angry customer. Handle me."},
  {id:"c308", t:"Deadlines & negotiation", goal:"Say no and still look good.",
   p:["I'd love to help, but my plate is full this week.","Could we push it to Monday?","If I take this on, something else will slip.","Let's find a middle ground."],
   task:"Negotiate a later deadline with me."}
 ]},
 {st:"Stage 4 · Confidence", sub:"Speak without fear", items:[
  {id:"c401", t:"Giving strong opinions", goal:"State and defend a view.",
   p:["Personally, I believe that…","The main reason is…","For instance, in my own experience…","That said, I can see the other side."],
   task:"Argue that remote work is better than office work."},
  {id:"c402", t:"Telling a story", goal:"Hold someone's attention for a minute.",
   p:["You won't believe what happened to me.","So there I was, standing in the rain…","And then, out of nowhere…","Anyway, long story short…"],
   task:"Tell me the funniest thing that ever happened to you."},
  {id:"c403", t:"Interview answers", goal:"Answer the five classic questions.",
   p:["My biggest strength is that I stay calm under pressure.","One area I'm working on is delegating more.","I'm looking for a role where I can grow.","In five years I'd like to be leading a team."],
   task:"I'll interview you. Answer in full sentences."},
  {id:"c404", t:"Complaining politely", goal:"Complain and still get help.",
   p:["I'm afraid there's a problem with my order.","This isn't quite what I expected.","I'd appreciate it if you could look into it.","Who should I speak to about this?"],
   task:"Complain to me about a hotel room."},
  {id:"c405", t:"Explaining a process", goal:"Use sequencing words properly.",
   p:["First of all, you need to…","Once that's done, the next step is…","Make sure you don't skip this part.","Finally, check everything twice."],
   task:"Teach me how to cook your favourite dish."},
  {id:"c406", t:"Talking to strangers", goal:"Start a conversation from nothing.",
   p:["Is this seat free?","Lovely weather today, isn't it?","Are you here for the conference too?","Sorry, I didn't catch your name."],
   task:"Start a conversation with me at a bus stop."},
  {id:"c407", t:"Hosting a call", goal:"Run a meeting in English.",
   p:["Shall we get started?","Can everyone hear me alright?","Let's go round the table.","I'll send the notes after the call."],
   task:"Run a five-minute project call with me."},
  {id:"c408", t:"Saying no", goal:"Refuse clearly and kindly.",
   p:["I appreciate the offer, but I'll pass this time.","Unfortunately, that won't work for me.","Can I get back to you on that?","I'd rather not, if you don't mind."],
   task:"Say no to five different requests from me."}
 ]},
 {st:"Stage 5 · Fluency & polish", sub:"Sound natural, not translated", items:[
  {id:"c501", t:"Everyday idioms", goal:"Use idioms correctly, not randomly.",
   p:["It's a piece of cake.","Let's play it by ear.","I'm on the fence about it.","That's easier said than done."],
   task:"Use five idioms naturally in a conversation with me."},
  {id:"c502", t:"Contractions & fast speech", goal:"Stop sounding like a textbook.",
   p:["I'd've told you if I'd known.","What're you up to?","Gonna grab a coffee — want one?","I dunno, maybe."],
   task:"Repeat my sentences using contractions."},
  {id:"c503", t:"Debating a topic", goal:"Hold a position under pressure.",
   p:["I take your point, however…","There's no evidence for that, though.","Let's be realistic about this.","We'll have to agree to disagree."],
   task:"Debate with me: should exams be abolished?"},
  {id:"c504", t:"Summarising", goal:"Say a lot in a few words.",
   p:["In a nutshell, the project is behind.","The key takeaway is…","To put it simply…","So what you're saying is…"],
   task:"Summarise a film you watched in 30 seconds."},
  {id:"c505", t:"Tone & politeness", goal:"Same words, different feeling.",
   p:["I was wondering if you might be able to help.","Would you mind terribly…","To be perfectly honest with you…","With all due respect…"],
   task:"Ask me the same favour in three levels of politeness."},
  {id:"c506", t:"Pronunciation & stress", goal:"Be understood the first time.",
   p:["I didn't say he stole it. (stress a different word each time)","Thirty or thirteen?","Wanted — two syllables plus 'id'.","Think, this, those — tongue to the teeth."],
   task:"Repeat these sentences and I'll tell you what to fix."},
  {id:"c507", t:"Public speaking", goal:"Speak to a group without panic.",
   p:["Good morning, everyone. Thank you for coming.","I'd like to begin with a question.","Let me give you an example.","Thank you — I'm happy to take questions."],
   task:"Give me a three-minute speech on any topic."},
  {id:"c508", t:"Free flow", goal:"Ten minutes, no stopping.",
   p:["Hmm, let me think about that for a second.","How can I put this…","Actually, that reminds me of something.","Where was I? Oh yes."],
   task:"Let's just talk for ten minutes about anything."}
 ]}
];

var GRAMMAR = [
 {g:"Tenses", items:[
  {id:"pres-simple", t:"Present Simple", r:"For habits, routines and facts. Add -s / -es with he, she, it.",
   ex:["I work in a bank.","She works in a bank.","The sun rises in the east."], m:"He work here. → He works here."},
  {id:"pres-cont", t:"Present Continuous", r:"am / is / are + verb-ing. For actions happening now or around now.",
   ex:["I am eating lunch right now.","They are learning English this year."], m:"I am knowing him. → I know him. (state verbs take no -ing)"},
  {id:"pres-perf", t:"Present Perfect", r:"have / has + past participle. Past action with a result now, or experience with no fixed time.",
   ex:["I have finished my work.","She has visited London twice."], m:"I have gone to Delhi yesterday. → I went to Delhi yesterday."},
  {id:"pres-perf-cont", t:"Present Perfect Continuous", r:"have / has been + verb-ing. An action that started in the past and still continues.",
   ex:["I have been waiting for two hours.","He has been working here since 2019."], m:"I am working here since 2019. → I have been working here since 2019."},
  {id:"past-simple", t:"Past Simple", r:"Finished action at a finished time. Regular verbs take -ed.",
   ex:["I called him yesterday.","We went to the beach last Sunday."], m:"I didn't went. → I didn't go."},
  {id:"past-cont", t:"Past Continuous", r:"was / were + verb-ing. A longer past action, often interrupted by a shorter one.",
   ex:["I was cooking when the phone rang.","They were sleeping at 11 p.m."], m:"While I cooked, he came. → While I was cooking, he came."},
  {id:"past-perf", t:"Past Perfect", r:"had + past participle. The earlier of two past actions.",
   ex:["The train had left before I reached the station."], m:"The train left before I had reached. → The train had left before I reached."},
  {id:"future", t:"Future: will / going to", r:"will = decision now, promise, prediction. going to = plan already made, or clear evidence.",
   ex:["I'll help you with that.","I'm going to start a course next month.","Look at those clouds — it's going to rain."], m:"I will go to market, I already planned. → I'm going to go to the market."},
  {id:"future-cont", t:"Future Continuous & Perfect", r:"will be + verb-ing = in progress later. will have + past participle = finished before a future time.",
   ex:["This time tomorrow I'll be flying to Dubai.","By June I will have completed the course."], m:"Till June I will complete it. → By June I will have completed it."}
 ]},
 {g:"Nouns & articles", items:[
  {id:"articles", t:"a / an / the", r:"a / an = one of many, first mention. the = we both know which one. No article for general plurals and most uncountables.",
   ex:["I bought a book. The book is about India.","She is an engineer.","I like music. (not 'the music')"], m:"I am going to office. → I am going to the office."},
  {id:"count", t:"Countable & uncountable", r:"Uncountable nouns have no plural and take much / a little: information, advice, furniture, luggage, equipment, news, work, bread.",
   ex:["He gave me some good advice.","I need more information."], m:"I have many informations. → I have a lot of information."},
  {id:"plurals", t:"Plurals", r:"Most add -s. Watch irregulars and -y → -ies.",
   ex:["one child → two children","one city → three cities","one person → many people"], m:"Three childrens. → Three children."},
  {id:"quant", t:"Some, any, much, many", r:"some in positives and offers; any in negatives and questions; many + countable; much + uncountable; a lot of for both.",
   ex:["I have some questions.","Do you have any sugar?","There isn't much time."], m:"I don't have some money. → I don't have any money."},
  {id:"poss", t:"Possessives", r:"'s for people and animals; of for things. its = belonging to it; it's = it is.",
   ex:["Ravi's car","the roof of the house","The dog wagged its tail."], m:"Its a good idea. → It's a good idea."}
 ]},
 {g:"Verbs & modals", items:[
  {id:"modals", t:"Can, could, may, might", r:"can = ability / informal permission. could = past ability, polite request. may / might = possibility, formal permission.",
   ex:["Can you drive?","Could you repeat that, please?","It might rain later."], m:"Can you to help me? → Can you help me?"},
  {id:"obligation", t:"Must, have to, should", r:"must / have to = necessary. should = advice. mustn't = forbidden; don't have to = not necessary.",
   ex:["I have to finish this today.","You should see a doctor.","You mustn't park here."], m:"You should to rest. → You should rest."},
  {id:"gerinf", t:"Gerunds vs infinitives", r:"enjoy, avoid, finish, suggest, mind + -ing. want, decide, hope, need, plan + to + verb. After prepositions always use -ing.",
   ex:["I enjoy reading.","I want to learn French.","She is good at singing."], m:"I enjoy to read. → I enjoy reading."},
  {id:"passive", t:"Passive voice", r:"be + past participle. Use when the doer is unknown or unimportant.",
   ex:["The report was sent yesterday.","English is spoken all over the world."], m:"The work is complete by me. → The work was completed by me."},
  {id:"usedto", t:"Used to & would", r:"used to + verb = past habit that stopped. be used to + -ing = familiar with something.",
   ex:["I used to play cricket every evening.","I'm used to waking up early now."], m:"I am used to play cricket. → I used to play cricket."},
  {id:"phrasal", t:"Everyday phrasal verbs", r:"Verb + particle with a new meaning. Learn them as whole phrases.",
   ex:["Could you look after my bag?","The meeting was called off.","I came across an old photo."], m:"Switch off it. → Switch it off."}
 ]},
 {g:"Sentence building", items:[
  {id:"sva", t:"Subject–verb agreement", r:"Singular subject takes a singular verb. Words between the subject and verb do not change it.",
   ex:["The list of items is on the table.","Everyone has arrived."], m:"The list of items are ready. → The list of items is ready."},
  {id:"order", t:"Word order", r:"Subject + verb + object. Adverbs of frequency go before the main verb but after 'be'.",
   ex:["I always drink tea in the morning.","She is always late."], m:"I drink always tea. → I always drink tea."},
  {id:"linkers", t:"Linking words", r:"Join ideas: and, but, so, because, although, however, therefore, in addition.",
   ex:["I was tired, so I went to bed early.","Although it was raining, we played."], m:"Although it was raining, but we played. → Although it was raining, we played."},
  {id:"relative", t:"Relative clauses", r:"who = people, which = things, that = both, where = places.",
   ex:["The man who called you is waiting.","This is the house where I grew up."], m:"The man which called you. → The man who called you."},
  {id:"cond", t:"Conditionals", r:"0: if + present, present. 1: if + present, will. 2: if + past, would. 3: if + had + p.p., would have + p.p.",
   ex:["If you heat ice, it melts.","If it rains, I will stay home.","If I had time, I would travel.","If I had studied, I would have passed."], m:"If I will go, I will call you. → If I go, I will call you."},
  {id:"reported", t:"Reported speech", r:"Move the tense one step back and change pronouns and time words.",
   ex:["\"I am busy.\" → He said he was busy.","\"I will call.\" → She said she would call."], m:"He said me that. → He told me that."},
  {id:"tags", t:"Question tags", r:"Positive sentence takes a negative tag, and the opposite.",
   ex:["You're coming, aren't you?","She doesn't smoke, does she?"], m:"You are coming, isn't it? → You are coming, aren't you?"}
 ]},
 {g:"Prepositions", items:[
  {id:"prep-time", t:"Prepositions of time", r:"in + months, years, long periods. on + days and dates. at + clock times and festivals.",
   ex:["in July, in 2026","on Monday, on 5th May","at 7 o'clock, at night"], m:"I will come in Monday. → I will come on Monday."},
  {id:"prep-place", t:"Prepositions of place", r:"in = inside something. on = on a surface. at = at a point or an event.",
   ex:["in the room","on the table","at the bus stop"], m:"I am in the bus stop. → I am at the bus stop."},
  {id:"prep-dep", t:"Verb + preposition pairs", r:"Some verbs always take a fixed preposition. Learn the pair together.",
   ex:["depend on","listen to","wait for","good at","married to","discuss (no preposition)"], m:"Let's discuss about the plan. → Let's discuss the plan."}
 ]},
 {g:"Questions & answers", items:[
  {id:"questions", t:"Making questions", r:"Yes/No: auxiliary + subject + verb. Wh-: question word + auxiliary + subject + verb.",
   ex:["Do you like coffee?","Where did you go yesterday?"], m:"Where you went? → Where did you go?"},
  {id:"negatives", t:"Negatives", r:"Use do / does / did + not + base verb. Never add -ed or -s after 'did' or 'does'.",
   ex:["He doesn't work on Sundays.","We didn't understand the question."], m:"He doesn't works. → He doesn't work."},
  {id:"short", t:"Short answers", r:"Answer with the same auxiliary, not just yes or no.",
   ex:["Do you play chess? — Yes, I do.","Have you eaten? — No, I haven't."], m:"Yes, I am play. → Yes, I do."}
 ]},
 {g:"Speaking skills", items:[
  {id:"fillers", t:"Thinking time & fillers", r:"Natural ways to pause instead of freezing or saying 'ahh'.",
   ex:["That's a good question, let me think…","Well, it depends.","How can I put it…"], m:"Long silence → use a filler phrase and keep going."},
  {id:"polite", t:"Polite requests", r:"Could / Would you mind sound softer than 'Give me'.",
   ex:["Could you send me the file, please?","Would you mind opening the window?","I was wondering if you could help."], m:"Give me the file. → Could you send me the file, please?"},
  {id:"agree", t:"Agreeing & disagreeing", r:"Soften disagreement so it does not sound rude.",
   ex:["Absolutely, I agree.","That's a fair point, but…","I see what you mean, however…"], m:"You are wrong. → I see your point, but I look at it differently."},
  {id:"clarify", t:"Asking to repeat", r:"Useful when you do not understand in a real conversation.",
   ex:["Sorry, could you say that again?","Do you mean…?","I didn't catch that."], m:"Repeat again. → Could you repeat that, please?"},
  {id:"pron", t:"Pronunciation & stress", r:"Stress the important word. Mind -ed endings (/t/, /d/, /ɪd/) and the th sound.",
   ex:["I WANTED to call you. (wanted = want-id)","think / this — tongue between the teeth."], m:"Flat, equal stress on every word makes speech hard to follow."}
 ]}
];

/* ============================================================
   tiny helpers
   ============================================================ */
function $(id){ return document.getElementById(id); }
function el(tag, cls, txt){
  var n = document.createElement(tag);
  if(cls) n.className = cls;
  if(txt !== undefined && txt !== null) n.textContent = String(txt);
  return n;
}
function toast(msg){
  var t = $("toast"); t.textContent = msg; t.classList.add("on");
  clearTimeout(t._t); t._t = setTimeout(function(){ t.classList.remove("on"); }, 3200);
}
function today(){ return new Date().toISOString().slice(0,10); }

/* ============================================================
   Mitra — our own animated robot coach. All markup written here.
   ============================================================ */
/* ------------------------------------------------------------
   Mitra is a set of aligned photographs, one per mouth shape.
   Swapping them in time with the words gives real lip sync.
   ------------------------------------------------------------ */
var P = {
  rest:"rest.webp", smile:"smile.webp",
  small:"small.webp", teeth:"teeth.webp",
  mid:"mid.webp", wide:"wide.webp",
  round:"round.webp", pucker:"pucker.webp",
  blink:"blink.webp"
};
var A = {
  neutral:"a_neutral.webp", happy:"a_happy.webp",
  laughing:"a_laughing.webp", listening:"a_listening.webp",
  question:"a_question.webp", sad:"a_sad.webp",
  surprised:"a_surprised.webp", thinking:"a_thinking.webp",
  angry:"a_angry.webp",
  blink:"a_blink.webp"
};

/* Two coaches. The photo set has a mouth shape for every sound, so it lip-syncs
   properly. The drawn set has only three open mouths, so it reads as expression
   rather than speech, but it shows feelings the photo set cannot. */
var COACHES = {
  photo: {
    name:"Mitra", blink:true,
    frames:{ rest:P.rest, smile:P.smile, small:P.small, teeth:P.teeth, mid:P.mid,
             wide:P.wide, round:P.round, pucker:P.pucker, blink:P.blink,
             happy:P.smile, think:P.rest }
  },
  art: {
    name:"Mitra", blink:true,
    frames:{ rest:A.neutral, smile:A.listening, small:A.question, teeth:A.happy, mid:A.happy,
             wide:A.laughing, round:A.surprised, pucker:A.question, blink:A.blink,
             happy:A.happy, think:A.thinking }
  }
};
function coach(){ return COACHES[S.coach] || COACHES.photo; }
function FRAMES_(){ return coach().frames; }

/* a still of her for bubbles, the app icon and the onboarding art */
function robotMini(){
  return '<img class="mini" src="' + FRAMES_().rest + '" alt="" draggable="false">';
}
function robotFace(){
  return '<div class="hero-photo"><img src="' + FRAMES_().happy + '" alt="" draggable="false"></div>';
}

function visemeFor(ch){
  if(!ch) return "rest";
  var c = ch.toLowerCase();
  if(c === "a") return "wide";
  if("eiy".indexOf(c) >= 0) return "mid";
  if("ou".indexOf(c) >= 0) return "round";
  if(c === "w") return "pucker";
  if("mbp".indexOf(c) >= 0) return "rest";
  if("fv".indexOf(c) >= 0) return "teeth";
  if("szctdnlrgkhjqx".indexOf(c) >= 0) return "small";
  return "rest";
}

var FACE = {
  on:false, host:null, wrap:null, img:{},
  frame:"", lastSwap:0,
  state:"idle", raf:0,
  nextBlink:0, blinkUntil:0,
  text:"", t0:0, speaking:false
};

function faceInit(host){
  if(!host) return;
  FACE.on = false;
  FACE.img = {};
  FACE.frame = "";
  FACE.host = host;
  host.textContent = "";
  var wrap = document.createElement("div");
  wrap.className = "photo";
  var F = FRAMES_(), keys = Object.keys(F), pending = keys.length;
  var ready = function(){
    if(--pending > 0) return;
    var r = FACE.img.rest;
    if(r){ r.style.opacity = "1"; r.style.zIndex = "1"; }
    FACE.frame = "rest";
    FACE.on = true;
    FACE.nextBlink = performance.now() + 1600;
    if(!FACE.raf) FACE.raf = requestAnimationFrame(faceTick);
  };
  keys.forEach(function(k){
    var img = document.createElement("img");
    img.alt = "";
    img.draggable = false;
    img.decoding = "sync";
    img.src = F[k];
    wrap.appendChild(img);
    FACE.img[k] = img;
    /* decode every frame up front: a frame decoded at swap time is a blink */
    if(img.decode) img.decode().then(ready, ready);
    else if(img.complete) ready();
    else { img.onload = ready; img.onerror = ready; }
  });
  host.appendChild(wrap);
  FACE.wrap = wrap;
}

/* Swap without flicker.
   The incoming frame is raised ABOVE the current one and faded in while the
   current one stays fully opaque underneath, so something solid is on screen
   at every moment and the card behind never shows through. The frames left
   below are hidden only once the swapping has settled. */
function showFrame(k, now, force){
  if(!FACE.on || k === FACE.frame) return;
  var next = FACE.img[k];
  if(!next) return;
  var prev = FACE.img[FACE.frame];
  /* both writes land in the same repaint, and there is no transition,
     so the browser never shows a half-faded frame */
  next.style.opacity = "1";
  if(prev) prev.style.opacity = "0";
  FACE.frame = k;
  FACE.lastSwap = now;
}

function faceState(s){
  if(FACE.speaking && s !== "speaking") return;
  FACE.state = s;
  setWave(s);
}

/* Build the mouth track up front: letters become shapes, identical
   neighbours merge, and anything too short to see is absorbed into the
   shape before it. Real speech holds a mouth shape far longer than one
   letter, and swapping on every letter is what read as flicker. */
var MIN_HOLD = 80;                                  /* ms a shape stays on screen */
var OPEN_SHAPE = {wide:1, round:1, mid:1, pucker:1}; /* the shapes people actually notice */

function buildTrack(text, cps){
  var per = 1000 / cps, raw = [], i, f;
  for(i = 0; i < text.length; i++){
    f = visemeFor(text.charAt(i));
    if(raw.length && raw[raw.length-1].f === f) raw[raw.length-1].end = (i+1) * per;
    else raw.push({f:f, start:i * per, end:(i+1) * per});
  }

  var out = [];
  for(i = 0; i < raw.length; i++){
    var seg = {f:raw[i].f, start:raw[i].start, end:raw[i].end};
    var prev = out.length ? out[out.length-1] : null;
    if(prev && prev.f === seg.f){ prev.end = seg.end; continue; }
    if(seg.end - seg.start >= MIN_HOLD || !prev){
      if(seg.end - seg.start < MIN_HOLD) seg.end = seg.start + MIN_HOLD;
      out.push(seg); continue;
    }
    if(!OPEN_SHAPE[seg.f]){ prev.end = seg.end; continue; }   /* filler: too brief to matter */
    /* an opening: keep it, taking the time it needs from the shape before */
    var spare = Math.max(0, (prev.end - prev.start) - MIN_HOLD);
    prev.end -= Math.min(MIN_HOLD - (seg.end - seg.start), spare);
    seg.start = prev.end;
    if(seg.end - seg.start < MIN_HOLD) seg.end = seg.start + MIN_HOLD;
    out.push(seg);
  }

  for(i = 1; i < out.length; i++){                 /* keep the track continuous */
    out[i].start = out[i-1].end;
    if(out[i].end - out[i].start < MIN_HOLD) out[i].end = out[i].start + MIN_HOLD;
  }
  var join = [];                                   /* join any repeats left behind */
  for(i = 0; i < out.length; i++){
    if(join.length && join[join.length-1].f === out[i].f) join[join.length-1].end = out[i].end;
    else join.push(out[i]);
  }
  return join;
}

function faceSpeak(text){
  FACE.text = String(text || "");
  FACE.track = buildTrack(FACE.text, 14.5 * (S.rate || 1));
  FACE.seg = 0;
  FACE.t0 = performance.now();
  FACE.speaking = true;
  FACE.state = "speaking";
  setWave("speaking");
}
function faceResync(ms){ if(FACE.speaking) FACE.t0 = performance.now() - ms; }
/* the browser voice tells us the character being spoken, so sync to it exactly */
function faceSeekChar(i){
  if(!FACE.speaking) return;
  var cps = 14.5 * (S.rate || 1);
  FACE.t0 = performance.now() - (i / cps) * 1000;
  FACE.seg = 0;
}
/* a short reaction once she has finished speaking */
function faceEmote(kind, ms){ FACE.emote = kind; FACE.emoteUntil = performance.now() + (ms || 1700); }
function faceQuiet(){
  FACE.speaking = false;
  FACE.track = null;
  showFrame(listening ? "smile" : "rest", performance.now(), true);
  faceState(listening ? "listening" : "idle");
}

function faceTick(now){
  FACE.raf = requestAnimationFrame(faceTick);
  if(!FACE.on) return;

  if(FACE.speaking && FACE.track){
    var t = now - FACE.t0, tr = FACE.track;
    while(FACE.seg < tr.length && t >= tr[FACE.seg].end) FACE.seg++;
    if(FACE.seg >= tr.length) showFrame("rest", now);
    else if(t >= tr[FACE.seg].start) showFrame(tr[FACE.seg].f, now);
  }else if(!FACE.speaking){
    if(now < FACE.emoteUntil){
      showFrame(FACE.emote, now);
    }else if(FACE.state === "thinking"){
      showFrame("think", now);
    }else{
      /* she only blinks with her mouth closed, so it always looks right */
      if(coach().blink && now > FACE.nextBlink){
        FACE.blinkUntil = now + 160;
        FACE.nextBlink = now + 2800 + Math.random() * 3600;
      }
      if(coach().blink && now < FACE.blinkUntil) showFrame("blink", now);
      else showFrame(FACE.state === "listening" ? "smile" : "rest", now);
    }
  }

}

function setWave(s){
  var bars = document.querySelectorAll("#stWave i");
  if(!bars.length) return;
  for(var i=0;i<bars.length;i++){
    var h = s === "speaking" ? 4 + Math.round(Math.random() * 14)
          : s === "listening" ? 3 + Math.round(Math.random() * 10)
          : 4;
    bars[i].style.height = h + "px";
  }
  clearTimeout(setWave._t);
  if(s === "speaking" || s === "listening") setWave._t = setTimeout(function(){ setWave(s); }, 130);
}

/* the microphone status bar: kind is "", "warn", "bad" or "ok" */
/* What is actually stopping the microphone here. Guessing produced bad advice. */
function micFacts(){
  var f = {engine: usingOwnEars ? "browser" : "platform", embedded: null, allowed: null, perm: "unknown", ios: IS_IOS};
  try{ f.embedded = window.top !== window.self; }catch(e){ f.embedded = true; }
  f.hasEngine = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  f.iosOther = IS_IOS_NOT_SAFARI;
  try{
    f.standalone = !!(navigator.standalone ||
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches));
  }catch(e){ f.standalone = false; }
  try{
    if(document.featurePolicy && document.featurePolicy.allowsFeature)
      f.allowed = document.featurePolicy.allowsFeature("microphone");
  }catch(e){}
  return f;
}
function micExplain(f, code){
  if(f.allowed === false)
    return "This page is not allowed to use the microphone here, so Chrome never asked you — there is nothing to switch on in the address bar. "
         + "Voice needs the app opened on its own, outside this panel. The Chat tab works here now.";
  if(f.perm === "denied")
    return "The microphone was refused for this page earlier, and Chrome remembers it. "
         + "In Chrome: address bar icon \u2192 Permissions \u2192 reset, then reload this page and tap the mic again.";
  if(f.ios && f.standalone)
    return "Home screen apps on an iPhone are often refused the microphone. Open the site in Safari itself, by its web address, rather than from the icon \u2014 the microphone usually works there.";
  if(f.ios && (code === "not_granted" || code === "service-not-allowed"))
    return "Safari uses the same service as Dictation. Open Settings \u2192 General \u2192 Keyboard and turn Enable Dictation on, then come back and tap the mic. Also check Settings \u2192 Apps \u2192 Safari \u2192 Microphone is Ask or Allow.";
  if(f.iosOther)
    return "On an iPhone or iPad only Safari can turn speech into text \u2014 Apple does not allow it in Chrome. Open this same link in Safari, then Share \u2192 Add to Home Screen. Everything else works here.";
  if(f.perm === "prompt" || code === "dismissed")
    return f.ios
      ? "Tap the mic again and choose Allow. Safari asks twice \u2014 once for the microphone and once for speech recognition \u2014 so say yes to both."
      : "Tap the mic again and choose Allow when the browser asks.";
  if(!f.hasEngine)
    return f.ios
      ? "This browser has no speech recognition. On an iPhone, open the site in Safari rather than Chrome. If Safari also refuses, type on the Chat tab \u2014 Mitra still answers out loud."
      : "This browser has no speech recognition. Open the site in Chrome.";
  if(code === "no_speech")
    return "I did not hear anything. Tap the mic and speak a little closer.";
  if(f.ios)
    return "Safari would not start listening (" + (code || "unknown") + "). On the iPhone open Settings \u2192 Apps \u2192 Safari \u2192 Microphone and set it to Ask or Allow, then tap Try again.";
  return "The browser did not give this page the microphone" + (code ? " (" + code + ")" : "")
       + ". Check no other app or tab is holding it, then tap Try again.";
}
function micBlocked(code){
  var f = micFacts();
  var show = function(){
    var giveUp = (f.allowed === false) || f.iosOther || (f.ios && !f.hasEngine);
    micBar(giveUp ? "bad" : "warn",
      micExplain(f, code) + "  [" + f.engine + (f.hasEngine ? "" : ", no engine")
        + (f.iosOther ? ", ios non-safari" : "") + (f.standalone ? ", home-screen" : "")
        + (f.allowed === false ? ", not permitted" : "") + ", " + f.perm + (code ? ", " + code : "") + "]",
      giveUp ? "Use Chat" : "Try again",
      giveUp ? function(){ showScreen("chat"); } : function(){ micBar("", ""); startListening(); });
  };
  try{
    if(navigator.permissions && navigator.permissions.query){
      navigator.permissions.query({name:"microphone"}).then(function(st){ f.perm = st.state; show(); }, show);
      return;
    }
  }catch(e){}
  show();
}

function micBar(kind, text, actionLabel, action){
  var bar = $("micBar"); if(!bar) return;
  if(!text){ bar.className = "micbar"; return; }
  bar.className = "micbar on" + (kind ? " " + kind : "");
  $("micBarIc").textContent = kind === "bad" ? "\u{1F6AB}" : kind === "ok" ? "✓" : "\u{1F399}️";
  $("micBarTx").textContent = text;
  var btn = $("micBarBtn");
  btn.className = "mb-go" + (actionLabel ? " on" : "");
  btn.textContent = actionLabel || "";
  btn.onclick = action || null;
}

function setStageText(title, sub){
  var a = $("stName"), b = $("stState");
  if(a) a.textContent = title;
  if(b) b.textContent = sub;
}

/* ---- local fallback storage ---- */
function lsGet(k, d){
  try{ var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; }
}
function lsSet(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }

/* ============================================================
   persistence  (db when signed in, localStorage otherwise)
   ============================================================ */
var saveTimer = null;
function saveSoon(){
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 600);
}
function saveNow(){
  var payload = {
    level:S.level, strict:S.strict, voice:S.voice, voicePicked:S.voicePicked, rate:S.rate, lang:S.lang,
    speakFix:S.speakFix, wake:S.wake, stats:S.stats, done:S.done,
    onboarded:S.onboarded, scenario:S.scenario, coach:S.coach, coachPicked:S.coachPicked,
    journal:S.journal.slice(-200)
  };
  lsSet("speakcoach", payload);
  if(db && uid){
    try{ db.doc("data/users/"+uid+"/store/profile").set(payload); }catch(e){}
  }
}
function applySaved(p){
  if(!p || typeof p !== "object") return;
  if(p.level) S.level = p.level;
  if(p.strict) S.strict = p.strict;
  if(p.voicePicked && p.voice){ S.voice = p.voice; S.voicePicked = true; }
  if(p.lang) S.lang = p.lang;
  if(typeof p.rate === "number") S.rate = p.rate;
  if(p.done && typeof p.done === "object") S.done = p.done;
  if(p.coachPicked && p.coach && COACHES[p.coach]){ S.coach = p.coach; S.coachPicked = true; }
  if(p.onboarded) S.onboarded = true;
  if(p.scenario && SCENARIOS.some(function(x){ return x.id === p.scenario; })) S.scenario = p.scenario;
  S.speakFix = !!p.speakFix;
  S.wake = !!p.wake;
  if(p.stats && typeof p.stats === "object"){
    S.stats.sent = p.stats.sent|0;
    S.stats.clean = p.stats.clean|0;
    S.stats.days = Array.isArray(p.stats.days) ? p.stats.days.slice(-400) : [];
    S.stats.rules = (p.stats.rules && typeof p.stats.rules === "object") ? p.stats.rules : {};
  }
  if(Array.isArray(p.journal)) S.journal = p.journal.slice(-200);
  syncSettingsUI();
  renderProgress();
  renderCourse();
}

/* ============================================================
   screens
   ============================================================ */
function showScreen(name){
  S.screen = name;
  var scr = document.querySelectorAll(".screen");
  for(var i=0;i<scr.length;i++) scr[i].classList.toggle("on", scr[i].id === "scr-"+name);
  var tabs = document.querySelectorAll(".tab");
  for(var j=0;j<tabs.length;j++) tabs[j].classList.toggle("on", tabs[j].dataset.scr === name);
  if(name === "progress") renderProgress();
}
(function(){
  var tabs = document.querySelectorAll(".tab");
  for(var i=0;i<tabs.length;i++){
    tabs[i].addEventListener("click", function(){ showScreen(this.dataset.scr); });
  }
})();

/* ============================================================
   scenario chips
   ============================================================ */
function renderChips(){
  var box = $("scenarioChips"); box.textContent = "";
  SCENARIOS.forEach(function(sc){
    var b = el("button", "chip" + (sc.id === S.scenario ? " on" : ""), sc.label);
    b.addEventListener("click", function(){ setScenario(sc.id); });
    box.appendChild(b);
  });
}
function setScenario(id){
  S.scenario = id;
  S.turns = [];
  renderChips();
  $("thread").textContent = "";
  $("threadChat").textContent = "";
  var sc = SCENARIOS.filter(function(x){ return x.id === id; })[0];
  if(sc){ addCoach(sc.open); speak(sc.open); }
}

/* ============================================================
   thread rendering
   ============================================================ */
function threadNode(){ return S.screen === "chat" ? $("threadChat") : $("thread"); }

function addCoach(text){
  S.turns.push({role:"coach", text:text});
  [$("thread"), $("threadChat")].forEach(function(host){
    var m = el("div","msg coach");
    var row = el("div","coach-row");
    var av = el("div","coach-av");
    av.innerHTML = robotMini();
    var col = el("div"); col.style.flex = "1";
    col.appendChild(el("div","who","Mitra"));
    col.appendChild(el("div","bubble", text));
    row.appendChild(av); row.appendChild(col);
    m.appendChild(row);
    host.appendChild(m);
  });
  scrollDown();
}

function addUser(text){
  S.turns.push({role:"user", text:text});
  var nodes = [];
  [$("thread"), $("threadChat")].forEach(function(host){
    var m = el("div","msg me");
    m.appendChild(el("div","who","You"));
    m.appendChild(el("div","bubble", text));
    host.appendChild(m);
    nodes.push(m);
  });
  scrollDown();
  return nodes;
}

function pendingCard(nodes){
  var cards = [];
  nodes.forEach(function(n){
    var c = el("div","card");
    var h = el("div","card-head");
    h.appendChild(el("span", null, "checking"));
    var d = el("span","dots"); h.appendChild(d);
    c.appendChild(h);
    n.appendChild(c);
    cards.push(c);
  });
  return cards;
}

function fillCard(card, a){
  card.textContent = "";
  var clean = !a.errors || a.errors.length === 0;
  card.className = "card " + (clean ? "good" : "bad");

  var head = el("div","card-head");
  head.appendChild(el("span", null, clean ? "✓ Correct" : "✎ " + a.errors.length + (a.errors.length === 1 ? " fix" : " fixes")));
  card.appendChild(head);

  (a.errors || []).forEach(function(e){
    var f = el("div","fix");
    var line = el("div");
    line.appendChild(el("span","wrong", e.wrong));
    line.appendChild(el("span", null, "  →  "));
    line.appendChild(el("span","right", e.right));
    f.appendChild(line);
    if(e.why) f.appendChild(el("div","why", e.why));
    if(e.rule){
      var tag = el("span","rule-tag", e.rule);
      tag.style.cursor = "pointer";
      tag.addEventListener("click", function(){ openGrammarFor(e.rule); });
      f.appendChild(tag);
    }
    card.appendChild(f);
  });

  var best = (!clean && a.corrected) ? a.corrected : (a.natural || "");
  if(best){
    var row = el("div","corrected-line");
    row.appendChild(el("div","lbl", clean ? "More natural" : "Say it like this"));
    row.appendChild(el("div", null, best));
    var sp = el("button","spk","🔊");
    sp.addEventListener("click", function(){ speak(best); });
    row.appendChild(sp);
    card.appendChild(row);
  }
  if(a.local){
    var lc = el("div","why", a.local);
    lc.style.marginTop = "8px";
    lc.style.color = "var(--blue)";
    lc.style.fontSize = "13px";
    card.appendChild(lc);
  }
  if(a.tip){
    var tp = el("div","why", "💡 " + a.tip);
    tp.style.marginTop = "8px";
    card.appendChild(tp);
  }
}

function scrollDown(){
  requestAnimationFrame(function(){
    [$("thread"), $("threadChat")].forEach(function(n){
      if(n) n.scrollTop = n.scrollHeight;
    });
  });
}

/* ============================================================
   the coach engine
   ============================================================ */
function buildPrompt(text){
  var sc = SCENARIOS.filter(function(x){ return x.id === S.scenario; })[0] || SCENARIOS[0];
  var history = S.turns.slice(-4).map(function(t){
    return (t.role === "user" ? "Learner: " : "Teacher: ") + t.text;
  }).join("\n");

  var strictness = {
    gentle:"Only correct mistakes that break meaning or sound clearly wrong. Ignore small slips.",
    normal:"Correct real grammar, word-choice and word-order mistakes. Ignore punctuation and capitals.",
    strict:"Correct every grammar, article, preposition, tense and word-order mistake, and also unnatural phrasing."
  }[S.strict];

  return [
    "You are a friendly, patient English speaking coach in a live conversation practice app.",
    "Learner level: " + S.level + ". Match your vocabulary and sentence length to this level.",
    "Practice situation: " + sc.label + ".",
    S.focus ? ("Today's focus: " + S.focus.title + ". Steer the conversation so the learner must use it, and be extra careful about mistakes of this type.") : "",
    (S.focus && S.focus.lesson) ? ("Target phrases for this lesson: " + S.focus.lesson.p.join(" | ") + ". Nudge the learner towards using them.") : "",
    "",
    "Conversation so far:",
    history || "(this is the first thing the learner said)",
    "",
    'The learner just said: "' + text + '"',
    "",
    "IMPORTANT: this text came from speech recognition. Ignore missing punctuation, missing capital letters, and obvious mis-heard words. Only judge grammar, word choice and word order.",
    strictness,
    "",
    "Reply with ONLY this JSON, nothing else:",
    "{",
    '  "ok": true if nothing needs correcting,',
    '  "corrected": "their sentence rewritten correctly, keeping their meaning",',
    '  "errors": [ { "wrong": "their exact wrong words", "right": "the fix only", "rule": "1-3 word rule name", "why": "one simple sentence, max 14 words" } ],',
    '  "natural": "a more natural wording, or empty string",',
    '  "reply": "your spoken answer: 1 to 3 short sentences, always ending with a question",',
    '  "score": 0-100,',
    '  "tip": "one short speaking tip, or empty string",',
    (S.lang !== "none"
      ? '  "local": "explain the mistakes in ' + S.lang + ', written in the ' + S.lang + ' script, 1 to 2 short sentences. Empty string if there were no mistakes."'
      : '  "local": ""'),
    "}",
    "Keep errors to the 3 most important ones. Never mention JSON in the reply field. Never scold; be encouraging."
  ].filter(Boolean).join("\n");
}

function safeAnalysis(raw, text){
  var a = (raw && typeof raw === "object") ? raw : {};
  var out = {
    ok: !!a.ok,
    corrected: typeof a.corrected === "string" ? a.corrected : text,
    errors: [],
    natural: typeof a.natural === "string" ? a.natural : "",
    reply: typeof a.reply === "string" && a.reply.trim() ? a.reply.trim() : "Thanks for sharing that. Can you tell me a bit more?",
    score: typeof a.score === "number" ? Math.max(0, Math.min(100, a.score)) : (a.ok ? 100 : 70),
    tip: typeof a.tip === "string" ? a.tip : "",
    local: (S.lang !== "none" && typeof a.local === "string") ? a.local.slice(0,300) : ""
  };
  if(Array.isArray(a.errors)){
    out.errors = a.errors.filter(function(e){
      return e && typeof e.wrong === "string" && typeof e.right === "string" && e.wrong !== e.right;
    }).slice(0,3).map(function(e){
      return {
        wrong: String(e.wrong).slice(0,120),
        right: String(e.right).slice(0,120),
        rule:  typeof e.rule === "string" ? String(e.rule).slice(0,40) : "",
        why:   typeof e.why  === "string" ? String(e.why).slice(0,160) : ""
      };
    });
  }
  if(out.errors.length) out.ok = false;
  return out;
}

function recordStats(a){
  S.stats.sent++;
  if(a.errors.length === 0) S.stats.clean++;
  var d = today();
  if(S.stats.days.indexOf(d) === -1) S.stats.days.push(d);
  a.errors.forEach(function(e){
    var k = e.rule || "Other";
    S.stats.rules[k] = (S.stats.rules[k] || 0) + 1;
    S.journal.push({wrong:e.wrong, right:e.right, rule:k, why:e.why, ts:Date.now()});
  });
  if(S.journal.length > 200) S.journal = S.journal.slice(-200);
  saveSoon();
}

function handleTurn(text){
  text = String(text || "").trim();
  if(!text || busy) return;
  busy = true;
  setOrb("thinking");

  var nodes = addUser(text);
  var cards = pendingCard(nodes);

  if(!sample){
    cards.forEach(function(c){
      c.className = "card";
      c.textContent = "";
      c.appendChild(el("div","why","Live correction is still connecting. Try again in a moment."));
    });
    busy = false; setOrb("idle");
    return;
  }

  awaitingAnswer = true;
  logit("asking " + S.provider + "\u2026");
  sample.json(buildPrompt(text), {cache:false})
    .then(function(raw){
      logit("answer received");
      awaitingAnswer = false;
      var a = safeAnalysis(raw, text);
      cards.forEach(function(c){ fillCard(c, a); });
      recordStats(a);
      faceEmote(a.errors.length ? "think" : "happy", 2000);
      addCoach(a.reply);
      scrollDown();

      var toSay = a.reply;
      if(S.speakFix && a.errors.length && a.corrected){
        toSay = "Small correction. Say: " + a.corrected + ". " + a.reply;
      }
      return speak(toSay);
    })
    .catch(function(err){
      awaitingAnswer = false;
      var code = err && err.code ? err.code : "";
      logit("answer FAILED", code + (err && err.message ? " \u2014 " + String(err.message).slice(0, 70) : ""));
      cards.forEach(function(c){
        c.className = "card"; c.textContent = "";
        c.appendChild(el("div","why",
          code === "no_key" ? "Add your key in Settings and I can correct this."
          : code === "network" ? "The connection dropped three times. Move somewhere with better signal, or switch between mobile data and Wi-Fi, then say it again."
          : code === "timeout" ? "No answer after 25 seconds. Say it again \u2014 it usually goes through on the next try."
          : code === "no_model" ? "No model answered. Open Settings and press Test it \u2014 it will say which names were refused."
          : (code === "no_builtin" || code === "builtin_unavailable") ? "This computer cannot run the free model. Choose Google or Claude in Settings."
          : code === "builtin_failed" ? "The built-in model could not answer that. Try again."
          : code === "bad_key" ? "That API key was refused. Check it in Settings."
          : code === "rate_limited" ? "Too many requests — wait a few seconds and try again."
          : code === "bad_json" ? "I could not read that answer. Try saying it again."
          : ("Could not reach " + correctorName() + (code ? " (" + code + ")" : "")
             + (err && err.message ? ": " + String(err.message).slice(0, 90) : "") + ".")));
      });
    })
    .then(function(){
      busy = false;
      awaitingAnswer = false;
      if(!listening){
        setOrb("idle");
        if(S.hands && S.screen === "talk") tryAutoListen();
      }
    });
}

/* ============================================================
   Fallbacks: when the platform does not serve speech here, use the
   browser's own engines. Android Chrome has both. iPhones can speak
   but not listen, so there typing stays the way in.
   ============================================================ */
/* A plain record of what the microphone and the engine actually did,
   so a problem can be read rather than guessed at. */
var BUILD = "2026-12-31 p";   /* shown in Settings so the running version is never in doubt */
var LOG = [];
function logit(tag, extra){
  var t = (performance.now() / 1000).toFixed(1);
  LOG.push(t + "s  " + tag + (extra ? "  " + extra : ""));
  if(LOG.length > 60) LOG.shift();
  var box = document.getElementById("logBox");
  if(box) box.textContent = LOG.slice(-22).join("\n");
}
function logHead(){
  var f = (typeof micFacts === "function") ? micFacts() : {};
  var ua = (navigator.userAgent || "").replace(/^Mozilla\/5.0 /, "").slice(0, 70);
  return ["build: " + BUILD,
          "device: " + ua,
          "engine: " + (f.engine || "?") + (f.hasEngine ? "" : " (none)") +
            (f.standalone ? " home-screen-app" : " in-browser") +
            (f.iosOther ? " ios-non-safari" : "") + "  permission: " + (f.perm || "?"),
          "corrector: " + S.provider + (S.keys && S.keys[S.provider] ? " (key set)" : " (no key)"),
          "voice: " + (tts ? "yes" : "no") + "   coach: " + S.coach,
          "----"].join("\n");
}

var UA = navigator.userAgent || "";
var IS_IOS = /iPad|iPhone|iPod/.test(UA) ||
             (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
/* Every browser on an iPhone uses Apple's engine, but Apple gives speech
   recognition to Safari alone. Chrome, Edge and Firefox there are refused. */
var IS_ANDROID = /Android/i.test(UA);
var IS_IOS_NOT_SAFARI = IS_IOS && /CriOS|FxiOS|EdgiOS|OPiOS|GSA/i.test(UA);
var usingOwnEars = false, usingOwnVoice = false;

function webSpeechIn(){
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SR) return null;
  var rec = null, h = {partial:[], final:[], state:[]};
  var fire = function(k, v){ for(var i=0;i<h[k].length;i++){ try{ h[k][i](v); }catch(e){} } };
  return {
    start: function(){
      return new Promise(function(ok, no){
        try{
          /* an old recogniser still alive is the usual reason a start is ignored */
          if(rec){ try{ rec.onend = null; rec.onerror = null; rec.abort(); }catch(e){} rec = null; }
          rec = new SR();
          rec.lang = "en-US";
          /* iPhones and iPads refuse continuous mode and stop at once.
             One phrase per start works there, which suits turn-taking anyway. */
          rec.continuous = !IS_IOS;
          rec.interimResults = true;
          var started = false;
          rec.onstart  = function(){ started = true; fire("state", {state:"listening"}); ok(); };
          /* a second start on an iPhone sometimes never answers at all */
          setTimeout(function(){
            if(started) return;
            try{ if(rec){ rec.onend = null; rec.onerror = null; rec.abort(); } }catch(e){}
            rec = null;
            no({code:"start_timeout"});
          }, 2500);
          rec.onresult = function(e){
            var interim = "";
            for(var i = e.resultIndex; i < e.results.length; i++){
              var r = e.results[i];
              if(r.isFinal) fire("final", {text:r[0].transcript});
              else interim += r[0].transcript;
            }
            if(interim) fire("partial", {text:interim});
          };
          rec.onerror = function(ev){
            var why = ev && ev.error;
            var code = (why === "not-allowed" || why === "service-not-allowed") ? "not_granted"
                     : (why === "no-speech") ? "no_speech" : (why || "failed");
            fire("state", {state:"idle", reason:code});
            no({code:code});
          };
          rec.onend = function(){ rec = null; fire("state", {state:"idle", reason:"stopped"}); };
          rec.start();
        }catch(err){ no({code:"failed"}); }
      });
    },
    /* Wait until the recogniser has really finished, so its last words
       arrive before anyone reads them. Never wait more than 3 seconds. */
    stop: function(){
      return new Promise(function(done){
        var r = rec;
        if(!r){ done(); return; }
        var over = false;
        var finish = function(){ if(over) return; over = true; done(); };
        var before = r.onend;
        r.onend = function(){ try{ if(before) before.apply(this, arguments); }catch(e){} finish(); };
        setTimeout(finish, 3000);
        try{ r.stop(); }catch(e){ finish(); }
      });
    },
    onPartial: function(f){ h.partial.push(f); },
    onFinal:   function(f){ h.final.push(f); },
    onState:   function(f){ h.state.push(f); }
  };
}

/* ------------------------------------------------------------
   Recorder ears: the app records you itself and Google writes
   down what you said. Apple's own speech engine on an iPhone
   often goes deaf after her voice has played once; recording
   with the microphone directly keeps working turn after turn.
   ------------------------------------------------------------ */
function recorderIn(){
  var MD = navigator.mediaDevices;
  var AC = window.AudioContext || window.webkitAudioContext;
  if(!MD || !MD.getUserMedia || !AC) return null;
  var h = {partial:[], final:[], state:[]};
  var fire = function(k, v){ for(var i=0;i<h[k].length;i++){ try{ h[k][i](v); }catch(e){} } };
  var ctx = null, stream = null, src = null, proc = null, sink = null;
  var chunks = [], rate = 48000, timer = null, session = 0;
  var spoke = false, quietFor = 0, loudRun = 0, elapsed = 0, floor = 0.004;
  var stopping = null;

  function release(){
    clearInterval(timer); timer = null;
    try{ if(proc){ proc.onaudioprocess = null; proc.disconnect(); } }catch(e){}
    try{ if(src) src.disconnect(); }catch(e){}
    try{ if(sink) sink.disconnect(); }catch(e){}
    try{ if(stream) stream.getTracks().forEach(function(t){ t.stop(); }); }catch(e){}
    proc = src = sink = stream = null;
    /* give the speaker back to her voice */
    try{ if(ctx && ctx.state === "running") ctx.suspend(); }catch(e){}
  }

  function wav(){
    var total = 0, i, j;
    for(i=0;i<chunks.length;i++) total += chunks[i].length;
    var step = rate / 16000, n = Math.floor(total / step);
    var all = new Float32Array(total), o = 0;
    for(i=0;i<chunks.length;i++){ all.set(chunks[i], o); o += chunks[i].length; }
    var buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    var w = function(p, s){ for(var k=0;k<s.length;k++) v.setUint8(p + k, s.charCodeAt(k)); };
    w(0,"RIFF"); v.setUint32(4, 36 + n*2, true); w(8,"WAVE"); w(12,"fmt ");
    v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true);
    v.setUint32(24,16000,true); v.setUint32(28,32000,true); v.setUint16(32,2,true); v.setUint16(34,16,true);
    w(36,"data"); v.setUint32(40, n*2, true);
    var peak = 0.0001;
    for(i=0;i<total;i++){ var a = Math.abs(all[i]); if(a > peak) peak = a; }
    var gain = Math.min(8, 0.9 / peak);              /* a quiet phone mic is turned up */
    for(i=0;i<n;i++){
      var s0 = Math.floor(i*step), s1 = Math.min(total, Math.floor((i+1)*step)), sum = 0;
      for(j=s0;j<s1;j++) sum += all[j];
      var x = Math.max(-1, Math.min(1, (sum / Math.max(1, s1 - s0)) * gain));
      v.setInt16(44 + i*2, x < 0 ? x*0x8000 : x*0x7FFF, true);
    }
    return new Blob([buf], {type:"audio/wav"});
  }

  function toBase64(blob){
    return new Promise(function(ok, no){
      var r = new FileReader();
      r.onload = function(){ ok(String(r.result).split(",")[1] || ""); };
      r.onerror = function(){ no({code:"read_failed"}); };
      r.readAsDataURL(blob);
    });
  }

  /* close the microphone, write the words down, hand them over */
  function finish(withWords){
    if(stopping) return stopping;
    var mine = session;
    var hadSpeech = spoke && chunks.length;
    release();
    if(!withWords || !hadSpeech){
      chunks = [];
      stopping = Promise.resolve().then(function(){
        stopping = null;
        if(mine === session) fire("state", {state:"idle", reason:"stopped"});
      });
      return stopping;
    }
    fire("state", {state:"writing", reason:"Google is writing down your words"});
    try{ setStageText("Mitra", "One moment\u2026"); }catch(e){}
    var blob = wav(); chunks = [];
    stopping = toBase64(blob).then(function(b64){
      return geminiTranscribe(b64, "audio/wav");
    }).then(function(text){
      text = String(text || "").trim();
      if(text) fire("final", {text:text});
    }, function(err){
      logit("writing down failed", (err && (err.code + " " + (err.message || ""))) || "");
    }).then(function(){
      stopping = null;
      fire("state", {state:"idle", reason:"stopped"});
    });
    return stopping;
  }

  return {
    kind: "recorder",
    start: function(){
      session++;
      var mine = session;
      /* the audio engine must be woken inside your tap, or an iPhone keeps it asleep */
      try{ if(!ctx) ctx = new AC(); if(ctx.state !== "running") ctx.resume(); }catch(e){}
      return MD.getUserMedia({audio:{echoCancellation:true, noiseSuppression:true, autoGainControl:true}}).then(function(s){
        if(mine !== session){ s.getTracks().forEach(function(t){ t.stop(); }); throw {code:"aborted"}; }
        stream = s;
        try{ if(ctx.state !== "running") ctx.resume(); }catch(e){}
        rate = ctx.sampleRate || 48000;
        src = ctx.createMediaStreamSource(s);
        proc = (ctx.createScriptProcessor || ctx.createJavaScriptNode).call(ctx, 4096, 1, 1);
        sink = ctx.createGain(); sink.gain.value = 0;
        chunks = []; spoke = false; quietFor = 0; loudRun = 0; elapsed = 0; floor = 0.004;
        proc.onaudioprocess = function(e){
          var d = e.inputBuffer.getChannelData(0);
          chunks.push(new Float32Array(d));
          var sum = 0;
          for(var i=0;i<d.length;i+=4) sum += d[i]*d[i];
          var rms = Math.sqrt(sum / (d.length/4));
          var ms = d.length / rate * 1000;
          elapsed += ms;
          if(elapsed < 350){ if(rms < 0.02) floor = Math.max(floor, rms); else { spoke = true; fire("partial", {text:"\u2026"}); } return; }
          var loud = rms > Math.max(0.012, floor * 2.5);
          if(loud){ loudRun += ms; quietFor = 0; if(loudRun > 120 && !spoke){ spoke = true; fire("partial", {text:"\u2026"}); } }
          else { loudRun = 0; quietFor += ms; }
        };
        src.connect(proc); proc.connect(sink); sink.connect(ctx.destination);
        /* stop by itself: after you pause, if you never speak, or after 30 seconds */
        timer = setInterval(function(){
          if(mine !== session || stopping) return;
          if(spoke && quietFor > 1500) finish(true);
          else if(!spoke && elapsed > 8000) finish(false);
          else if(elapsed > 30000) finish(true);
        }, 150);
        fire("state", {state:"listening"});
      }, function(err){
        var n = err && err.name;
        if(err && err.code === "aborted") throw err;
        throw {code:(n === "NotAllowedError" || n === "SecurityError") ? "not_granted" : (n === "NotFoundError" ? "no_mic" : "failed"),
               message:String((err && err.message) || n || "")};
      });
    },
    stop: function(){
      if(!stream && !stopping) return Promise.resolve();
      return finish(true);
    },
    onPartial: function(f){ h.partial.push(f); },
    onFinal:   function(f){ h.final.push(f); },
    onState:   function(f){ h.state.push(f); }
  };
}

/* Use the recorder on iPhones (and wherever the browser has no speech
   engine) once a Google key is saved; otherwise the browser's own engine. */
function mixedIn(web, recd){
  if(!web && !recd) return null;
  var h = {partial:[], final:[], state:[]};
  var fire = function(k){ return function(v){ for(var i=0;i<h[k].length;i++){ try{ h[k][i](v); }catch(e){} } }; };
  [web, recd].forEach(function(d){ if(d){ d.onPartial(fire("partial")); d.onFinal(fire("final")); d.onState(fire("state")); } });
  var active = null;
  var pick = function(){
    if(recd && S.keys && S.keys.gemini && (IS_IOS || IS_ANDROID || !web || S.ears === "recorder")) return recd;
    return web || null;
  };
  return {
    start: function(){
      active = pick();
      if(!active) return Promise.reject({code:"needs_google_key"});
      if(active !== lastEars){ lastEars = active; logit("mic: using " + (active === recd ? "recorder + Google" : "browser speech engine")); }
      return active.start();
    },
    stop: function(){ return active ? active.stop() : Promise.resolve(); },
    onPartial: function(f){ h.partial.push(f); },
    onFinal:   function(f){ h.final.push(f); },
    onState:   function(f){ h.state.push(f); }
  };
}
var lastEars = null;

/* prefer an Indian-English woman, then any English woman, then any English voice */
function pickVoice(){
  var vs = [];
  try{ vs = window.speechSynthesis.getVoices() || []; }catch(e){ return null; }
  var en = vs.filter(function(v){ return /^en/i.test(v.lang || ""); });
  if(!en.length) return vs[0] || null;
  var female = /female|woman|samantha|victoria|karen|moira|tessa|fiona|zira|heera|veena|neerja|aria|jenny|sonia|google uk english female/i;
  return en.filter(function(v){ return /en-IN/i.test(v.lang) && female.test(v.name); })[0]
      || en.filter(function(v){ return female.test(v.name); })[0]
      || en.filter(function(v){ return /en-IN/i.test(v.lang); })[0]
      || en[0];
}

function webSpeechOut(){
  if(!window.speechSynthesis || !window.SpeechSynthesisUtterance) return null;
  try{ window.speechSynthesis.getVoices(); }catch(e){ return null; }
  return {
    speak: function(text, opts){
      return new Promise(function(done){
        try{
          window.speechSynthesis.cancel();
          var u = new SpeechSynthesisUtterance(String(text));
          var v = pickVoice();
          if(v){ u.voice = v; u.lang = v.lang; } else { u.lang = "en-US"; }
          u.rate = (opts && opts.rate) || 1;
          u.pitch = 1.05;
          /* the engine reports which character it is saying: exact lip sync */
          u.onboundary = function(e){
            if(e && typeof e.charIndex === "number") faceSeekChar(e.charIndex);
          };
          u.onend = function(){ done(); };
          u.onerror = function(){ done(); };
          window.speechSynthesis.speak(u);
        }catch(err){ done(); }
      });
    },
    stop: function(){ try{ window.speechSynthesis.cancel(); }catch(e){} },
    onState: function(){}, onPosition: function(){}, onLine: function(){}
  };
}

/* ============================================================
   speech out
   ============================================================ */
function speak(text){
  if(!text) return Promise.resolve();
  var t = String(text).slice(0, 1900);
  if(S.mute) return Promise.resolve();

  faceSpeak(t);
  setStageText("Mitra", "Speaking…");

  if(!tts){
    /* no voice here: still move her mouth for as long as the line would take */
    var ms = t.length / (14.5 * (S.rate || 1)) * 1000;
    return new Promise(function(done){
      setTimeout(function(){ faceQuiet(); idleStage(); done(); }, Math.min(ms, 12000));
    });
  }
  /* iPhone's voice sometimes never reports that it has finished. Waiting
     for that signal froze the app after her first reply, so stop waiting
     once the line has had time to be spoken. */
  var expected = t.length / (13 * (S.rate || 1)) * 1000 + 2500;
  var myTurn = ++speakId;          /* an older sentence's timer must not end this one */
  logit("voice: speaking");
  var spoken = tts.speak(t, {voice:S.voice, rate:S.rate, language:"en"}).catch(function(){})
    .then(function(){ return "done"; });
  var cutoff = new Promise(function(go){ setTimeout(function(){ go("timed out"); }, Math.min(expected, 30000)); });
  return Promise.race([spoken, cutoff]).then(function(how){
    if(myTurn !== speakId) return;
    logit("voice: " + how);
    faceQuiet(); idleStage();
  });
}

var speakId = 0;
/* stop her mid-sentence, e.g. when you tap the mic to answer */
function stopSpeaking(){
  speakId++;
  if(tts && tts.stop){ try{ tts.stop(); }catch(e){} }
  if(FACE.speaking){ faceQuiet(); idleStage(); }
}

function idleStage(){
  if(listening) setStageText("Mitra", "Listening… pause when you finish");
  else if(busy) setStageText("Mitra", "Thinking about your answer…");
  else setStageText("Mitra", S.focus ? ("Lesson: " + S.focus.title) : "Tap the mic and start speaking");
}

/* ============================================================
   speech in
   ============================================================ */
function setOrb(state){
  var o = $("orb");
  o.classList.remove("listening","thinking");
  if(state === "listening"){ o.classList.add("listening"); o.textContent = "⏹"; }
  else if(state === "thinking"){ o.classList.add("thinking"); o.textContent = "···"; }
  else { o.textContent = "🎤"; }
  faceState(state === "listening" ? "listening" : state === "thinking" ? "thinking" : "idle");
  if(!FACE.speaking){
    setStageText("Mitra",
      state === "listening" ? "Listening… pause when you finish"
      : state === "thinking" ? "Thinking about your answer…"
      : dict ? (S.focus ? ("Lesson: " + S.focus.title) : "Tap the mic and start speaking")
             : "Voice needs Chrome or the Claude desktop app");
  }
  var hint = $("micHint");
  hint.textContent =
    state === "listening" ? (S.wake && S.hands ? "Listening — say “Hey Teacher”, then your sentence" : "Listening… pause when you finish")
    : state === "thinking" ? "Your teacher is thinking…"
    : (dict ? (S.hands ? "Hands-free is " + (S.hands ? "on" : "off") + " — tap to start" : "Tap the mic and start speaking")
            : "Voice is not available here — use the Chat tab");
}

function setLive(text, partial){
  var n = $("liveText"); n.textContent = "";
  if(!text) return;
  if(partial) n.appendChild(el("span", null, text));
  else{ var b = el("b", null, text); n.appendChild(b); }
}

function armSilence(){
  clearTimeout(silenceTimer);
  silenceTimer = setTimeout(function(){ finishTurn(); }, 2400);
}

function stripWake(t){
  return t.replace(/^\s*(hey|hi|hello|ok|okay)[ ,]+(teacher|coach|speak coach|lingo)[ ,.!]*/i, "").trim();
}
function hasWake(t){
  return /\b(hey|hi|hello|ok|okay)[ ,]+(teacher|coach|speak coach|lingo)\b/i.test(t);
}

var finishing = false, heardSomething = false, heardLogged = false, lastPartial = "", awaitingAnswer = false;
function finishTurn(){
  if(finishing) return;
  finishing = true;
  clearTimeout(silenceTimer);
  if(listening) setStageText("Mitra", "One moment\u2026");

  var go = function(){
    /* Read the words only AFTER the microphone has closed. On an iPhone,
       Safari hands over everything you said at the very end, so reading
       first meant reading nothing. */
    clearTimeout(silenceTimer);
    /* Safari sometimes shows words while you speak and never sends a final
       version. What was on screen is what you said, so use it. */
    var text = buffer.trim() || lastPartial.trim();
    buffer = "";
    lastPartial = "";
    setLive("");
    finishing = false;
    heardLogged = false;
    logit("turn ends", text ? '"' + text.slice(0, 44) + '"' : "(nothing heard)");
    listening = false;
    if(!text){ setOrb("idle"); if(S.hands) tryAutoListen(); return; }

    if(S.hands && S.wake){
      if(!hasWake(text)){ setOrb("idle"); tryAutoListen(); return; }
      text = stripWake(text);
      if(!text){
        setOrb("idle");
        addCoach("Yes, I'm listening. What would you like to say?");
        speak("Yes, I'm listening. What would you like to say?").then(function(){ tryAutoListen(); });
        return;
      }
    }
    handleTurn(text);
  };

  if(!dict){ go(); return; }
  var s;
  try{ s = dict.stop(); }catch(e){ go(); return; }
  if(s && s.then) s.catch(function(){}).then(go); else go();
}

var startRetried = false;
function startListening(retry){
  if(!dict || listening || busy) return;
  buffer = "";
  setLive("");
  heardSomething = false;
  lastPartial = "";
  logit("mic: start requested" + (retry ? " (retry)" : ""));
  /* her voice and the microphone share one audio channel on a phone:
     trying to listen while she still speaks is refused */
  if(tts && tts.stop){ try{ tts.stop(); }catch(e){} }
  var p;
  try{ p = dict.start(); }catch(e){ p = Promise.reject({code:"failed"}); }
  listening = true;
  setOrb("listening");
  if(p && p.catch){
    p.catch(function(err){
      listening = false; setOrb("idle");
      var code = err && err.code ? err.code : "";
      logit("mic: refused", code);
      if(code === "not_granted"){ micBlocked(code); autoRestartOk = false; return; }
      if(code === "dismissed"){
        micBar("warn", "The microphone request was closed. Tap Try again and choose Allow.",
          "Try again", function(){ micBar("", ""); startListening(); });
        autoRestartOk = false; return;
      }
      /* a start that is simply ignored usually works on the second try */
      if(!retry && !startRetried){
        startRetried = true;
        setTimeout(function(){ startRetried = false; startListening(true); }, 400);
        return;
      }
      micBlocked(code);
      autoRestartOk = false;
    });
  }
}

function tryAutoListen(){
  if(!S.hands || !autoRestartOk || busy || listening) return;
  setTimeout(function(){
    if(!S.hands || busy || listening) return;
    var p;
    try{ p = dict.start(); }catch(e){ handsOffWithNote(); return; }
    listening = true; setOrb("listening");
    if(p && p.catch) p.catch(function(){ listening = false; autoRestartOk = false; handsOffWithNote(); });
  }, 450);
}
function handsOffWithNote(){
  S.hands = false;
  $("btnHands").classList.remove("on");
  setOrb("idle");
  toast("Your browser needs a tap before each turn. Tap the mic to continue.");
}

/* mic button */
$("orb").addEventListener("click", function(){
  /* While she is still speaking, a tap means "my turn": cut her off and
     listen. This must happen inside the tap, or an iPhone refuses the mic. */
  if(busy && !awaitingAnswer){
    logit("you interrupted her");
    stopSpeaking();
    busy = false;
  }
  if(busy) return;
  if(!dict){
    micBar("warn",
      "Voice isn't available in this view. Open this app in Chrome, or in the Claude desktop app's main window. The Chat tab works everywhere.", "");
    return;
  }
  if(listening) finishTurn();
  else startListening();
});

/* hands-free toggle */
$("btnHands").addEventListener("click", function(){
  if(!dict){ toast("Voice is not available in this view."); return; }
  S.hands = !S.hands;
  this.classList.toggle("on", S.hands);
  if(S.hands){
    autoRestartOk = true;
    toast(S.wake ? "Hands-free on. Say “Hey Teacher”, then your sentence." : "Hands-free on. Just speak — I'll reply after each pause.");
    if(!listening && !busy) startListening();
  }else{
    toast("Hands-free off.");
    if(listening) finishTurn();
  }
  setOrb(listening ? "listening" : "idle");
});

/* mute toggle */
$("btnMute").addEventListener("click", function(){
  S.mute = !S.mute;
  this.textContent = S.mute ? "🔇" : "🔊";
  this.classList.toggle("on", !S.mute);
  if(S.mute && tts) try{ tts.stop(); }catch(e){}
  toast(S.mute ? "Teacher voice off" : "Teacher voice on");
});

/* ============================================================
   chat tab
   ============================================================ */
function sendChat(){
  var i = $("chatInput");
  var v = i.value.trim();
  if(!v) return;
  i.value = ""; i.style.height = "auto";
  handleTurn(v);
}
$("btnSend").addEventListener("click", sendChat);
$("chatInput").addEventListener("keydown", function(e){
  if(e.key === "Enter" && !e.shiftKey){ e.preventDefault(); sendChat(); }
});
$("chatInput").addEventListener("input", function(){
  this.style.height = "auto";
  this.style.height = Math.min(120, this.scrollHeight) + "px";
});

/* ============================================================
   course
   ============================================================ */
$("segLearn").addEventListener("click", function(e){
  var b = e.target.closest("button"); if(!b) return;
  S.learnTab = b.dataset.v;
  segSet("segLearn", S.learnTab);
  $("paneCourse").style.display   = S.learnTab === "course"  ? "" : "none";
  $("paneGrammar").style.display  = S.learnTab === "grammar" ? "" : "none";
});

function courseTotals(){
  var total = 0, done = 0, nextStage = null;
  COURSE.forEach(function(st){
    st.items.forEach(function(it){
      total++;
      if(S.done[it.id]) done++;
      else if(!nextStage) nextStage = st;
    });
  });
  return {total:total, done:done, stage:nextStage || COURSE[COURSE.length-1]};
}

function renderCourse(){
  var t = courseTotals();
  $("chStage").textContent = t.stage.st;
  $("chSub").textContent = t.done ? (t.done + " of " + t.total + " lessons done · " + t.stage.sub) : t.stage.sub;
  $("chPct").textContent = Math.round(t.done / t.total * 100) + "%";

  var host = $("courseList"); host.textContent = "";
  COURSE.forEach(function(st){
    var box = el("div","stage");
    var h = el("div","stage-h");
    h.appendChild(el("b", null, st.st));
    var dn = st.items.filter(function(i){ return S.done[i.id]; }).length;
    h.appendChild(el("span", null, dn + "/" + st.items.length));
    box.appendChild(h);
    st.items.forEach(function(it){ addLesson(box, it); });
    host.appendChild(box);
  });
}

function addLesson(box, it){
  var row = el("button","lesson" + (S.done[it.id] ? " done" : ""));
  var tick = el("span","tick", S.done[it.id] ? "✓" : "");
  row.appendChild(tick);
  var mid = el("span"); mid.style.flex = "1";
  mid.appendChild(el("div","lt", it.t));
  mid.appendChild(el("div","lg", it.goal));
  row.appendChild(mid);
  row.appendChild(el("span","go","›"));

  var body = el("div","lesson-body");
  it.p.forEach(function(ph){
    var r = el("div","phrase");
    var px = el("div","px"); px.appendChild(el("span", null, ph));
    r.appendChild(px);
    var sp = el("button","spk","🔊");
    sp.addEventListener("click", function(ev){ ev.stopPropagation(); speak(ph); });
    r.appendChild(sp);
    r.dataset.src = ph;
    body.appendChild(r);
  });

  var acts = el("div","gr-actions");
  var bGo = el("button","btn primary","🎙️ Practise out loud");
  bGo.addEventListener("click", function(){ startLesson(it); });
  acts.appendChild(bGo);

  if(S.lang !== "none"){
    var bTr = el("button","btn","Translate");
    bTr.addEventListener("click", function(){ translatePhrases(it, body, bTr); });
    acts.appendChild(bTr);
  }
  var bDone = el("button","btn", S.done[it.id] ? "Mark not done" : "Mark done");
  bDone.addEventListener("click", function(){
    if(S.done[it.id]) delete S.done[it.id]; else S.done[it.id] = Date.now();
    saveSoon(); renderCourse();
  });
  acts.appendChild(bDone);
  body.appendChild(acts);

  row.addEventListener("click", function(){
    var open = body.classList.toggle("on");
    row.classList.toggle("open", open);
  });

  box.appendChild(row);
  box.appendChild(body);
}

function translatePhrases(it, body, btn){
  if(!sample){ toast("Translation is still connecting."); return; }
  if(body.dataset.tr === "1") return;
  btn.textContent = "Translating…";
  sample.json(
    "Translate each of these English phrases into " + S.lang + ", written in the " + S.lang + " script. " +
    "Return ONLY a JSON array of strings, in the same order, same length.\n" +
    JSON.stringify(it.p), {cache:true, modelTier:"quick"}
  ).then(function(arr){
    if(!Array.isArray(arr)) throw 0;
    var rows = body.querySelectorAll(".phrase");
    for(var i=0;i<rows.length && i<arr.length;i++){
      if(typeof arr[i] !== "string") continue;
      var tr = el("span","tr", arr[i]);
      rows[i].querySelector(".px").appendChild(tr);
    }
    body.dataset.tr = "1";
    btn.textContent = "Translated";
  }).catch(function(){
    btn.textContent = "Translate";
    toast("Could not translate right now.");
  });
}

function startLesson(it){
  S.focus = {id:it.id, title:it.t, lesson:it};
  $("focusText").textContent = "Lesson: " + it.t;
  $("focusBar").classList.add("on");
  showScreen("talk");
  S.turns = [];
  $("thread").textContent = ""; $("threadChat").textContent = "";
  var line = "Lesson: " + it.t + ". " + it.goal + " " + it.task;
  addCoach(line); speak(line);
  toast("Tap the mic and answer out loud");
}

/* ============================================================
   grammar tab
   ============================================================ */
function renderGrammar(filter){
  var host = $("grList"); host.textContent = "";
  var q = (filter || "").toLowerCase().trim();
  var any = false;

  GRAMMAR.forEach(function(group){
    var items = group.items.filter(function(it){
      if(!q) return true;
      return (it.t + " " + it.r + " " + it.ex.join(" ") + " " + it.m).toLowerCase().indexOf(q) !== -1;
    });
    if(!items.length) return;
    any = true;
    host.appendChild(el("div","gr-group", group.g));
    items.forEach(function(it){ host.appendChild(grammarItem(it)); });
  });
  if(!any) host.appendChild(el("div","empty","No topic matches that. Try “tense”, “article” or “preposition”."));
}

function grammarItem(it){
  var wrap = el("div","gr-item");
  wrap.dataset.id = it.id;

  var head = el("button","gr-head");
  head.appendChild(el("span","t", it.t));
  head.appendChild(el("span","c","›"));
  head.addEventListener("click", function(){ wrap.classList.toggle("open"); });
  wrap.appendChild(head);

  var body = el("div","gr-body");
  body.appendChild(el("div","rule", it.r));
  it.ex.forEach(function(e){ body.appendChild(el("div","gr-ex", e)); });
  if(it.m) body.appendChild(el("div","gr-mis", "⚠ " + it.m));

  var acts = el("div","gr-actions");
  var bPr = el("button","btn primary","🎙️ Practise this");
  bPr.addEventListener("click", function(){ startFocus(it); });
  var bEx = el("button","btn","Explain more");
  var deep = el("div","deep");
  bEx.addEventListener("click", function(){ explainMore(it, deep, bEx); });
  var bSp = el("button","btn","🔊 Hear examples");
  bSp.addEventListener("click", function(){ speak(it.ex.join(". ")); });
  acts.appendChild(bPr); acts.appendChild(bEx); acts.appendChild(bSp);
  body.appendChild(acts);
  body.appendChild(deep);

  wrap.appendChild(body);
  return wrap;
}

function explainMore(it, host, btn){
  if(host.dataset.done === "1"){ host.classList.toggle("on"); return; }
  if(!sample){ toast("AI explanations are still connecting."); return; }
  btn.textContent = "Thinking…";
  host.classList.add("on");
  host.textContent = "";
  var p = el("div", null, "…"); host.appendChild(p);
  sample("Explain the English grammar topic \"" + it.t + "\" to a " + S.level +
         " learner who is practising spoken English. Use very simple words. Give: (1) the rule in 2 short lines, " +
         "(2) three spoken example sentences, (3) the two mistakes learners make most often, with the fix. " +
         "Plain text only, no markdown symbols, under 150 words.", {cache:true, modelTier:"quick"})
    .then(function(r){
      host.textContent = "";
      host.appendChild(el("div", null, (r && r.text) ? r.text : "No explanation available."));
      host.dataset.done = "1";
      btn.textContent = "Explain more";
    })
    .catch(function(){
      host.textContent = "";
      host.appendChild(el("div", null, "Could not load the explanation right now."));
      btn.textContent = "Explain more";
    });
}

function startFocus(it){
  S.focus = {id:it.id, title:it.t};
  $("focusText").textContent = "Practising: " + it.t;
  $("focusBar").classList.add("on");
  showScreen("talk");
  S.turns = [];
  $("thread").textContent = ""; $("threadChat").textContent = "";
  var line = "Let's practise " + it.t + ". I'll ask you questions, and you answer out loud in full sentences. Ready? " + firstDrill(it);
  addCoach(line);
  speak(line);
  toast("Tap the mic and answer out loud");
}
function firstDrill(it){
  var map = {
    "pres-simple":"Tell me three things you do every morning.",
    "pres-cont":"What are you doing right now, and what is happening around you?",
    "pres-perf":"Tell me about three places you have visited in your life.",
    "past-simple":"What did you do last weekend?",
    "future":"What are you going to do next month?",
    "articles":"Describe your room to me using a, an and the.",
    "cond":"Finish this: if you won a lot of money, what would you do?",
    "prep-time":"Tell me your weekly timetable, with days and times.",
    "questions":"Ask me five questions about my job.",
    "polite":"Ask me politely for three different things."
  };
  return map[it.id] || ("Make three sentences out loud using " + it.t + ".");
}
$("focusClear").addEventListener("click", function(){
  S.focus = null;
  $("focusBar").classList.remove("on");
  toast("Free conversation again");
});
function openGrammarFor(ruleName){
  showScreen("learn");
  S.learnTab = "grammar";
  segSet("segLearn", "grammar");
  $("paneCourse").style.display = "none";
  $("paneGrammar").style.display = "";
  $("grSearch").value = ruleName;
  renderGrammar(ruleName);
}
$("grSearch").addEventListener("input", function(){ renderGrammar(this.value); });

/* ============================================================
   progress tab
   ============================================================ */
function streak(){
  var days = S.stats.days.slice().sort();
  if(!days.length) return 0;
  var n = 0, d = new Date();
  for(;;){
    var k = d.toISOString().slice(0,10);
    if(days.indexOf(k) !== -1){ n++; d.setDate(d.getDate()-1); }
    else if(n === 0 && k === today()){ d.setDate(d.getDate()-1); }
    else break;
    if(n > 400) break;
  }
  return n;
}

function renderProgress(){
  $("stSent").textContent = S.stats.sent;
  $("stAcc").textContent = S.stats.sent ? Math.round(S.stats.clean / S.stats.sent * 100) + "%" : "—";
  $("stStreak").textContent = streak();

  var weak = $("weakList"); weak.textContent = "";
  var pairs = Object.keys(S.stats.rules).map(function(k){ return [k, S.stats.rules[k]]; })
                    .sort(function(a,b){ return b[1]-a[1]; }).slice(0,7);
  if(!pairs.length){
    weak.appendChild(el("div","empty","Nothing yet. Speak a few sentences on the Talk tab and your weak points will show up here."));
  }else{
    var max = pairs[0][1];
    pairs.forEach(function(p){
      var row = el("div","bar-row");
      row.appendChild(el("div","nm", p[0]));
      var bar = el("div","bar"); var fill = el("i");
      fill.style.width = Math.round(p[1]/max*100) + "%";
      bar.appendChild(fill); row.appendChild(bar);
      row.appendChild(el("div","ct", p[1]));
      weak.appendChild(row);
    });
  }

  var jr = $("journal"); jr.textContent = "";
  var recent = S.journal.slice(-30).reverse();
  if(!recent.length){
    jr.appendChild(el("div","empty","Your corrected mistakes will be collected here so you can review them later."));
  }else{
    recent.forEach(function(m){
      var card = el("div","jrn");
      var line = el("div");
      line.appendChild(el("span","wrong", m.wrong));
      line.appendChild(el("span", null, "  →  "));
      line.appendChild(el("span","right", m.right));
      card.appendChild(line);
      if(m.why) card.appendChild(el("div","why", m.why));
      var meta = el("div","meta");
      meta.appendChild(el("span", null, m.rule || "Other"));
      var sp = el("button","spk","🔊");
      sp.style.width="24px"; sp.style.height="24px"; sp.style.fontSize="11px";
      sp.addEventListener("click", function(){ speak(m.right); });
      meta.appendChild(sp);
      card.appendChild(meta);
      jr.appendChild(card);
    });
  }
}

$("btnDrill").addEventListener("click", function(){
  var pairs = Object.keys(S.stats.rules).map(function(k){ return [k, S.stats.rules[k]]; })
                    .sort(function(a,b){ return b[1]-a[1]; });
  if(!pairs.length){ toast("Speak a few sentences first."); return; }
  S.focus = {id:"weak", title:pairs.slice(0,3).map(function(p){ return p[0]; }).join(", ")};
  $("focusText").textContent = "Practising: " + S.focus.title;
  $("focusBar").classList.add("on");
  showScreen("talk");
  S.turns = [];
  $("thread").textContent = ""; $("threadChat").textContent = "";
  var line = "Let's work on your weak points: " + S.focus.title + ". I'll give you questions that force you to use them. First one: tell me about your typical working day, in detail.";
  addCoach(line); speak(line);
});

$("btnReset").addEventListener("click", function(){
  if(!confirm("Delete all your progress and mistake journal?")) return;
  S.stats = {sent:0, clean:0, days:[], rules:{}};
  S.journal = [];
  saveNow(); renderProgress(); toast("Progress cleared");
});

/* ============================================================
   settings
   ============================================================ */
function syncSettingsUI(){
  $("levelPill").textContent = S.level;
  $("selLang").value = S.lang;
  segSet("segLevel", S.level);
  segSet("segCoach", S.coach);
  var cs = $("coachSub");
  if(cs) cs.textContent = S.coach === "photo"
    ? "Photo lip-syncs every sound"
    : "Drawn shows feelings, rougher lip sync";
  segSet("segStrict", S.strict);
  segSet("segVoice", S.voice);
  $("rate").value = S.rate;
  $("rateLbl").textContent = rateLabel(S.rate);
  $("swSpeakFix").classList.toggle("on", S.speakFix);
  $("swWake").classList.toggle("on", S.wake);
}
function segSet(id, v){
  var bs = $(id).querySelectorAll("button");
  for(var i=0;i<bs.length;i++) bs[i].classList.toggle("on", bs[i].dataset.v === v);
}
function segBind(id, fn){
  $(id).addEventListener("click", function(e){
    var b = e.target.closest("button"); if(!b) return;
    segSet(id, b.dataset.v); fn(b.dataset.v); saveSoon();
  });
}
function rateLabel(r){
  r = Number(r);
  var word = r < 0.85 ? "Slow" : r > 1.15 ? "Fast" : "Normal";
  return word + " (" + r.toFixed(2).replace(/0$/,"") + "×)";
}
segBind("segLevel", function(v){ S.level = v; $("levelPill").textContent = v; });
segBind("segStrict", function(v){ S.strict = v; });
segBind("segVoice", function(v){
  S.voice = v; S.voicePicked = true;
  speak("Hello, I am Mitra, your English coach. This is how I will sound when we practise together.");
});
$("rate").addEventListener("input", function(){
  S.rate = Number(this.value);
  $("rateLbl").textContent = rateLabel(S.rate);
  saveSoon();
});
$("swSpeakFix").addEventListener("click", function(){
  S.speakFix = !S.speakFix; this.classList.toggle("on", S.speakFix); saveSoon();
});
$("swWake").addEventListener("click", function(){
  S.wake = !S.wake; this.classList.toggle("on", S.wake); saveSoon();
  toast(S.wake ? "In hands-free mode, start with “Hey Teacher”." : "Wake phrase off.");
});
(function(){
  var sel = $("selLang");
  LANGS.forEach(function(l){
    var o = document.createElement("option");
    o.value = l.v; o.textContent = l.n;
    sel.appendChild(o);
  });
  sel.addEventListener("change", function(){
    S.lang = this.value;
    saveSoon();
    renderCourse();
    toast(S.lang === "none" ? "Explanations in English only."
                            : "Mistakes will also be explained in " + S.lang + ".");
  });
})();
/* microphone self-test: proves whether words are actually arriving */
var micTesting = false, micHeard = "";
$("btnMicTest").addEventListener("click", function(){
  var sub = $("micTestSub"), btn = this;
  if(micTesting) return;
  if(!dict){
    sub.textContent = "Voice isn't available in this view — open the app in Chrome.";
    return;
  }
  if(listening || busy){ sub.textContent = "Finish the current turn first."; return; }

  micHeard = "";
  var p;
  try{ p = dict.start(); }
  catch(e){ sub.textContent = "Could not start the microphone."; return; }

  micTesting = true;
  btn.textContent = "Listening…";
  sub.textContent = "Say anything now…";

  var tick = 5, countdown = setInterval(function(){
    tick--;
    if(tick > 0 && micTesting) sub.textContent = "Say anything now… " + tick;
  }, 1000);

  var stop = function(){
    clearInterval(countdown);
    if(!micTesting) return;
    micTesting = false;
    btn.textContent = "Test";
    var s;
    try{ s = dict.stop(); }catch(e){}
    var report = function(){
      listening = false;
      setOrb("idle");
      if(micHeard.trim()){
        sub.textContent = "Working. I heard: “" + micHeard.trim().slice(0,70) + "”";
      }else{
        sub.textContent = "No words came through. Check the input device your headset uses, and that nothing else is holding the microphone.";
      }
    };
    if(s && s.then) s.catch(function(){}).then(report); else report();
  };

  if(p && p.catch) p.catch(function(err){
    clearInterval(countdown); micTesting = false; btn.textContent = "Test";
    var code = err && err.code ? err.code : "";
    var f = micFacts();
    sub.textContent = f.allowed === false
      ? "This page is not permitted to use the microphone here."
      : micExplain(f, code);
  });
  setTimeout(stop, 5200);
});

$("segCoach").addEventListener("click", function(e){
  var b = e.target.closest("button"); if(!b || b.dataset.v === S.coach) return;
  S.coach = b.dataset.v;
  S.coachPicked = true;
  segSet("segCoach", S.coach);
  syncSettingsUI();
  saveSoon();
  faceInit($("stFace"));                       /* rebuild her with the new pictures */
  $("hdrLogo").innerHTML = robotMini();
  var avs = document.querySelectorAll(".coach-av");
  for(var i = 0; i < avs.length; i++) avs[i].innerHTML = robotMini();
  toast(S.coach === "photo" ? "Photo coach — full lip sync" : "Drawn coach — more expression");
});

function syncProvider(){
  var P = PROVIDERS[S.provider] || PROVIDERS.chrome;
  [["segProvider"], ["segProvider2"]].forEach(function(id){
    var bs = $(id[0]).querySelectorAll("button");
    for(var i = 0; i < bs.length; i++) bs[i].classList.toggle("on", bs[i].dataset.v === S.provider);
  });
  var keyIn = $("keyInput"), modelIn = $("modelInput");
  keyIn.style.display = P.needsKey ? "" : "none";
  modelIn.style.display = P.needsKey ? "" : "none";
  $("keyClear").style.display = P.needsKey ? "" : "none";
  if(P.needsKey){
    keyIn.value = S.keys[S.provider] || "";
    modelIn.value = S.models[S.provider] || P.model;
    keyIn.placeholder = S.provider === "gemini" ? "AIza..." : "sk-ant-...";
    modelIn.placeholder = P.model;
  }
  var sub = $("keySub");
  if(S.provider === "chrome"){
    sub.textContent = NANO.state === "available" ? "Ready. Free and private \u2014 nothing leaves this computer."
      : NANO.state === "downloadable" || NANO.state === "downloading"
        ? "Free and private. Chrome downloads the model once, the first time you speak."
        : NANO.state === "absent" ? "This Chrome has no built-in model. Pick Google or Claude below."
        : "This computer cannot run the built-in model. Pick Google or Claude below.";
  }else{
    sub.textContent = P.note;
  }
}
function pickProvider(e){
  var b = e.target.closest("button"); if(!b) return;
  saveKey(b.dataset.v, S.keys[b.dataset.v], S.models[b.dataset.v]);
  syncProvider();
  if(ready()) micBar("", ""); else keyBanner();
}
$("segProvider").addEventListener("click", pickProvider);
$("segProvider2").addEventListener("click", pickProvider);

$("btnSettings").addEventListener("click", function(){
  syncProvider();
  $("logBox").textContent = logHead() + "\n" + LOG.slice(-22).join("\n");
  $("sheet").classList.add("on");
});
$("keySave").addEventListener("click", function(){
  saveKey(S.provider, $("keyInput").value.trim(), $("modelInput").value.trim());
  syncProvider();
  if(ready()){ micBar("", ""); toast("Saved"); } else { keyBanner(); toast("Enter a key first"); }
});
$("keyClear").addEventListener("click", function(){
  saveKey(S.provider, "", $("modelInput").value.trim());
  $("keyInput").value = "";
  syncProvider(); keyBanner(); toast("Key removed");
});
$("keyTest").addEventListener("click", function(){
  var sub = $("keySub");
  saveKey(S.provider, $("keyInput").value.trim(), $("modelInput").value.trim());
  sub.textContent = S.provider === "chrome"
    ? "Starting the model\u2026 the first run can take a few minutes while Chrome downloads it."
    : "Checking\u2026";
  apiCall("Reply with the single word: ready", {max:16}).then(function(t){
    sub.textContent = "Working. Mitra replied \u201c" + String(t).trim().slice(0,24) + "\u201d.";
    micBar("", "");
  }).catch(function(e){
    var c = e && e.code;
    sub.textContent =
        c === "bad_key" ? "That key was refused. Check you copied all of it."
      : c === "rate_limited" ? "Too many requests \u2014 wait a moment and test again."
      : c === "no_key" ? "Paste a key first."
      : c === "bad_request" ? "Google refused it: " + (e.message || "check the model name below.")
      : c === "empty_answer" ? "The model answered with nothing. Try a different model name below."
      : (c === "no_builtin" || c === "builtin_unavailable") ? "This computer cannot run the free built-in model. Pick Google or Claude."
      : c === "builtin_failed" ? "The built-in model could not answer. Try again, or pick Google."
      : "Could not reach it (" + (c || "network") + ").";
  });
});

/* ============================================================
   onboarding
   ============================================================ */
var GOALS = [
  {v:"interview", ic:"\u{1F4BC}", bg:"var(--lav)",   t:"Job interviews",      s:"Answer confidently and get hired"},
  {v:"smalltalk", ic:"\u{1F4AC}", bg:"var(--blush)", t:"Daily conversation",  s:"Talk easily with anyone"},
  {v:"free",      ic:"\u2B50",    bg:"var(--mint)",  t:"Confidence & fluency", s:"Stop hesitating, speak freely"}
];
var LEVELS = [
  {v:"Beginner",     ic:"🌱", bg:"var(--mint)",   t:"Beginner",     s:"I know some words but I hesitate to speak"},
  {v:"Intermediate", ic:"🚀", bg:"var(--sky)",    t:"Intermediate", s:"I can talk, but I make mistakes"},
  {v:"Advanced",     ic:"🏆", bg:"var(--butter)", t:"Advanced",     s:"I speak well and want to sound natural"}
];
var onbStep = 0, ONB_MAX = 4;

function showOnb(){ $("onb").classList.add("on"); renderOnb(); }

function renderOnb(){
  var body = $("onbBody"), next = $("onbNext");
  body.textContent = ""; body.scrollTop = 0;
  $("onbBar").style.width = Math.round((onbStep + 1) / (ONB_MAX + 1) * 100) + "%";
  $("onbBack").style.visibility = onbStep === 0 ? "hidden" : "visible";
  $("onbSkip").style.display = (onbStep === 0 || onbStep === ONB_MAX) ? "none" : "";
  next.disabled = false;

  if(onbStep === 0){
    var hero = el("div","onb-hero");
    var art = el("div"); art.innerHTML = robotFace(); hero.appendChild(art);
    hero.appendChild(el("div","tagline","Speak English with confidence"));
    hero.appendChild(el("div","sub","Meet Mitra, your AI English coach. Talk out loud, get corrected instantly."));
    body.appendChild(hero);

    var proof = el("div","proof");
    [["24/7","Always ready to talk"],["20+","Languages explained"],["40","Guided lessons"]].forEach(function(p){
      var d = el("div");
      d.appendChild(el("b", null, p[0]));
      d.appendChild(el("span", null, p[1]));
      proof.appendChild(d);
    });
    body.appendChild(proof);

    var list = el("div","opts");
    [["🎤","Speak and be corrected on the spot"],
     ["🌏","Mistakes explained in your own language"],
     ["📈","Your weak points tracked every day"]].forEach(function(f){
      var o = el("div","opt");
      var ic = el("div","ic", f[0]); ic.style.background = "var(--lav)";
      o.appendChild(ic);
      var ot = el("div","ot"); ot.appendChild(el("b", null, f[1]));
      o.appendChild(ot);
      list.appendChild(o);
    });
    body.appendChild(list);
    next.textContent = "Start learning — free";

  }else if(onbStep === 1){
    var h = el("div","onb-h"); h.appendChild(el("span", null, "What is your "));
    h.appendChild(el("em", null, "native language")); h.appendChild(el("span", null, "?"));
    body.appendChild(h);
    body.appendChild(el("div","onb-p","Mitra will explain your mistakes in this language, so you understand every correction."));
    var box = el("div","opts");
    LANGS.forEach(function(l){
      var parts = l.v === "none" ? ["English", "Explain everything in English"] : splitLang(l.n);
      var o = el("button","opt" + (S.lang === l.v ? " on" : ""));
      o.appendChild(el("span","native", parts[0]));
      o.appendChild(el("span","en", parts[1]));
      o.appendChild(el("span","mk","✓"));
      o.addEventListener("click", function(){ S.lang = l.v; renderOnb(); });
      box.appendChild(o);
    });
    body.appendChild(box);
    next.textContent = "Continue";

  }else if(onbStep === 2){
    body.appendChild(el("div","onb-h","How good is your English now?"));
    body.appendChild(el("div","onb-p","Mitra will match the words and speed to your level."));
    body.appendChild(optionList(LEVELS, S.level, function(v){ S.level = v; }));
    next.textContent = "Continue";

  }else if(onbStep === 3){
    var h3 = el("div","onb-h"); h3.appendChild(el("span", null, "Why do you want to "));
    h3.appendChild(el("em", null, "speak English")); h3.appendChild(el("span", null, "?"));
    body.appendChild(h3);
    body.appendChild(el("div","onb-p","Your first conversations will be about this."));
    body.appendChild(optionList(GOALS, S.scenario, function(v){ S.scenario = v; }));
    next.textContent = "Continue";

  }else{
    var hero2 = el("div","onb-hero");
    var art2 = el("div"); art2.innerHTML = robotFace(); hero2.appendChild(art2);
    hero2.appendChild(el("div","tagline","You're all set!"));
    var g = GOALS.filter(function(x){ return x.v === S.scenario; })[0];
    hero2.appendChild(el("div","sub",
      S.level + " · " + (S.lang === "none" ? "English only" : S.lang) + (g ? " · " + g.t : "")));
    body.appendChild(hero2);
    var tips = el("div","opts");
    [["1","Tap the big microphone and just talk"],
     ["2","Pause when you finish — Mitra replies out loud"],
     ["3","Every mistake is shown and saved for practice"]].forEach(function(t){
      var o = el("div","opt");
      var ic = el("div","ic", t[0]); ic.style.background = "var(--butter)";
      o.appendChild(ic);
      var ot = el("div","ot"); ot.appendChild(el("b", null, t[1]));
      o.appendChild(ot);
      tips.appendChild(o);
    });
    body.appendChild(tips);
    next.textContent = "Start my first conversation";
  }
}

function splitLang(name){
  var m = /^(\S+)\s+(.+)$/.exec(name);
  return m ? [m[1], m[2]] : [name, ""];
}

function optionList(items, current, pick){
  var box = el("div","opts");
  items.forEach(function(it){
    var o = el("button","opt" + (current === it.v ? " on" : ""));
    var ic = el("div","ic", it.ic); ic.style.background = it.bg;
    o.appendChild(ic);
    var ot = el("div","ot");
    ot.appendChild(el("b", null, it.t));
    ot.appendChild(el("span", null, it.s));
    o.appendChild(ot);
    o.appendChild(el("span","mk","✓"));
    o.addEventListener("click", function(){ pick(it.v); renderOnb(); });
    box.appendChild(o);
  });
  return box;
}

$("onbNext").addEventListener("click", function(){
  if(onbStep < ONB_MAX){ onbStep++; renderOnb(); return; }
  finishOnb();
});
$("onbBack").addEventListener("click", function(){
  if(onbStep > 0){ onbStep--; renderOnb(); }
});
$("onbSkip").addEventListener("click", function(){ onbStep = ONB_MAX; renderOnb(); });

function finishOnb(){
  S.onboarded = true;
  saveNow();
  syncSettingsUI();
  renderChips();
  $("onb").classList.remove("on");
  var sc = SCENARIOS.filter(function(x){ return x.id === S.scenario; })[0] || SCENARIOS[0];
  var hello = "Hi! I'm Mitra, your English coach. " + sc.open;
  if(!S.turns.length){ addCoach(hello); speak(hello); }
}


$("logCopy").addEventListener("click", function(){
  var text = logHead() + "\n" + LOG.join("\n");
  var done = function(){ $("logCopy").textContent = "Copied"; setTimeout(function(){ $("logCopy").textContent = "Copy"; }, 1600); };
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(done, function(){ showLogFallback(text); });
  }else{ showLogFallback(text); }
});
$("logClear").addEventListener("click", function(){ LOG = []; $("logBox").textContent = ""; });
function showLogFallback(text){
  var box = $("logBox");
  box.textContent = text;
  var r = document.createRange(); r.selectNodeContents(box);
  var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
  $("logCopy").textContent = "Select all & copy";
}
$("btnCloseSheet").addEventListener("click", function(){ $("sheet").classList.remove("on"); });
$("sheet").addEventListener("click", function(e){ if(e.target === this) this.classList.remove("on"); });

function wireDictation(d){
  try{
    d.onPartial(function(e){
      if(!e || typeof e.text !== "string") return;
      heardSomething = true;
      /* the recorder only says "sound started": no words yet, and no timer */
      if(e.text === "\u2026"){
        if(!heardLogged){ heardLogged = true; logit("mic: hearing you", "(recording)"); }
        if(!micTesting) setLive("I'm listening\u2026", true);
        return;
      }
      lastPartial = e.text;
      if(!heardLogged){ heardLogged = true; logit("mic: hearing you", '"' + e.text.trim().slice(0, 30) + '"'); }
      if(micTesting){ micHeard = e.text; return; }
      setLive((buffer + " " + e.text).trim(), true);
      armSilence();
    });
    d.onFinal(function(e){
      if(!e || typeof e.text !== "string" || !e.text.trim()) return;
      logit("mic: phrase", '"' + e.text.trim().slice(0, 44) + '"');
      if(micTesting){ micHeard = (micHeard + " " + e.text).trim(); return; }
      buffer = (buffer + " " + e.text).trim();
      setLive(buffer, false);
      if(!finishing) armSilence();      /* already closing: just keep the words */
    });
    d.onState(function(e){
      if(!e) return;
      logit("mic: " + e.state, e.reason || "");
      if(e.state === "listening"){
        listening = true;
        micBar("", "", "");
        setOrb("listening");
      }else if(e.state === "idle"){
        if(micTesting) return;
        if(listening && !busy && !finishing){
          if(buffer.trim() || lastPartial.trim()) finishTurn();
          else{
            listening = false;
            setOrb("idle");
            if(!heardSomething){
              micBar("warn", "I did not catch anything. Tap the mic and start speaking straight away \u2014 it stops listening if the first moment is silent.",
                "Try again", function(){ micBar("", ""); startListening(); });
            }
            if(S.hands) tryAutoListen();
          }
        }
      }
    });
  }catch(err){
    micBar("warn", "The microphone could not be set up here.", "");
  }
}

/* ============================================================
   boot
   ============================================================ */
$("hdrLogo").innerHTML = robotMini();
faceInit($("stFace"));
renderChips();
renderGrammar("");
renderCourse();
renderProgress();
applySaved(lsGet("speakcoach", null));
renderChips();
setOrb("idle");
$("btnMute").classList.add("on");

/* ============================================================
   This build runs on its own, so it uses the browser's speech
   engines and talks to Claude with the key you enter in Settings.
   ============================================================ */
var PROVIDERS = {
  chrome: {label:"Free, on this computer", needsKey:false, model:"",
           note:"Free and private \u2014 Chrome runs the model on this computer. No key, no bills, works offline."},
  gemini: {label:"Google (free key)", needsKey:true, model:"gemini-3.5-flash-lite",
           note:"Free key from aistudio.google.com \u2014 no card needed. Works on any computer."},
  claude: {label:"Claude (paid key)", needsKey:true, model:"claude-haiku-5-5",
           note:"Best corrections. Key from console.anthropic.com. You pay per sentence."}
};

function loadKey(){
  try{
    S.provider = localStorage.getItem("mitra_provider") || "chrome";
    S.keys = {
      gemini: localStorage.getItem("mitra_key_gemini") || "",
      claude: localStorage.getItem("mitra_key_claude") || ""
    };
    S.models = {
      gemini: (function(){
        var saved = localStorage.getItem("mitra_model_gemini");
        if(!saved || saved === "gemini-flash-latest") return PROVIDERS.gemini.model;  /* move off the slow default */
        return saved;
      })(),
      claude: localStorage.getItem("mitra_model_claude") || PROVIDERS.claude.model
    };
  }catch(e){
    S.provider = "chrome"; S.keys = {gemini:"", claude:""};
    S.models = {gemini:PROVIDERS.gemini.model, claude:PROVIDERS.claude.model};
  }
  if(!PROVIDERS[S.provider]) S.provider = "chrome";
}
function saveKey(provider, key, model){
  S.provider = PROVIDERS[provider] ? provider : "chrome";
  if(PROVIDERS[S.provider].needsKey){
    S.keys[S.provider] = key || "";
    S.models[S.provider] = model || PROVIDERS[S.provider].model;
  }
  try{
    localStorage.setItem("mitra_provider", S.provider);
    ["gemini","claude"].forEach(function(p){
      if(S.keys[p]) localStorage.setItem("mitra_key_" + p, S.keys[p]);
      else localStorage.removeItem("mitra_key_" + p);
      localStorage.setItem("mitra_model_" + p, S.models[p] || PROVIDERS[p].model);
    });
  }catch(e){}
}
function ready(){
  return S.provider === "chrome" ? NANO.ok : !!S.keys[S.provider];
}

/* --- Chrome's own model: free, on this computer, nothing to pay --- */
var NANO = {ok:false, state:"unknown"};
function nanoCheck(){
  if(!("LanguageModel" in self)){ NANO.state = "absent"; NANO.ok = false; return Promise.resolve(NANO); }
  var p;
  try{ p = LanguageModel.availability(); }catch(e){ NANO.state = "absent"; return Promise.resolve(NANO); }
  return Promise.resolve(p).then(function(a){
    NANO.state = a || "unavailable";
    NANO.ok = (a === "available" || a === "downloadable" || a === "downloading");
    return NANO;
  }, function(){ NANO.state = "unavailable"; NANO.ok = false; return NANO; });
}
function nanoCall(prompt){
  if(!("LanguageModel" in self)) return Promise.reject({code:"no_builtin"});
  return LanguageModel.create({
    monitor: function(m){
      m.addEventListener("downloadprogress", function(e){
        var pct = Math.round((e.loaded || 0) * 100);
        micBar("warn", "Getting the free model onto this computer \u2014 " + pct + "%. This happens once.", "");
      });
    }
  }).then(function(session){
    return Promise.resolve(session.prompt(String(prompt))).then(function(out){
      try{ session.destroy(); }catch(e){}
      micBar("", "");
      return out;
    }, function(err){
      try{ session.destroy(); }catch(e){}
      throw {code:"builtin_failed", message:String((err && err.message) || err).slice(0,160)};
    });
  }, function(err){
    throw {code:"builtin_unavailable", message:String((err && err.message) || err).slice(0,160)};
  });
}

/* A phone connection drops packets. One failed attempt is not an answer,
   and a request that never returns must not hang for ever either. */
function fetchJson(url, init){
  var ctrl = null, timer = null;
  try{
    ctrl = new AbortController();
    init = Object.assign({}, init, {signal: ctrl.signal});
    timer = setTimeout(function(){ try{ ctrl.abort(); }catch(e){} }, 25000);
  }catch(e){}
  return fetch(url, init).then(function(r){
    if(timer) clearTimeout(timer);
    return r;
  }, function(e){
    if(timer) clearTimeout(timer);
    var aborted = e && (e.name === "AbortError");
    throw {code:aborted ? "timeout" : "network",
           message:aborted ? "no answer after 25 seconds" : String((e && e.message) || e).slice(0, 120)};
  });
}

/* Try again on a dropped connection, twice, with a short wait between. */
function withRetry(make, tries){
  tries = tries || 3;
  var attempt = function(n){
    return make().catch(function(e){
      var c = e && e.code;
      if((c === "network" || c === "timeout") && n < tries){
        logit("connection failed, retrying", "(" + n + " of " + (tries - 1) + ")");
        return new Promise(function(go){ setTimeout(go, 700 * n); }).then(function(){ return attempt(n + 1); });
      }
      throw e;
    });
  };
  return attempt(1);
}

function correctorName(){
  return S.provider === "gemini" ? "Google" : S.provider === "claude" ? "Claude" : "the built-in model";
}

function geminiSend(key, model, prompt, bearer, audio){
  var h = {"content-type":"application/json"};
  var parts = [{text:String(prompt)}];
  if(audio) parts.push({inline_data:{mime_type:audio.mime, data:audio.data}});
  /* Google is moving from standard keys to authorization keys. The docs show
     x-goog-api-key; if that is refused we try the bearer form before giving up. */
  if(bearer) h["authorization"] = "Bearer " + key; else h["x-goog-api-key"] = key;
  return fetchJson("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
    method:"POST", headers:h,
    body:JSON.stringify({
      contents:[{role:"user", parts:parts}],
      generationConfig:{maxOutputTokens:(audio ? 300 : 700)}
    })
  });
}
/* If the chosen model name is not served, work down this list and keep
   whichever answers, so a stale default fixes itself. */
var GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-3.6-flash",
                     "gemini-2.5-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];

function geminiCall(prompt, opts){
  var key = S.keys.gemini;
  if(!key) return Promise.reject({code:"no_key"});
  var first = S.models.gemini || PROVIDERS.gemini.model;
  var list = [first].concat(GEMINI_MODELS.filter(function(m){ return m !== first; }));
  var rejected = [];

  var attempt = function(i, bearer){
    if(i >= list.length)
      return Promise.reject({code:"no_model", message:"no model answered \u2014 tried " + rejected.join(", ")});
    var model = list[i];
    return withRetry(function(){ return geminiSend(key, model, prompt, bearer, opts && opts.audio); }).then(function(r){
      if((r.status === 401 || r.status === 403) && !bearer) return attempt(i, true);
      if(r.status === 401 || r.status === 403) throw {code:"bad_key"};
      if(r.status === 429) throw {code:"rate_limited"};
      if(r.status === 404 || r.status === 400){
        rejected.push(model + " (" + r.status + ")");
        return attempt(i + 1, false);
      }
      if(r.ok && model !== S.models.gemini){
        S.models.gemini = model;                       /* remember the one that works */
        try{ localStorage.setItem("mitra_model_gemini", model); }catch(e){}
        logit("model switched to", model);
      }
      return r;
    });
  };

  return attempt(0, false).then(function(r){
    if(!r.ok){
      return r.text().then(function(t){
        var msg = String(t);
        try{
          var e = JSON.parse(t);
          if(e && e.error && e.error.message) msg = e.error.message;
        }catch(err){}
        throw {code:"http_" + r.status, message:msg.slice(0,180)};
      });
    }
    return r.json();
  }).then(function(j){
    var c = j && j.candidates && j.candidates[0];
    var parts = (c && c.content && c.content.parts) || [];
    var out = parts.map(function(p){ return p.text || ""; }).join("");
    if(!out && !(opts && opts.audio)) throw {code:"empty_answer"};
    return out;
  });
}

/* the recording, written down word for word, mistakes kept */
function geminiTranscribe(b64, mime){
  var t0 = Date.now();
  logit("asking Google to write down your words…");
  return geminiCall(
    "Transcribe this recording of an English learner, word for word, exactly as spoken. " +
    "Keep every grammar mistake; do not correct, translate or add anything. " +
    "Reply with only the words. If there is no speech, reply with nothing.",
    {audio:{mime:mime, data:b64}}
  ).then(function(t){
    t = String(t || "").replace(/^["\s]+|["\s]+$/g, "");
    if(/^(no speech|\(?silence\)?|\[.*\])$/i.test(t)) t = "";
    logit("written down in " + ((Date.now() - t0)/1000).toFixed(1) + "s", t ? '"' + t.slice(0, 40) + '"' : "(no words)");
    return t;
  });
}

function claudeCall(prompt, opts){
  var key = S.keys.claude, model = S.models.claude || PROVIDERS.claude.model;
  if(!key) return Promise.reject({code:"no_key"});
  return withRetry(function(){ return fetchJson("https://api.anthropic.com/v1/messages", {
    method:"POST",
    headers:{
      "content-type":"application/json",
      "x-api-key":key,
      "anthropic-version":"2023-06-01",
      "anthropic-dangerous-direct-browser-access":"true"
    },
    body:JSON.stringify({
      model:model,
      max_tokens:(opts && opts.max) || 900,
      messages:[{role:"user", content:String(prompt)}]
    })
  }); }).then(function(r){
    if(r.status === 401 || r.status === 403) throw {code:"bad_key"};
    if(r.status === 429) throw {code:"rate_limited"};
    if(!r.ok) return r.text().then(function(t){ throw {code:"http_" + r.status, message:String(t).slice(0,200)}; });
    return r.json();
  }).then(function(j){
    var parts = (j && j.content) || [];
    return parts.filter(function(p){ return p && p.type === "text"; })
                .map(function(p){ return p.text; }).join("");
  });
}

function apiCall(prompt, opts){
  if(S.provider === "chrome") return nanoCall(prompt);
  if(S.provider === "gemini") return geminiCall(prompt, opts);
  return claudeCall(prompt, opts);
}

/* the rest of the app already speaks to `sample`, so keep that shape */
var sample = function(prompt, opts){
  return apiCall(prompt, opts).then(function(t){ return {text:t, truncated:false}; });
};
sample.json = function(prompt, opts){
  return apiCall(prompt, opts).then(function(t){
    var s = String(t).trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    try{ return JSON.parse(s); }catch(e){}
    var i = s.indexOf("{"), j = s.lastIndexOf("}");
    if(i >= 0 && j > i){ try{ return JSON.parse(s.slice(i, j + 1)); }catch(e2){} }
    var k = s.indexOf("["), l = s.lastIndexOf("]");
    if(k >= 0 && l > k){ try{ return JSON.parse(s.slice(k, l + 1)); }catch(e3){} }
    throw {code:"bad_json"};
  });
};
sample.limits = function(){ return Promise.resolve({images:false, webSearch:false}); };

function keyBanner(){
  if(ready()) return;
  var msg = S.provider === "chrome"
    ? "This computer cannot run the free built-in model, so pick Google or Claude in Settings. Everything else already works."
    : "Add your " + (S.provider === "gemini" ? "Google" : "Anthropic") + " key in Settings and Mitra can start correcting you.";
  micBar("warn", msg, "Open settings", function(){ $("sheet").classList.add("on"); });
}

(function boot(){
  loadKey();
  nanoCheck().then(function(){
    /* with no saved choice, use the free engine when this computer can run it */
    if(!localStorage.getItem("mitra_provider")) S.provider = NANO.ok ? "chrome" : "gemini";
    syncProvider();
    if(!dict) return;
    if(ready()) micBar("", ""); else keyBanner();
  });
  dict = mixedIn(webSpeechIn(), recorderIn());  usingOwnEars  = !!dict;
  tts  = webSpeechOut(); usingOwnVoice = !!tts;
  if(dict) wireDictation(dict);
  setOrb("idle");
  if(!dict){
    micBar("warn", IS_IOS
      ? "This browser cannot turn speech into text. Use the Chat tab."
      : "This browser has no speech recognition. Use Chat, or try Chrome.", "");
  }else{
    keyBanner();
  }
})();

/* first run: onboarding. Otherwise greet on the first interaction, so the voice may play. */
var greeted = false;
if(!S.onboarded){ greeted = true; showOnb(); }

function greetOnce(){
  if(greeted) return;
  greeted = true;
  var sc = SCENARIOS.filter(function(x){ return x.id === S.scenario; })[0] || SCENARIOS[0];
  var hello = "Hi again! I'm Mitra. " + sc.open;
  if(!S.turns.length){ addCoach(hello); speak(hello); }
}
document.addEventListener("click", greetOnce, {once:true});
document.addEventListener("keydown", greetOnce, {once:true});
