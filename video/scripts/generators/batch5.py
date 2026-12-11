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
    v={"slug":slug,"style":"manga","voice":"PStJ2DzQnh8zxG5PDf1s","tempo":1.0,
       "voiceSettings":{"stability":0.5,"similarity_boost":0.75,"style":0.3,"speed":1.1},"pad":0.45,"gapStop":0.3,
       "sfxScale":0.35,"music":"music/caper-1.mp3","musicVolume":0.15,"endCard":1.6,
       "hook":"","target":{"ko":ko,"en":en},"scenes":sc,"beats":beats}
    json.dump(v,open(OUT+slug+".json","w"),ensure_ascii=False,indent=2); open(OUT+slug+".json","a").write("\n")



V=lambda i,ko,en: T(i,ko,en,"verb"); EN=lambda i,ko,en: T(i,ko,en,"ending",False,True)

# 1. lost: 길을 잃었어요.
gil=T("gil","길","way, road","noun"); eul=T("eul","을","object","particle",True)
mk("lost","길을 잃었어요.","I'm lost.",[
 ("maze","wide","Comedic: the girl stands in the middle of a giant maze of identical Seoul alleys, holding a map upside down, a question mark over her head.",{"sora":"surprised"}),
 ("walk","wide","The girl happily explores a Seoul neighborhood with a paper map, sightseeing.",{"sora":"happy"}),
 ("spin","square","Close-up: the girl turns the map around and around, dizzy, sweat drop.",{"sora":"worried"}),
 ("police","tall","A friendly young Korean police officer standing near a small police box, smiling.",{}),
 ("ask","wide","The girl walks up to the same police officer from the reference, holding out her map, embarrassed.",{"sora":"worried","refs":["police"]}),
 ("point","tall","The same police officer from the reference points helpfully down the street.",{"refs":["police"]}),
 ("found","wide","The girl arrives at her destination, a pretty palace gate, cheering.",{"sora":"happy"}),
 ("kkmap","tall",ALONE+"Kkachi studies a tiny map very seriously while sitting on a bench, wearing small glasses.",KK),
],"maze",[
 (["walk","spin"],"Here are the words.| 길, way or road. 잃다, to lose.",[gil,V("v","잃다","to lose")]),
 (["police","ask"],"Now the particle. The way is the thing you lost, so 길 gets| 을.",[gil,eul,V("v","잃다","to lose")],"을 = the thing you lose"),
 (["point","spin"],"Last, the tense. You already lost it, so use the past.| 잃었어요. Korean literally says, I lost the road.",[gil,eul,V("v","잃었어요","lost")],"past: -었어요"),
],["found","kkmap"])

# 2. whatsgood: 뭐가 맛있어요?
mwo=T("mwo","뭐","what","pronoun"); ga=T("ga","가","subject","particle",True)
mk("whatsgood","뭐가 맛있어요?","What's good here?",[
 ("menu","wide","Comedic: the girl sits at a Korean restaurant holding a gigantic menu taller than her, totally lost, tiny dot eyes.",{"sora":"surprised"}),
 ("sit","wide","The girl sits down at a cozy Korean restaurant table, excited and hungry.",{"sora":"happy"}),
 ("think","square","Close-up: the girl taps her chin, thinking hard, many food thought bubbles.",{"sora":"neutral"}),
 ("owner","tall","A cheerful middle-aged Korean restaurant owner in an apron, arms crossed proudly.",{}),
 ("ask","wide","The girl asks the same owner from the reference a question, pointing at the menu, curious.",{"sora":"neutral","refs":["owner"]}),
 ("thumbs","tall","The same owner from the reference gives a big thumbs up, holding a steaming pot of kimchi stew.",{"refs":["owner"]}),
 ("eat","wide","The girl eats kimchi stew with rice, eyes sparkling, delighted.",{"sora":"happy"}),
 ("kkspoon","tall",ALONE+"Kkachi holds a tiny spoon and taste-tests a bowl of stew like a serious food critic.",KK),
],"menu",[
 (["sit","think"],"Here are the words.| 뭐, what. 맛있다, to be tasty.",[mwo,V("v","맛있다","to be tasty")]),
 (["owner","ask"],"Now the particle. What is the thing that's tasty, so 뭐 gets| 가.",[mwo,ga,V("v","맛있다","to be tasty")],"가 = the subject"),
 (["thumbs","think"],"Last, make it polite, and raise your voice to ask.| 맛있어요? What's tasty here?",[mwo,ga,V("v","맛있어요?","is tasty?")],"question = rising voice"),
],["eat","kkspoon"])

# 3. photo: 사진 좀 찍어 주세요.
sajin=T("sajin","사진","photo","noun"); jom=T("jom","좀","please (softener)","adverb")
mk("photo","사진 좀 찍어 주세요.","Could you take a photo, please?",[
 ("selfie","wide","Comedic: the girl tries to take a selfie in front of a palace with her arm stretched impossibly long like rubber, struggling.",{"sora":"worried"}),
 ("palace","wide","The girl stands in front of Gyeongbokgung palace, admiring it, holding her phone.",{"sora":"happy"}),
 ("fail","square","Close-up of a phone screen showing a blurry photo of only half the girl's face, comedic. No text.",{}),
 ("tourist","tall","A friendly young Korean woman in a hanbok rental outfit walking by, smiling.",{}),
 ("ask","wide","The girl holds out her phone to the same woman from the reference, asking politely with a small bow.",{"sora":"neutral","refs":["tourist"]}),
 ("snap","tall","The same woman from the reference takes a photo with the phone, crouching for a good angle.",{"refs":["tourist"]}),
 ("pose","wide","The girl does a cute V-sign pose in front of the palace, beaming.",{"sora":"happy"}),
 ("kkpose","tall",ALONE+"Kkachi strikes a dramatic model pose in front of a palace wall.",KK),
],"selfie",[
 (["palace","fail"],"Here are the words.| 사진, photo. 찍다, to take.",[sajin,V("v","찍다","to take")]),
 (["tourist","ask"],"Now the key part. You want them to do it for you. So 찍다 becomes 찍어, and you add| 주세요. Please.",[sajin,V("v","찍어","take"),EN("give","주세요","please")],"-어 주세요 = please do it for me"),
 (["snap","fail"],"Last, soften it. Add 좀 after the photo. It makes the ask gentle.| 사진 좀 찍어 주세요.",[sajin,jom,V("v","찍어","take"),EN("give","주세요","please")],"좀 = softens a request"),
],["pose","kkpose"])

# 4. sithere: 여기 앉아도 돼요?
yeogi=T("yeogi","여기","here","pronoun")
mk("sithere","여기 앉아도 돼요?","Can I sit here?",[
 ("cafe","wide","Comedic: the girl stands frozen in a packed cafe holding a tray with a drink, every seat taken, a spotlight on one empty chair next to a stranger.",{"sora":"worried"}),
 ("enter","wide","The girl walks into a busy Korean cafe holding an iced coffee and a pastry on a tray.",{"sora":"happy"}),
 ("look","square","Close-up: the girl scans the room, sweat drop, nervous.",{"sora":"worried"}),
 ("student","tall","A calm Korean university student studying at a cafe table with a laptop, an empty chair across from him.",{}),
 ("ask","wide","The girl points at the empty chair across from the same student from the reference, asking politely.",{"sora":"neutral","refs":["student"]}),
 ("nod","tall","The same student from the reference smiles and gestures to the chair, welcoming.",{"refs":["student"]}),
 ("sit","wide","The girl sits happily with her drink and pastry, relieved, sparkles.",{"sora":"happy"}),
 ("kkchair","tall",ALONE+"Kkachi sits proudly on a tall cafe chair, feet dangling, sipping a tiny drink.",KK),
],"cafe",[
 (["enter","look"],"Here are the words.| 여기, here. 앉다, to sit.",[yeogi,V("v","앉다","to sit")]),
 (["student","ask"],"Now the key part. To ask permission, Korean uses a pattern: 아도 돼요. Is it okay if I.| 앉아도 돼요?",[yeogi,V("v","앉아도","even if I sit"),EN("ok","돼요?","is it okay?")],"-아도 돼요? = may I?"),
 (["nod","look"],"So the whole thing is, here, is it okay if I sit?| 여기 앉아도 돼요?",[yeogi,V("v","앉아도","even if I sit"),EN("ok","돼요?","is it okay?")]),
],["sit","kkchair"])

# 5. togo: 이거 포장해 주세요.
igeo=T("igeo","이거","this","pronoun")
mk("togo","이거 포장해 주세요.","This to go, please.",[
 ("stack","wide","Comedic: the girl at a bakery counter tries to carry ten pastries in her bare arms, wobbling, pastries falling.",{"sora":"surprised"}),
 ("bakery","wide","The girl looks at a glass case full of cute Korean bakery pastries, delighted.",{"sora":"happy"}),
 ("choose","square","Close-up: the girl points at a strawberry cream bun behind glass.",{"sora":"happy"}),
 ("baker","tall","A friendly young Korean bakery worker in a white cap and apron behind the counter.",{}),
 ("ask","wide","The girl points at a pastry and makes a carrying gesture toward the same worker from the reference.",{"sora":"neutral","refs":["baker"]}),
 ("box","tall","The same worker from the reference places the pastry in a cute paper box and ties a ribbon.",{"refs":["baker"]}),
 ("walk","wide","The girl walks home hugging a pastry box, humming happily.",{"sora":"happy"}),
 ("kkbox","tall",ALONE+"Kkachi peeks inside a small bakery box, eyes sparkling.",KK),
],"stack",[
 (["bakery","choose"],"Here are the words.| 이거, this. 포장하다, to pack, or to wrap to go.",[igeo,V("v","포장하다","to pack")]),
 (["baker","ask"],"Now the key part. You want them to do it for you. So 포장하다 becomes 포장해, and you add 주다.| 포장해 주다.",[igeo,V("v","포장해","pack"),EN("give","주다","for me")],"-해 주다 = do it for me"),
 (["box","choose"],"Last, make it polite.| 주세요. Please.",[igeo,V("v","포장해","pack"),EN("give","주세요","please")]),
],["walk","kkbox"])

# 6. howlong: 얼마나 걸려요?
eolmana=T("eolmana","얼마나","how long","adverb")
mk("howlong","얼마나 걸려요?","How long does it take?",[
 ("wait","wide","Comedic: the girl waits at a bus stop so long that she has a long white beard and cobwebs, still holding her bag.",{"sora":"neutral"}),
 ("stop","wide","The girl arrives at a Seoul bus stop, checking the time on her phone.",{"sora":"neutral"}),
 ("clock","square","Close-up: the girl stares at her wristwatch, sweat drop, impatient.",{"sora":"worried"}),
 ("grandpa","tall","A kind elderly Korean man in a flat cap waiting at the bus stop, holding a newspaper.",{}),
 ("ask","wide","The girl politely asks the same elderly man from the reference a question, pointing down the road.",{"sora":"neutral","refs":["grandpa"]}),
 ("fingers","tall","The same elderly man from the reference holds up five fingers with a gentle smile.",{"refs":["grandpa"]}),
 ("bus","wide","A green Seoul city bus pulls up and the girl hops on, relieved and happy.",{"sora":"happy"}),
 ("kksnail","tall",ALONE+"Kkachi rides on the back of a snail, tapping a tiny wristwatch impatiently.",KK),
],"wait",[
 (["stop","clock"],"Here are the words.| 얼마나, how much, or how long. 걸리다, to take time.",[eolmana,V("v","걸리다","to take time")]),
 (["grandpa","ask"],"Now make it polite. 걸리다 becomes| 걸려요.",[eolmana,V("v","걸려요","takes")],"걸리다 → 걸려요"),
 (["fingers","clock"],"Last, raise your voice to ask.| 얼마나 걸려요? How long does it take?",[eolmana,V("v","걸려요?","does it take?")],"question = rising voice"),
],["bus","kksnail"])

# 7. help: 도와주세요!
mk("help","도와주세요!","Please help me!",[
 ("stuck","wide","Comedic: the girl is stuck halfway through a subway turnstile, legs flailing, her backpack caught.",{"sora":"surprised"}),
 ("station","wide","The girl hurries through a Seoul subway station with a big rolling suitcase.",{"sora":"neutral"}),
 ("heavy","square","Close-up: the girl strains to lift her huge suitcase up a staircase, red-faced, comedic.",{"sora":"worried"}),
 ("staff","tall","A friendly young Korean subway station staff member in uniform, standing ready.",{}),
 ("ask","wide","The girl waves for help toward the same staff member from the reference, suitcase beside her.",{"sora":"worried","refs":["staff"]}),
 ("carry","tall","The same staff member from the reference carries the giant suitcase up the stairs with ease.",{"refs":["staff"]}),
 ("bow","wide","The girl bows deeply in thanks at the top of the stairs, happy.",{"sora":"happy"}),
 ("kkpush","tall",ALONE+"Kkachi pushes a tiny suitcase with all its strength, sweating.",KK),
],"stuck",[
 (["station","heavy"],"Here is the word.| 돕다, to help.",[V("v","돕다","to help")]),
 (["staff","ask"],"Now the key part. You want them to do it for you. 돕다 changes to 도와, and you add 주다.| 도와주다.",[V("v","도와","help"),EN("give","주다","for me",)],"돕다 → 도와 (ㅂ becomes 오/우)"),
 (["carry","heavy"],"Last, make it polite.| 도와주세요! Please help me!",[V("v","도와","help"),EN("give","주세요!","please")]),
],["bow","kkpush"])
