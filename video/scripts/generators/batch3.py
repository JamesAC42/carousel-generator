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


# 1. bathroom
hw=T("hw","화장실","bathroom","noun"); i_=T("i","이","subject","particle",True); eodi=T("eodi","어디","where","pronoun")
be=lambda ko,en,j=False: T("be",ko,en,"ending",j)
mk("bathroom","화장실이 어디예요?","Where is the bathroom?",[
 ("dance","wide","Comedic: the girl in the middle of a busy Seoul shopping street doing a tiny desperate knees-together dance, sweat drops, holding a giant bubble tea.",{"sora":"worried"}),
 ("tea","wide","The girl happily finishes a huge bubble tea on a sunny Seoul street, sparkles.",{"sora":"happy"}),
 ("uhoh","square","Comedic close-up: the girl freezes, eyes wide, a single sweat drop, realizing she needs the bathroom.",{"sora":"surprised"}),
 ("signs","wide","The girl looks around at many Korean shop signs, confused, question marks floating above her head. Signs are colorful shapes, no readable text.",{"sora":"worried"}),
 ("halmoni","tall","A kind old Korean grandmother at a fruit stall smiles warmly at the viewer.",{}),
 ("ask","wide","The girl politely asks the same grandmother from the reference something, both hands together; the grandmother smiles.",{"sora":"neutral","refs":["halmoni"]}),
 ("point","tall","The same grandmother from the reference points down the street with confidence.",{"refs":["halmoni"]}),
 ("run","wide","The girl sprints down the street at comic speed, dust cloud behind her, still holding the empty bubble tea cup.",{"sora":"worried"}),
 ("relief","wide","The girl walks out of a public restroom glowing with peace, sparkles and flowers around her, eyes closed.",{"sora":"happy"}),
 ("kkline","tall",ALONE+"Kkachi stands in a long line outside a public restroom, legs crossed, sweating.",KK),
],"dance",[
 (["tea","uhoh"],"Here are the words.| 화장실, bathroom. 어디, where. 이다, to be.",[hw,eodi,be("이다","to be")]),
 (["signs","halmoni"],"First, the particle. The bathroom is what you're asking about, so 화장실 gets| 이.",[hw,i_,eodi,be("이다","to be")],"이 = marks the subject"),
 (["ask","point"],"Now the ending. To be, politely, is 이에요. But 어디 ends in a vowel, so it shrinks to| 예요, and sticks right on.",[hw,i_,eodi,be("예요","is",True)],"after a vowel: 이에요 → 예요"),
],["relief","kkline"])

# 2. howmuch
jeogi=T("jeogi","저기요","excuse me","pronoun"); igeo=T("igeo","이거","this","pronoun"); eolma=T("eolma","얼마","how much","noun")
mk("howmuch","저기요, 이거 얼마예요?","Excuse me, how much is this?",[
 ("plush","wide","Comedic: at a Seoul street market the girl hugs a giant tiger plushie twice her size, starry eyes, while the stall owner watches.",{"sora":"happy"}),
 ("market","wide","A busy, colorful Seoul night market with food stalls and lanterns; the girl walks in, amazed.",{"sora":"happy"}),
 ("spot","square","Comedic close-up: the girl spots something off-panel, eyes turning into sparkles.",{"sora":"happy"}),
 ("owner","tall","A friendly middle-aged market stall owner in an apron, busy arranging plushies, not noticing the customer yet.",{}),
 ("wave","wide","The girl waves politely to get the same stall owner's attention; he turns around with a smile.",{"sora":"neutral","refs":["owner"]}),
 ("hold","tall","The girl holds up the giant tiger plushie toward the stall owner, hopeful.",{"sora":"happy"}),
 ("fingers","square","The same stall owner from the reference holds up fingers to show a price, grinning.",{"refs":["owner"]}),
 ("carry","wide","The girl walks home through the market carrying the giant tiger plushie on her back, very proud.",{"sora":"happy"}),
 ("kkjealous","tall",ALONE+"At home, Kkachi stares jealously at a giant tiger plushie sitting in its favorite armchair.",KK),
],"plush",[
 (["market","spot"],"Here are the words.| 이거, this. 얼마, how much. 이다, to be.",[igeo,eolma,be("이다","to be")]),
 (["owner","wave"],"First, the ending. 얼마 ends in a vowel, so to be becomes| 예요. How much is it?",[igeo,eolma,be("예요","is",True)],"after a vowel: 이에요 → 예요"),
 (["hold","fingers"],"Last thing. In a shop, start with| 저기요. It means excuse me, and it's how you get someone's attention.",[jeogi,igeo,eolma,be("예요","is",True)]),
],["carry","kkjealous"])

# 3. alittle
hg=T("hg","한국어","Korean","noun"); jogeum=T("jogeum","조금","a little","adverb")
do=lambda ko,en: T("do",ko,en,"verb"); can=lambda ko,en: T("can",ko,en,"ending",False,True)
mk("alittle","한국어 조금 할 수 있어요.","I can speak a little Korean.",[
 ("shock","wide","Comedic: a Korean cafe worker gasps with sparkly eyes and both hands on his cheeks while the girl at the counter shyly holds up her thumb and finger a tiny bit apart.",{"sora":"neutral"}),
 ("study","wide","At night, the girl studies Korean at her desk with flashcards and a laptop, determined, Kkachi asleep on a book.",{"sora":"determined","kk":True}),
 ("cafe","wide","The girl walks into a cozy Seoul cafe, nervous, clutching her phone.",{"sora":"worried"}),
 ("worker","tall","A young Korean cafe worker behind the counter starts speaking slowly in English, a bit awkward, sweat drop.",{}),
 ("tiny","square","Close-up: the girl's hand holding her thumb and finger a tiny bit apart, 'a little'.",{}),
 ("gasp","tall","The same cafe worker from the reference gasps happily, sparkles, impressed.",{"refs":["worker"]}),
 ("chat","wide","The girl and the same cafe worker from the reference chat happily across the counter.",{"sora":"happy","refs":["worker"]}),
 ("free","square","The same cafe worker from the reference hands over a free cookie with a wink.",{"refs":["worker"]}),
 ("proud","wide","Outside the cafe the girl walks with a coffee and a cookie, chest puffed out, very proud.",{"sora":"happy"}),
 ("kkcookie","tall",ALONE+"Kkachi eyes a cookie on the table, plotting.",KK),
],"shock",[
 (["study","cafe"],"Here are the words.| 한국어, Korean. 조금, a little. 하다, to do. With a language, 하다 means to speak it.",[hg,jogeum,do("하다","to do / speak")]),
 (["worker","tiny"],"Now the key part. Can do is a pattern: 할 수 있다. 하다 becomes 할, then add 수 있다.| 할 수 있다.",[hg,jogeum,do("할","speak"),can("수 있다","can")],"-ㄹ 수 있다 = can"),
 (["gasp","chat"],"Last, make it polite. 있다 becomes| 있어요.",[hg,jogeum,do("할","speak"),can("수 있어요","can")]),
],["free","proud"])

# 4. again
dasi=T("dasi","다시","again","adverb"); hanbeon=T("hanbeon","한번","one time","adverb")
say=lambda ko,en: T("say",ko,en,"verb"); give=lambda ko,en: T("give",ko,en,"ending",False,True)
mk("again","다시 한번 말해 주세요.","Could you say that again, please?",[
 ("blank","wide","Comedic: a Korean bus driver talks very fast while the girl stares with dot eyes, a little spinning galaxy above her head.",{"sora":"neutral"}),
 ("bus","wide","The girl boards a Seoul city bus, waving her card, cheerful.",{"sora":"happy"}),
 ("driver","tall","A cheerful Korean bus driver with a cap talks fast, speech lines flying, friendly.",{}),
 ("loading","square","Comedic close-up: the girl's face blank, a little loading circle above her head.",{"sora":"neutral"}),
 ("hands","tall","The girl presses her hands together politely and bows a little toward the same bus driver from the reference.",{"sora":"neutral","refs":["driver"]}),
 ("slow","wide","ONE single image, not a comic page. The same bus driver from the reference, alone in his seat, repeats himself slowly with one big friendly gesture, smiling kindly. No thought bubbles.",{"refs":["driver"]}),
 ("nod","square","The girl nods happily, understanding, a lightbulb above her head.",{"sora":"happy"}),
 ("seat","wide","The girl sits on the bus by the window, smiling at the city going by.",{"sora":"happy"}),
 ("kkbus","tall",ALONE+"Kkachi rides on top of the bus roof, wind in its feathers, very cool.",KK),
],"blank",[
 (["bus","driver"],"Here are the words.| 다시, again. 말하다, to say.",[dasi,say("말하다","to say")]),
 (["loading","hands"],"Now the key part. You want them to do it for you. So 말하다 becomes 말해, and you add 주다.| 말해 주다.",[dasi,say("말해","say"),give("주다","for me")],"-어 주다 = do it for me"),
 (["slow","nod"],"Next, make it polite. 주다 becomes| 주세요. Please.",[dasi,say("말해","say"),give("주세요","please")]),
 (["seat","kkbus"],"Last, add| 한번, one more time. 다시 한번 means once more.",[dasi,hanbeon,say("말해","say"),give("주세요","please")]),
],["seat","slow"])

# 5. coffee
ice=T("ice","아이스 아메리카노","iced americano","noun"); num=lambda ko,en: T("num",ko,en,"number"); jan=T("jan","잔","cup","counter",False,True)
give2=lambda ko,en: T("give",ko,en,"verb")
mk("coffee","아이스 아메리카노 한 잔 주세요.","One iced americano, please.",[
 ("snow","wide","Comedic: in the middle of a snowy Seoul winter, the girl in a puffy coat happily holds a giant iced americano full of ice cubes, while people around her in scarves stare.",{"sora":"happy"}),
 ("winter","wide","ONE single image, not a comic page. A snowy Seoul street in winter, people bundled in coats; the girl (only one of her) opens the door of a warm cafe.",{"sora":"neutral"}),
 ("menu","wide","The girl stares up at a cafe menu board with many drinks, overwhelmed. Menu is shapes, no readable text.",{"sora":"worried"}),
 ("barista","tall","A calm young Korean barista waits at the register, smiling politely.",{}),
 ("one","square","Close-up: the girl holds up one finger, very serious.",{}),
 ("ice","tall","The same barista from the reference scoops a mountain of ice into a cup, sparkles.",{"refs":["barista"]}),
 ("sip","square","Comedic close-up: the girl sips the iced coffee and shivers, happy, little snowflakes around her.",{"sora":"happy"}),
 ("kkcoat","tall",ALONE+"Kkachi waits outside in the snow wrapped in three scarves, shivering, judging.",KK),
 ("walk","wide","The girl and Kkachi walk through the snow; she sips iced coffee, Kkachi holds a hot cocoa.",{"sora":"happy","kk":True}),
],"snow",[
 (["winter","menu"],"Here are the words.| 아이스 아메리카노, iced americano. 주다, to give.",[ice,give2("주다","to give")]),
 (["barista","one"],"Now the number. Coffee is counted in cups, 잔. One is 하나, but before a counter it shortens to| 한. 한 잔, one cup.",[ice,num("한","one"),jan,give2("주다","to give")],"하나 → 한 before a counter"),
 (["ice","sip"],"Last, make it polite. 주다 becomes| 주세요. Please give me.",[ice,num("한","one"),jan,give2("주세요","please")]),
],["walk","kkcoat"])
