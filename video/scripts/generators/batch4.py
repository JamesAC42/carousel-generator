import json
OUT="/home/user/carousel-generator/video/build/"
def T(i,ko,en,k,j=False,keep=False):
    d=dict(id=i,ko=ko,en=en,kind=k)
    if j: d["join"]=True
    if keep: d["keep"]=True
    return d
KK={"kk":True}
ALONE="Kkachi is ALONE; the girl is NOT in this panel. "
def page(sc,ps):
    sh=[sc[p]["shape"] for p in ps]
    if len(ps)==1: return "1"
    if len(ps)==2: return "2h" if all(s=="tall" for s in sh) else "2v"
    if sh[0]=="tall": return "3L"
    if all(s=="wide" for s in sh): return "3v"
    return "3T"
def mk(slug,ko,en,scenes,openp,steps,final):
    H=f"build/{slug}/"; sc={}
    for key,shape,prompt,*rest in scenes:
        o=rest[0] if rest else {}
        d={"shape":shape,"image":H+key+".jpg","prompt":prompt}
        if o.get("sora"): d["sora"]=o["sora"]
        if o.get("kk"): d["kkachi"]=True
        if o.get("refs"): d["refs"]=[H+r+".jpg" for r in o["refs"]]
        sc[key]=d
    q = "How do you ask, " if en.endswith("?") else "How do you say, "
    beats=[{"open":True,"page":"1","panels":[openp],"tokens":steps[-1][2],"say":f"{q}{en.rstrip('.?!')}, in Korean?"}]
    for panels,say,toks,*note in steps:
        b={"page":page(sc,panels),"panels":panels,"say":say,"tokens":toks}
        if note: b["note"]=note[0]
        beats.append(b)
    beats.append({"final":True,"layout":"split","page":page(sc,final),"panels":final,
        "say":f"And now you've said, {ko.rstrip('.?!')}, in Korean.","sfx":[{"name":"chime","at":"end","volume":0.25}]})
    v={"slug":slug,"style":"manga","voice":"cgSgspJ2msm6clMCkdW9","tempo":1.0,
       "voiceSettings":{"stability":0.5,"similarity_boost":0.75,"style":0.3,"speed":1.1},"pad":0.45,"gapStop":0.3,
       "sfxScale":0.35,"music":"music/caper-1.mp3","musicVolume":0.15,"endCard":1.6,
       "hook":"","target":{"ko":ko,"en":en},"scenes":sc,"beats":beats}
    json.dump(v,open(OUT+slug+".json","w"),ensure_ascii=False,indent=2); open(OUT+slug+".json","a").write("\n")



# 1. slowly
slow=T("slow","천천히","slowly","adverb"); say=lambda ko,en: T("say",ko,en,"verb"); give=lambda ko,en: T("give",ko,en,"ending",False,True)
mk("slowly","천천히 말해 주세요.","Please speak slowly.",[
 ("speed","wide","Comedic: a Korean shop clerk talks so fast that speech lines and wind blow the girl's hair straight back; she grips the counter with dot eyes.",{"sora":"surprised"}),
 ("shop","wide","The girl walks into a small Korean phone shop, cheerful, holding her phone.",{"sora":"happy"}),
 ("clerk","tall","An energetic young Korean phone shop clerk talking a mile a minute, gesturing, friendly.",{}),
 ("spin","square","Comedic close-up: the girl's eyes turn into spirals, dizzy.",{"sora":"surprised"}),
 ("palm","tall","The girl gently raises both palms toward the same clerk from the reference, asking him to slow down, polite smile.",{"sora":"neutral","refs":["clerk"]}),
 ("turtle","wide","The same clerk from the reference now speaks very slowly, with a tiny cartoon turtle drawn beside him as a joke, smiling.",{"refs":["clerk"]}),
 ("nod","square","The girl nods along happily, a lightbulb above her head.",{"sora":"happy"}),
 ("done","wide","The girl leaves the shop holding a new phone case, very pleased.",{"sora":"happy"}),
 ("kksnail","tall",ALONE+"Kkachi walks extremely slowly behind a snail on a sidewalk, impatient.",KK),
],"speed",[
 (["shop","clerk"],"Here are the words.| 천천히, slowly. 말하다, to speak.",[slow,say("말하다","to speak")]),
 (["spin","palm"],"Now the key part. You want them to do it for you. So 말하다 becomes 말해, and you add 주다.| 말해 주다.",[slow,say("말해","speak"),give("주다","for me")],"-어 주다 = do it for me"),
 (["turtle","nod"],"Last, make it polite. 주다 becomes| 주세요. Please.",[slow,say("말해","speak"),give("주세요","please")]),
],["done","kksnail"])

# 2. menu
eng=T("eng","영어","English","noun"); menu=T("menu","메뉴","menu","noun"); have=lambda ko,en: T("have",ko,en,"verb")
mk("menu","영어 메뉴 있어요?","Do you have an English menu?",[
 ("wall","wide","Comedic: the girl in a Korean restaurant stares at a huge wall menu covered in Korean handwriting, her soul leaving her body as a little ghost. The menu is squiggles, no readable text.",{"sora":"surprised"}),
 ("enter","wide","The girl enters a cozy, busy Korean restaurant, hungry, sniffing the air happily.",{"sora":"happy"}),
 ("stare","square","Comedic close-up: the girl squints hard, a big sweat drop.",{"sora":"worried"}),
 ("ajumma","tall","A warm Korean restaurant owner lady in an apron walks over with a notepad, smiling.",{}),
 ("ask","wide","The girl asks the same owner lady from the reference a question, pointing at the menu, hopeful.",{"sora":"neutral","refs":["ajumma"]}),
 ("hand","tall","The same owner lady from the reference proudly hands over a laminated picture menu.",{"refs":["ajumma"]}),
 ("pics","square","Close-up of a laminated menu with photos of food: stew, rice, pancakes. No readable text.",{}),
 ("feast","wide","The girl happily eats a big Korean meal with many side dishes, sparkles.",{"sora":"happy"}),
 ("kkpoint","tall",ALONE+"Kkachi points its wing at a picture on a menu with great seriousness.",KK),
],"wall",[
 (["enter","stare"],"Here are the words.| 영어, English. 메뉴, menu. 있다, to have, or to exist.",[eng,menu,have("있다","to have")]),
 (["ajumma","ask"],"Now the ending. Make 있다 polite.| 있어요. It means there is, or I have.",[eng,menu,have("있어요","is there")],"있다 → 있어요"),
 (["hand","pics"],"Last, the question. In Korean, you don't change the words. You just raise your voice at the end.| 있어요?",[eng,menu,have("있어요?","is there?")],"question = same words, rising voice"),
],["feast","kkpoint"])

# 3. station
st=T("st","지하철역","subway station","noun"); i_=T("i","이","subject","particle",True); eodi=T("eodi","어디","where","pronoun"); e=T("e","에","at","particle",True)
mk("station","지하철역이 어디에 있어요?","Where is the subway station?",[
 ("map","wide","Comedic: the girl on a Seoul street holds a paper map upside down and sideways, completely tangled in it, while people walk past.",{"sora":"worried"}),
 ("lost","wide","The girl walks through a maze of small Seoul alleys, confused, question marks above her.",{"sora":"worried"}),
 ("phone","square","Close-up: the girl's phone screen shows a red empty battery icon.",{}),
 ("student","tall","A friendly Korean college student with headphones around his neck notices her and smiles.",{}),
 ("ask","wide","The girl politely asks the same student from the reference for directions, hands together.",{"sora":"neutral","refs":["student"]}),
 ("point","tall","The same student from the reference points down the road toward a subway entrance sign with a train icon.",{"refs":["student"]}),
 ("stairs","wide","The girl happily runs down the stairs into a Seoul subway station, sparkles.",{"sora":"happy"}),
 ("train","wide","The girl sits on a Seoul subway train, relieved, Kkachi asleep on her lap.",{"sora":"happy","kk":True}),
 ("kkmap","tall",ALONE+"Kkachi holds a tiny map perfectly the right way up, smug.",KK),
],"map",[
 (["lost","phone"],"Here are the words.| 지하철역, subway station. 어디, where. 있다, to be somewhere.",[st,eodi,have("있다","to be (at)")]),
 (["student","ask"],"Now the particles. The station is what you're asking about, so it gets| 이. And where at is 어디에.",[st,i_,eodi,e,have("있다","to be (at)")],"이 = subject, 에 = at"),
 (["point","stairs"],"Last, make it polite and ask it.| 있어요?",[st,i_,eodi,e,have("있어요?","is it?")]),
],["train","kkmap"])

# 4. allergy
me=T("me","저","me","pronoun"); neun=T("neun","는","as for","particle",True); pn=T("pn","땅콩","peanut","noun"); al=T("al","알레르기","allergy","noun"); ga=T("ga","가","subject","particle",True)
mk("allergy","저는 땅콩 알레르기가 있어요.","I'm allergic to peanuts.",[
 ("pnut","wide","Comedic: a giant cartoon peanut chases the girl down a street, she runs in panic with motion lines, cute not scary.",{"sora":"surprised"}),
 ("order","wide","The girl at a Korean street food stall points at a pastry, happy.",{"sora":"happy"}),
 ("seller","tall","A cheerful Korean street food seller sprinkles crushed peanuts on top of a pastry.",{}),
 ("freeze","square","Comedic close-up: the girl freezes in horror, face pale, a single sweat drop.",{"sora":"surprised"}),
 ("cross","tall","The girl makes a big X with her arms toward the same seller from the reference, serious.",{"sora":"determined","refs":["seller"]}),
 ("new","wide","The same seller from the reference makes a fresh pastry without peanuts, giving a thumbs up.",{"refs":["seller"]}),
 ("eat","square","The girl happily bites the safe pastry, sparkles.",{"sora":"happy"}),
 ("walk","wide","The girl walks home happily with the pastry; Kkachi carries a little bag of peanuts far away from her.",{"sora":"happy","kk":True}),
 ("kkguard","tall",ALONE+"Kkachi stands guard with a tiny sign showing a crossed-out peanut drawing.",KK),
],"pnut",[
 (["order","seller"],"Here are the words.| 저, me. 땅콩, peanut. 알레르기, allergy. 있다, to have.",[me,pn,al,have("있다","to have")]),
 (["freeze","cross"],"Now the particles. You're talking about yourself, so 저 gets 는. And the allergy is the thing you have, so it gets 가.| 저는, 알레르기가.",[me,neun,pn,al,ga,have("있다","to have")],"는 = as for me, 가 = subject"),
 (["new","eat"],"Last, make it polite.| 있어요. Korean says an allergy exists for you.",[me,neun,pn,al,ga,have("있어요","have")]),
],["walk","kkguard"])

# 5. card
card=T("card","카드","card","noun"); ro=T("ro","로","with","particle",True); pay=lambda ko,en: T("pay",ko,en,"verb"); ok=lambda ko,en: T("ok",ko,en,"ending",False,True)
mk("card","카드로 계산해도 돼요?","Can I pay by card?",[
 ("coins","wide","Comedic: at a Korean market stall the girl dumps a mountain of foreign coins and a seashell on the counter while the seller stares.",{"sora":"neutral"}),
 ("pick","wide","The girl picks out snacks at a small Korean market stall, arms full, happy.",{"sora":"happy"}),
 ("wallet","square","Close-up: the girl opens an almost empty wallet; a moth flies out, comedic.",{}),
 ("seller","tall","A calm older Korean market seller waits behind the counter with a card reader.",{}),
 ("hold","wide","The girl holds up a bank card toward the same seller from the reference, hopeful.",{"sora":"neutral","refs":["seller"]}),
 ("okay","tall","The same seller from the reference smiles and makes an OK sign.",{"refs":["seller"]}),
 ("tap","square","ONE single image, not a comic page. Close-up: a hand taps a plain blue bank card with no picture on it onto a card reader, a little beep sparkle. No people's faces.",{}),
 ("happy","wide","The girl walks away hugging her snacks, very happy.",{"sora":"happy"}),
 ("kkcoins","tall",ALONE+"Kkachi scoops up the pile of coins and the seashell into a tiny bag, pleased.",KK),
],"coins",[
 (["pick","wallet"],"Here are the words.| 카드, card. 계산하다, to pay.",[card,pay("계산하다","to pay")]),
 (["seller","hold"],"Now the particle. You pay with a card, so 카드 gets| 로. With.",[card,ro,pay("계산하다","to pay")],"로 = with, by"),
 (["okay","tap"],"Now the key part. Asking for permission is a pattern: 해도 돼요. Is it okay if I do it?| 계산해도 돼요?",[card,ro,pay("계산해도","even if I pay"),ok("돼요?","is it okay?")],"-어도 돼요? = may I?"),
],["happy","kkcoins"])
