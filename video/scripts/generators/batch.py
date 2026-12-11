import json, copy
OUT="/home/user/carousel-generator/video/build/"
def T(i,ko,en,k,j=False,keep=False):
    d=dict(id=i,ko=ko,en=en,kind=k)
    if j: d["join"]=True
    if keep: d["keep"]=True
    return d
def mk(slug,hook,ko,en,scenes,beats):
    H=f"build/{slug}/"
    sc={}
    for key,shape,prompt,*rest in scenes:
        opts=rest[0] if rest else {}
        d={"shape":shape,"image":H+key+".jpg","prompt":prompt}
        if opts.get("sora"): d["sora"]=opts["sora"]
        if opts.get("kk"): d["kkachi"]=True
        if opts.get("refs"): d["refs"]=[H+r+".jpg" for r in opts["refs"]]
        if opts.get("focus"): d["focus"]=opts["focus"]
        sc[key]=d
    v={"slug":slug,"style":"manga","voice":"cgSgspJ2msm6clMCkdW9","tempo":1.0,
       "voiceSettings":{"stability":0.35,"similarity_boost":0.75,"style":0.3,"speed":1.12},
       "sfxScale":0.35,"music":"music/caper-1.mp3","musicVolume":0.15,
       "hook":hook,"target":{"ko":ko,"en":en},"scenes":sc,"beats":beats}
    beats.append({"final":True,"layout":"split","page":"2v","panels":beats[-1]["panels"][-2:],
        "say":f"And now you've said, {ko.rstrip('.?!')}, in Korean.","sfx":[{"name":"chime","at":"end","volume":0.25}]})
    json.dump(v,open(OUT+slug+".json","w"),ensure_ascii=False,indent=2); open(OUT+slug+".json","a").write("\n")
KK={"kk":True}
ALONE="Kkachi is ALONE; the girl is NOT in this panel. "

# 1. bangs
ap=T("bangs","앞머리","bangs","noun"); reul=T("reul","를","what","particle",True); alone=T("alone","혼자","by myself","adverb")
cut=lambda ko,en: T("cut",ko,en,"verb"); ruin=lambda ko,en: T("ruin",ko,en,"verb")
mk("bangs","2am bangs decision","앞머리를 혼자 잘랐는데 망했어요.","I cut my bangs by myself, and it's a disaster.",[
 ("night","wide","2 a.m. in a small bathroom: the girl stands at the mirror holding big kitchen scissors with a determined face, a phone propped on the sink playing a haircut tutorial.",{"sora":"determined"}),
 ("snip","wide","Comedic close-up: the scissors snip, a big chunk of black bangs falls in slow motion, the girl's eyes wide and blank.",{"sora":"surprised"}),
 ("result","wide","The girl stares at her reflection in the mirror: her bangs are now super short and crooked, a tiny jagged fringe high on her forehead; dot eyes, totally blank face.",{"sora":"neutral"}),
 ("kkshock","tall","Bathroom doorway: Kkachi drops its toothbrush in shock, beak wide open, feathers puffed.",KK),
 ("beanie","tall","The girl pulls a knit beanie all the way down to her eyebrows, satisfied, deadpan, a tiny sparkle.",{"sora":"neutral"}),
 ("class","wide","A Korean school classroom: the girl sits at her desk wearing the beanie indoors; classmates around her whisper and glance at her.",{"sora":"neutral"}),
 ("teacher","wide","A stern but kind teacher at the front of the classroom points at the girl's beanie, asking her to take it off.",{}),
 ("hatoff","tall","Dramatic moment: the girl slowly lifts off her beanie, revealing the micro bangs, a spotlight on her, speed lines.",{"sora":"neutral"}),
 ("gasp","square","Comedic close-up: two classmates gasp with jaws dropped to the floor, eyes white.",{}),
 ("blank","square","Comedic close-up: the girl's face with micro bangs, perfectly calm, dot eyes, a single sweat drop.",{"sora":"neutral"}),
 ("kkfix","tall","At home: Kkachi stands on a stool holding tiny scissors very seriously, trying to fix the girl's bangs; she sits under a towel cape with eyes closed.",{"sora":"neutral","kk":True}),
 ("cape","tall","Close-up of the girl in a towel cape, eyes closed peacefully, trusting, while a few tiny hairs fall.",{"sora":"neutral"}),
 ("worse","wide","The girl and Kkachi both freeze, staring into a mirror: her bangs are now even shorter, barely there.",{"sora":"surprised","kk":True}),
 ("faint","square",ALONE+"Kkachi faints backwards onto the floor holding the scissors, eyes spirals.",KK),
 ("thumbs","square","Comedic close-up: the girl with almost no bangs gives a calm thumbs up, dot eyes.",{"sora":"happy"}),
 ("trend","wide","The next day at school: three classmates walk in proudly with the exact same super short micro bangs, sparkles around them.",{}),
 ("copy","wide","The girl stands in the hallway as more students with micro bangs pass by; she is surprised.",{"sora":"surprised"}),
 ("peace","wide","Comedic close-up: the girl with micro bangs flashes a calm peace sign, deadpan, sparkles, like a trendsetter.",{"sora":"happy"}),
],[
 {"page":"3v","panels":["night","snip","result"],"panelAt":[0,1.5,3.0],"say":"It's 2 a.m. You decide to cut your own bangs. [deadpan] It does not go well."},
 {"ask":True,"page":"1","panels":["result"],"say":"How do you say, I cut my bangs by myself, and it's a disaster, in Korean?"},
 {"page":"2h","panels":["kkshock","beanie"],"say":"First, the words.| 앞머리, bangs. 혼자, by yourself. 자르다, to cut. And 망하다, to be ruined.","tokens":[ap,alone,cut("자르다","to cut"),ruin("망하다","to be ruined")]},
 {"page":"2v","panels":["class","teacher"],"say":"The bangs are what got cut, so they get| 를.","note":"를 = what got cut","tokens":[ap,reul,alone,cut("자르다","to cut"),ruin("망하다","to be ruined")]},
 {"page":"3L","panels":["hatoff","gasp","blank"],"say":"It already happened. 자르다 is a 르 verb, so it changes shape in the past.| 잘랐어요.","note":"자르다 → 잘랐어요 (르 verbs double the ㄹ)","tokens":[ap,reul,alone,cut("잘랐어요","cut"),ruin("망하다","to be ruined")]},
 {"page":"2h","panels":["kkfix","cape"],"say":"But it went wrong. So you don't stop there. You say| 잘랐는데. I cut them, but.","note":"-는데 = ..., but","tokens":[ap,reul,alone,cut("잘랐는데","cut, but"),ruin("망하다","to be ruined")]},
 {"page":"3T","panels":["worse","faint","thumbs"],"say":"And how did it go? 망하다, in the past.| 망했어요. You'll use this one a lot.","note":"망했어요 = it's ruined","tokens":[ap,reul,alone,cut("잘랐는데","cut, but"),ruin("망했어요","ruined")]},
 {"page":"3v","layout":"full","panels":["trend","copy","peace"],"say":"The next day, half your class has the same bangs. [deadpan] You're a trendsetter now."},
])

# 2. microwave
this=T("this","이","this","pronoun"); kim=T("kim","김밥","kimbap","noun"); jom=T("jom","좀","please (soft)","adverb")
heat=lambda ko,en: T("heat",ko,en,"verb"); give=lambda ko,en: T("give",ko,en,"ending",False,True)
mk("microwave","3am convenience store","이 김밥 좀 데워 주세요.","Could you heat up this kimbap, please?",[
 ("store","wide","3 a.m.: the girl walks into a bright Korean convenience store at night holding a roll of kimbap, sleepy but happy.",{"sora":"happy"}),
 ("buttons","wide","Comedic close-up: a convenience store microwave covered in dozens of tiny buttons; the girl stares at it with dot eyes and a big sweat drop.",{"sora":"neutral"}),
 ("line","wide","Behind the girl at the microwave, a long line of tired night-shift customers waits, all staring at her, one yawning.",{"sora":"worried"}),
 ("clerk","tall","A sleepy young convenience store clerk in a store vest leans on the counter, half-lidded eyes, watching.",{}),
 ("hope","tall","The girl clutches her kimbap to her chest, looking toward the counter with big hopeful sparkly eyes.",{"sora":"happy"}),
 ("offer","wide","The girl holds the kimbap up to the clerk with both hands like a sacred offering, bowing slightly; the clerk blinks.",{"sora":"neutral","refs":["clerk"]}),
 ("take","tall","The same clerk from the reference calmly takes the kimbap and walks to the microwave.",{"refs":["clerk"]}),
 ("press","square","Close-up: one finger presses a single button on the microwave, a little sparkle.",{}),
 ("ding","square","The microwave glows warmly and dings, little musical notes and sparkles around it.",{}),
 ("clap","tall","The girl applauds with stars in her eyes, deeply impressed.",{"sora":"happy"}),
 ("lineclap","tall","The whole line of tired customers applauds too, some wiping tears.",{}),
 ("bench","wide","Outside the convenience store at night: the girl sits on a plastic chair eating the warm kimbap happily under the store lights.",{"sora":"happy"}),
 ("wave","square","The same clerk from the reference waves goodbye from inside the store window, sleepy.",{"refs":["clerk"]}),
 ("kkpj","square","Kkachi arrives in tiny pajamas and a nightcap, annoyed, to bring the girl home.",{"sora":"neutral","kk":True}),
 ("again","wide","Another night: the girl stands at the counter again, watching the microwave intently next to the clerk; she bought nothing.",{"sora":"neutral","refs":["clerk"]}),
 ("tired","wide","Comedic close-up: the same clerk from the reference with dark circles and a sweat drop, forcing a smile.",{"refs":["clerk"]}),
 ("sparkle","wide","Comedic close-up: the girl watching the microwave spin with huge sparkling eyes, utterly fascinated.",{"sora":"happy"}),
],[
 {"page":"3v","panels":["store","buttons","line"],"panelAt":[0,1.8,3.6],"say":"It's 3 a.m. at the convenience store. You want to heat up your kimbap. [deadpan] The microwave has forty buttons."},
 {"ask":True,"page":"1","panels":["buttons"],"say":"How do you ask, could you heat up this kimbap, please, in Korean?"},
 {"page":"2h","panels":["clerk","hope"],"say":"You need two words.| 김밥, and 데우다, to heat up.","tokens":[kim,heat("데우다","to heat up")]},
 {"page":"2v","panels":["offer","hope"],"say":"It's this kimbap, right here, so you put| 이, this, in front.","note":"이 = this","tokens":[this,kim,heat("데우다","to heat up")]},
 {"page":"3L","panels":["take","press","ding"],"say":"You want him to do it for you. So 데우다 becomes 데워, and you add| 주다, to do it for someone.","note":"-어 주다 = do it for me","tokens":[this,kim,heat("데워","heat up"),give("주다","for me")]},
 {"page":"2h","panels":["clap","lineclap"],"say":"You're asking politely, so 주다 becomes| 주세요. Please.","note":"주세요 = please (do it)","tokens":[this,kim,heat("데워","heat up"),give("주세요","please")]},
 {"page":"3T","panels":["bench","wave","kkpj"],"say":"And to sound even softer, put| 좀 before the verb. It makes it a small favor.","note":"좀 = makes a request softer","tokens":[this,kim,jom,heat("데워","heat up"),give("주세요","please")]},
 {"page":"3v","layout":"full","panels":["again","tired","sparkle"],"say":"Now you go every night. [deadpan] You don't buy anything. You just watch him press the button."},
])

# 3. popular
kk=T("kk","까치","Kkachi / magpie","noun"); ga=T("ga","가","who","particle",True); pop=T("pop","인기","popularity","noun"); ga2=T("ga2","가","","particle",True)
me=T("me","저","me","pronoun"); boda=T("boda","보다","than","particle",True); more=T("more","더","more","adverb")
many=lambda ko,en: T("many",ko,en,"verb")
mk("popular","my roommate went viral","까치가 저보다 인기가 더 많아요.","Kkachi is more popular than me.",[
 ("vlog","wide","The girl films a vlog in her apartment, talking cheerfully to a phone on a small tripod, waving.",{"sora":"happy"}),
 ("walk","wide","Same apartment: in the background behind the girl, Kkachi walks past carrying a laundry basket, not noticing the camera.",{"sora":"happy","kk":True}),
 ("viral","wide","Comedic close-up: the girl stares at her phone, the screen bursting with floating hearts and notification bubbles, dot eyes, blank face.",{"sora":"surprised"}),
 ("scroll","tall","The girl scrolls her phone; floating heart icons and tiny cartoon magpie icons pour out of the screen.",{"sora":"neutral"}),
 ("oblivious","tall",ALONE+"Kkachi sits in an armchair reading a book with tiny glasses, completely unaware.",KK),
 ("fans","wide","Outside the apartment building, a crowd of fans holds magpie plushies and signs with drawings of a magpie, cheering.",{}),
 ("peek","wide",ALONE+"Kkachi peeks out of the apartment window at the crowd below, confused, a question mark above its head.",KK),
 ("sign","tall",ALONE+"Kkachi signs autographs with an inked footprint onto a stack of photos at a small table, very serious.",KK),
 ("holdcam","square","The girl stands holding a camera for Kkachi's fans, deadpan, half-lidded eyes.",{"sora":"neutral"}),
 ("faintfan","square","A fan faints happily, clutching a magpie plushie, hearts floating.",{}),
 ("pushed","tall","The girl tries to squeeze into a photo with Kkachi, but fans push her out of the frame; she tilts sideways, blank.",{"sora":"surprised","kk":True}),
 ("sorry","tall",ALONE+"Kkachi looks over its shoulder with an apologetic, guilty face, a sweat drop.",KK),
 ("billboard","wide",ALONE+"A giant billboard over a busy Seoul street shows Kkachi posing with sunglasses; people below take photos.",KK),
 ("noodles","square","The girl stands under the billboard eating cup noodles, looking up, deadpan.",{"sora":"neutral"}),
 ("shades","square",ALONE+"Kkachi wearing sunglasses, looking cool but slightly awkward.",KK),
 ("carpet","wide","A red carpet with camera flashes: Kkachi waves to photographers; behind it the girl carries many bags of snacks.",{"sora":"neutral","kk":True}),
 ("bags","wide","Comedic close-up: the girl loaded with snack bags and a water bottle, sweating, deadpan, like a tired manager.",{"sora":"neutral"}),
 ("thumbs","wide","Comedic close-up: the girl gives a calm thumbs up with a blank face, dot eyes, snack bag on her arm.",{"sora":"happy"}),
],[
 {"page":"3v","panels":["vlog","walk","viral"],"panelAt":[0,1.8,4.0],"say":"You start a vlog. Nobody watches. Then your roommate walks behind you for one second. [deadpan] That video blows up."},
 {"ask":True,"page":"1","panels":["viral"],"say":"How do you say, Kkachi is more popular than me, in Korean?"},
 {"page":"2h","panels":["scroll","oblivious"],"say":"Here are the words.| 까치, your roommate's name, which is also the Korean word for magpie. 인기, popularity. And 많다, to be a lot.","tokens":[kk,pop,many("많다","to be a lot")]},
 {"page":"2v","panels":["fans","peek"],"say":"Korean doesn't say someone is popular. It says their popularity is a lot. So both nouns get| 가.","note":"인기가 많다 = to be popular","tokens":[kk,ga,pop,ga2,many("많다","to be a lot")]},
 {"page":"3L","panels":["sign","holdcam","faintfan"],"say":"Make it polite.| 많아요.","note":"많아요 = is a lot (polite)","tokens":[kk,ga,pop,ga2,many("많아요","is a lot")]},
 {"page":"2h","panels":["pushed","sorry"],"say":"Now the comparison. 저, me, plus| 보다, than. 저보다, than me.","note":"보다 = than","tokens":[kk,ga,me,boda,pop,ga2,many("많아요","is a lot")]},
 {"page":"3T","panels":["billboard","noodles","shades"],"say":"And it's more, so you add| 더 right before 많아요.","note":"더 = more","tokens":[kk,ga,me,boda,pop,ga2,more,many("많아요","is a lot")]},
 {"page":"3v","layout":"full","panels":["carpet","bags","thumbs"],"say":"So now you're Kkachi's manager. [deadpan] You carry the snacks."},
])

# 4. tomorrow
tm=T("tm","내일","tomorrow","noun"); buteo=T("buteo","부터","starting","particle",True); every=T("every","매일","every day","adverb")
wo=lambda ko,en: T("wo",ko,en,"verb")
mk("tomorrow","new me starting tomorrow","내일부터 매일 운동할 거예요.","I'm going to work out every day, starting tomorrow.",[
 ("shop","wide","The girl at a sports store with her arms piled high with workout gear, dumbbells, a yoga mat and a headband, sparkly and determined.",{"sora":"determined"}),
 ("gear","wide","At home, the girl poses in a loose oversized t-shirt, baggy track pants and a sweatband, holding tiny dumbbells, flexing proudly.",{"sora":"determined"}),
 ("couch","wide","The girl lies flat on the sofa in her full workout outfit eating a big bag of chips; Kkachi stands nearby staring at her, unimpressed.",{"sora":"neutral","kk":True}),
 ("alarm","tall","Early morning: an alarm clock rings on a nightstand; the girl's hand slaps it off from under a big blanket.",{}),
 ("whistle","tall","Kkachi stands on the girl's bed blowing a coach's whistle, wearing a tiny sports cap; the girl is a lump under the blanket.",KK),
 ("pushup","wide","The girl does one push-up on a yoga mat and collapses flat, face down, soul leaving her body.",{"sora":"neutral"}),
 ("count","wide",ALONE+"Kkachi holds a clipboard and a stopwatch, deadpan, half-lidded eyes.",KK),
 ("jog","tall","The girl jogging in workout gear stops dead in front of a street tteokbokki stall, drawn by the smell, sparkly eyes.",{"sora":"happy"}),
 ("fishcake","square","The girl eats a skewer of fish cake at the stall in her sweatband, blissful.",{"sora":"happy"}),
 ("chase","square",ALONE+"Kkachi runs down the street in a tiny tracksuit, sweating, determined.",KK),
 ("oath","tall","Night: the girl sits up in bed raising one hand like taking an oath, very serious face.",{"sora":"determined"}),
 ("skeptic","tall",ALONE+"Kkachi sits at the foot of the bed with arms crossed, half-lidded skeptical eyes.",KK),
 ("day2","wide","The girl lies on the sofa in workout clothes in a loose oversized grey t-shirt and baggy track pants, surrounded by even more snack bags, perfectly content.",{"sora":"happy"}),
 ("day3","wide","The girl buried under a small mountain of snack bags on the sofa, only her face and a peace sign visible.",{"sora":"happy"}),
 ("buff","wide",ALONE+"Kkachi has secretly done all the workouts and is now hilariously buff and muscular, still wearing its striped scarf, flexing in the mirror.",KK),
],[
 {"page":"3v","panels":["shop","gear","couch"],"panelAt":[0,1.6,3.2],"say":"You decide to get fit. You buy all the gear. [deadpan] Then you lie down."},
 {"ask":True,"page":"1","panels":["couch"],"say":"How do you say, I'm going to work out every day, starting tomorrow, in Korean?"},
 {"page":"2h","panels":["alarm","whistle"],"say":"The words.| 내일, tomorrow. And 운동하다, to work out.","tokens":[tm,wo("운동하다","to work out")]},
 {"page":"2v","panels":["pushup","count"],"say":"Not just tomorrow. Starting tomorrow. So 내일 gets| 부터.","note":"부터 = starting from","tokens":[tm,buteo,wo("운동하다","to work out")]},
 {"page":"3L","panels":["jog","fishcake","chase"],"say":"Every single day.| 매일.","note":"매일 = every day","tokens":[tm,buteo,every,wo("운동하다","to work out")]},
 {"page":"2h","panels":["oath","skeptic"],"say":"It's a plan, so it goes in the future. 운동하다 becomes| 운동할 거예요. I'm going to work out.","note":"-ㄹ 거예요 = going to","tokens":[tm,buteo,every,wo("운동할 거예요","going to work out")]},
 {"page":"3v","layout":"full","panels":["day2","day3","buff"],"say":"The next day, you say it again. And the next day. [amused] Kkachi is the one who got fit."},
])

# 5. spicy
jeo=T("jeo","저","me","pronoun"); neun=T("neun","는","as for","particle",True); spicy=lambda ko,en: T("spicy",ko,en,"verb")
food=T("food","음식","food","noun"); eul=T("eul","을","what","particle",True); mot=T("mot","못","can't","adverb")
eat=lambda ko,en: T("eat",ko,en,"verb")
mk("spicy","the spiciest tteokbokki in seoul","저는 매운 음식을 못 먹어요.","I can't eat spicy food.",[
 ("table","wide","A small Korean tteokbokki restaurant: the girl sits at a table in front of a bubbling bright red pot of tteokbokki, giving a confident thumbs up; Kkachi sits beside her looking worried.",{"sora":"happy","kk":True}),
 ("bite","wide","Close-up: the girl calmly takes one bite of a red rice cake with chopsticks, totally relaxed.",{"sora":"neutral"}),
 ("fire","wide","Comedic: the girl breathes a huge blast of fire like a dragon, hair standing straight up, steam shooting from her ears, a sprinkler going off above.",{"sora":"surprised"}),
 ("milk","wide","The girl chugs a giant carton of milk, tears streaming comically.",{"sora":"worried"}),
 ("fan","wide","Kkachi frantically fans the girl with a menu, sweat drops flying; she sits limp in her chair.",{"sora":"worried","kk":True}),
 ("lips","tall","Comedic close-up: the girl's lips are huge, puffy and bright red, eyes watering, dot eyes.",{"sora":"worried"}),
 ("ice","square","The girl holds ice cubes on her tongue, deadpan, steam rising.",{"sora":"neutral"}),
 ("bucket","square",ALONE+"Kkachi carries a whole bucket of ice with both wings, struggling.",KK),
 ("floor","tall","The girl lies flat on the restaurant floor, a little ghost of herself floating up out of her body.",{"sora":"neutral"}),
 ("owner","tall","The restaurant owner, a cheerful middle-aged Korean lady in an apron, leans over to check, laughing.",{}),
 ("spoon","wide","The girl, recovered, holds a spoon over the pot with a trembling hand, sweat drop, determined but scared.",{"sora":"worried"}),
 ("steam","wide","Close-up: the red tteokbokki pot bubbling ominously with dramatic steam and a menacing glow.",{}),
 ("nope","wide","The girl pushes the pot away and crosses her arms in a big X, eyes shut, refusing.",{"sora":"determined"}),
 ("laugh","square","The same restaurant owner from the reference laughs heartily, holding her stomach.",{"refs":["owner"]}),
 ("calm","square",ALONE+"Kkachi calmly eats the spicy tteokbokki with chopsticks, completely fine, not even sweating.",KK),
 ("order","wide","Another day at the same restaurant: the girl orders by pinching her fingers to mean 'just a tiny bit', very serious.",{"sora":"neutral"}),
 ("mild","wide","A pale, mild-looking pot of tteokbokki arrives at the table, looking harmless.",{}),
 ("puff","wide","Comedic close-up: the girl takes a bite and breathes out a small puff of fire anyway, dot eyes, deadpan.",{"sora":"neutral"}),
],[
 {"page":"3v","panels":["table","bite","fire"],"panelAt":[0,2.0,3.8],"say":"Your friends dare you to eat the spiciest tteokbokki in Seoul. You say it's nothing. [deadpan] It is not nothing."},
 {"ask":True,"page":"1","panels":["fire"],"say":"How do you say, I can't eat spicy food, in Korean?"},
 {"page":"2v","panels":["milk","fan"],"say":"The words.| 저, me. 맵다, to be spicy. 음식, food. And 먹다, to eat.","tokens":[jeo,spicy("맵다","to be spicy"),food,eat("먹다","to eat")]},
 {"page":"3L","panels":["lips","ice","bucket"],"say":"You're talking about yourself, so 저 gets| 는. As for me.","note":"는 = as for (the topic)","tokens":[jeo,neun,spicy("맵다","to be spicy"),food,eat("먹다","to eat")]},
 {"page":"2h","panels":["floor","owner"],"say":"Spicy is describing the food, so it changes shape.| 매운. The ㅂ turns into 운.","note":"맵다 → 매운 (describes a noun)","tokens":[jeo,neun,spicy("매운","spicy"),food,eat("먹다","to eat")]},
 {"page":"2v","panels":["spoon","steam"],"say":"The food is the thing you can't eat, so it gets| 을. And 먹다 becomes polite: 먹어요.","note":"을 = what you eat","tokens":[jeo,neun,spicy("매운","spicy"),food,eul,eat("먹어요","eat")]},
 {"page":"3T","panels":["nope","laugh","calm"],"say":"But you can't. So right before the verb, you put| 못. Can't.","note":"못 = can't","tokens":[jeo,neun,spicy("매운","spicy"),food,eul,mot,eat("먹어요","eat")]},
 {"page":"3v","layout":"full","panels":["order","mild","puff"],"say":"Next time, you order the mild one. [deadpan] It's still too spicy."},
])
print("ok")
