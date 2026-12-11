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

# 1. liked
ex=T("ex","전 남친","ex-boyfriend","noun"); pic=T("pic","사진","photo","noun"); e=T("e","에","on","particle",True)
like=T("like","좋아요","a like","noun"); reul=T("reul","를","what","particle",True); oops=T("oops","실수로","by mistake","adverb")
press=lambda ko,en: T("press",ko,en,"verb")
mk("liked","실수로 전 남친 사진에 좋아요를 눌렀어요.","I accidentally liked my ex's photo.",[
 ("frozen","wide","Comedic close-up at night: the girl in bed, face lit blue by her phone, eyes gone completely white in horror, a big glowing red heart icon floating up from the phone screen.",{"sora":"surprised"}),
 ("scroll","wide","1 a.m.: the girl lies in bed in the dark, scrolling her phone with a sleepy deadpan face.",{"sora":"neutral"}),
 ("oldpic","wide","Close-up of a phone screen showing an old photo of a generic young man at a beach, a girl's thumb hovering over it. No readable text.",{}),
 ("tap","square","Extreme close-up: the thumb slips and taps the screen, a red heart pops out with a sparkle and speed lines.",{}),
 ("heart","square","A huge red heart icon bursting with dramatic speed lines like an explosion, comedic.",{}),
 ("throw","wide","The girl flings her phone across the dark bedroom in panic, arms flailing, comedic motion lines.",{"sora":"surprised"}),
 ("pillow","wide","The girl screams silently into her pillow, legs kicking the blanket, comedic.",{"sora":"worried"}),
 ("kkwake","tall",ALONE+"Kkachi wakes up in a small bed wearing a nightcap, half-lidded, annoyed at the noise.",KK),
 ("explain","tall","The girl shows her phone to Kkachi, crying waterfall comic tears; Kkachi stares flatly.",{"sora":"worried","kk":True}),
 ("typing","wide","Close-up of the phone on the floor, screen glowing with a chat bubble showing three dots (someone is typing). No readable text.",{}),
 ("faint","wide","The girl faints flat onto her bed, a little ghost of her soul floating out of her mouth, comedic.",{"sora":"surprised"}),
],"frozen",[
 (["scroll","oldpic"],"Here are the words.| 전 남친, ex-boyfriend. 사진, photo. 좋아요, a like. 누르다, to press.",[ex,pic,like,press("누르다","to press")]),
 (["tap","heart"],"Now the particles. You press the like on the photo.| So the photo gets 에, and the like gets 를.",[ex,pic,e,like,reul,press("누르다","to press")],"에 = on, 를 = what you press"),
 (["throw","pillow"],"Next, the tense. This already happened, so 누르다 goes into the past. It's irregular:| 눌렀어요.",[ex,pic,e,like,reul,press("눌렀어요","pressed")],"누르다 → 눌렀어요"),
 (["kkwake","explain"],"Last thing. It was an accident. By mistake is| 실수로, and it goes at the front.",[oops,ex,pic,e,like,reul,press("눌렀어요","pressed")]),
],["typing","faint"])

# 2. wave
me=T("me","저","me","pronoun"); hante=T("hante","한테","at","particle",True); hand=T("hand","손","hand","noun"); eul=T("eul","을","what","particle",True)
wv=lambda ko,en: T("wave",ko,en,"verb"); th=lambda ko,en: T("thought",ko,en,"ending",False,True)
mk("wave","저한테 손을 흔드는 줄 알았어요.","I thought he was waving at me.",[
 ("waveback","wide","Comedic: on a busy city street the girl waves back with both arms and a huge happy smile, while behind her a different girl is the one being waved at.",{"sora":"happy"}),
 ("street","wide","The girl walks down a sunny Seoul street with big headphones, relaxed.",{"sora":"neutral"}),
 ("stranger","wide","Across the street, a cute young man smiles and waves warmly in the girl's direction.",{}),
 ("blush","tall","The girl blushes, sparkles around her, pointing at herself as if asking 'me?'.",{"sora":"surprised"}),
 ("runwave","tall","The girl waves back enthusiastically with both arms, stars in her eyes.",{"sora":"happy"}),
 ("hug","wide","Another girl runs right past her into the young man's arms; they hug happily.",{"refs":["stranger"]}),
 ("freeze","wide","Comedic close-up: the girl frozen mid-wave, dot eyes, a single sweat drop, wind blowing a leaf past.",{"sora":"neutral"}),
 ("stretch","tall","The girl turns her wave into an awkward stretch, pretending, big sweat drop.",{"sora":"worried"}),
 ("kkpalm","tall",ALONE+"Kkachi sits on a nearby bench and facepalms with one wing.",KK),
 ("robot","wide","The girl walks away stiffly like a robot, arms straight, face blank.",{"sora":"neutral"}),
 ("hood","wide","At home: the girl curled under a blanket, hood pulled over her face, only her blank eyes visible.",{"sora":"neutral"}),
],"waveback",[
 (["street","stranger"],"Here are the words.| 저, me. 손, hand. 흔들다, to wave.",[me,hand,wv("흔들다","to wave")]),
 (["blush","runwave"],"Now the particles. Waving at me:| 저 gets 한테, and the hand gets 을.",[me,hante,hand,eul,wv("흔들다","to wave")],"한테 = at, 을 = what you wave"),
 (["hug","freeze"],"Here's the key part. You thought he was waving, but you were wrong. Korean has a pattern for that: 줄 알다. And 흔들다 drops its ㄹ.| 흔드는 줄 알다.",[me,hante,hand,eul,wv("흔드는","waving"),th("줄 알다","think (wrongly)")],"-는 줄 알다 = to think (but it wasn't true)"),
 (["stretch","kkpalm"],"Finally, the tense. You thought it back then, so 알다 goes into the past.| 알았어요.",[me,hante,hand,eul,wv("흔드는","waving"),th("줄 알았어요","thought")]),
],["robot","hood"])

# 3. boss
kk=T("kk","까치","Kkachi / magpie","noun"); ga=T("ga","가","who","particle",True); boss=T("boss","사장님","the boss","noun")
hante2=T("hante","한테","to","particle",True); txt=T("txt","문자","a text","noun"); reul2=T("reul","를","what","particle",True)
send=lambda ko,en: T("send",ko,en,"verb")
mk("boss","까치가 사장님한테 문자를 보냈어요.","Kkachi texted my boss.",[
 ("kktype","square",ALONE+"Kkachi stands on top of a smartphone lying on a table, stomping the screen keys with its feet, very focused, comedic.",KK),
 ("nap","wide","The girl naps on the sofa, mouth open; her phone lies on the coffee table.",{"sora":"neutral"}),
 ("kkfind","tall",ALONE+"Kkachi eyes the phone on the coffee table with great curiosity, a sparkle in its eye.",KK),
 ("send","square",ALONE+"Close-up: Kkachi presses the send button on the phone with its beak, a little sparkle. No readable text.",KK),
 ("buzz","square","Close-up of a phone buzzing on an office desk, vibration lines.",{}),
 ("bossread","wide","A middle-aged office boss in a suit at his desk reads his phone, eyebrows raised to the ceiling.",{}),
 ("bossthink","tall","The same boss from the reference strokes his chin, deep in thought.",{"refs":["bossread"]}),
 ("wake","wide","The girl wakes up, looks at her phone, and her face goes pale white, comedic.",{"sora":"surprised"}),
 ("scream","square","Comedic close-up: the girl's silent scream, hands on cheeks.",{"sora":"surprised"}),
 ("kkproud","tall",ALONE+"Kkachi stands proudly with its chest puffed out, eyes closed, very pleased with itself.",KK),
 ("chase","wide","The girl chases Kkachi around the apartment, comic dust cloud.",{"sora":"worried","kk":True}),
 ("star","wide","Next day at the office: the same boss from the reference hands the confused girl a gold star sticker and a thumbs up.",{"sora":"neutral","refs":["bossread"]}),
 ("kktie","wide",ALONE+"Kkachi sits at an office desk wearing a tiny necktie, typing on a laptop, very serious.",KK),
],"kktype",[
 (["nap","kkfind"],"Here are the words.| 까치, the magpie. 사장님, the boss. 문자, a text. 보내다, to send.",[kk,boss,txt,send("보내다","to send")]),
 (["send","buzz"],"Now the particles. Kkachi is the one who did it, so 까치 gets| 가.",[kk,ga,boss,txt,send("보내다","to send")]),
 (["bossread","bossthink"],"The text went to the boss. To a person is 한테, so| 사장님한테.",[kk,ga,boss,hante2,txt,send("보내다","to send")],"한테 = to (a person)"),
 (["wake","scream"],"And the text is the thing that got sent, so| 문자를.",[kk,ga,boss,hante2,txt,reul2,send("보내다","to send")]),
 (["kkproud","chase"],"Last, the tense. It already happened, so 보내다 becomes| 보냈어요.",[kk,ga,boss,hante2,txt,reul2,send("보냈어요","sent")]),
],["star","kktie"])

# 4. hungry
bae=T("bae","배","stomach","noun"); an=T("an","안","not","adverb")
hun=lambda ko,en: T("hungry",ko,en,"verb"); said=T("said","했어요","said","ending",False,True)
mk("hungry","배 안 고프다고 했어요.","I said I wasn't hungry.",[
 ("fries","wide","Comedic: at a fast food table the girl stuffs her cheeks with her friends' fries by the handful while her two friends stare at her flatly.",{"sora":"happy"}),
 ("table","wide","Two friends at a fast food restaurant offer the girl a menu; she waves it away calmly, serene.",{"sora":"neutral"}),
 ("nothanks","square","Close-up: the girl raises one hand, 'no thanks', eyes closed, very serene.",{"sora":"neutral"}),
 ("trays","wide","The friends' trays arrive full of burgers and fries; the girl watches with huge sparkling eyes.",{"sora":"happy","refs":["table"]}),
 ("growl","square","Comedic close-up: the girl's stomach growls loudly, big sound lines, she looks away.",{"sora":"worried"}),
 ("sneak","wide","The girl's hand sneaks slowly toward a friend's fries, comedic stealth.",{"sora":"neutral"}),
 ("stare","wide","Comedic close-up: the two friends from the reference stare at her flatly, dot eyes.",{"refs":["table"]}),
 ("empty","wide","All the trays are empty; the girl pats her full tummy happily, the friends shocked.",{"sora":"happy","refs":["table"]}),
 ("kkreceipt","tall",ALONE+"Kkachi holds up a very long receipt toward the viewer, unimpressed.",KK),
],"fries",[
 (["table","nothanks"],"Here are the words.| 배, stomach. 고프다, to be hungry. In Korean, your stomach is the one that's hungry.",[bae,hun("고프다","to be hungry")]),
 (["trays","growl"],"Now make it negative. Not hungry: put 안 right before the verb.| 안 고프다.",[bae,an,hun("고프다","to be hungry")]),
 (["sneak","stare"],"Last part. You're not saying it now. You're repeating what you said before. For that, you add 다고 했어요.| 고프다고 했어요.",[bae,an,hun("고프다고","that I was hungry"),said],"-다고 했어요 = I said that ..."),
],["empty","kkreceipt"])

# 5. read
fr=T("fr","친구","friend","noun"); ga3=T("ga","가","who","particle",True); rep=T("rep","답장","a reply","noun"); eul3=T("eul","을","what","particle",True)
an2=T("an","안","not","adverb"); rd=lambda ko,en: T("read",ko,en,"verb"); do=lambda ko,en: T("do",ko,en,"verb")
mk("leftread","친구가 읽고 답장을 안 했어요.","My friend read it and didn't reply.",[
 ("stare","wide","Comedic: the girl stares at her phone with dot eyes, a tiny checkmark glowing on the screen, a clock behind her spinning fast, cobwebs forming on her.",{"sora":"neutral"}),
 ("typing","wide","The girl happily types a very long message on her phone, little hearts floating.",{"sora":"happy"}),
 ("wait","tall","The girl hugs her phone, waiting with sparkly hopeful eyes.",{"sora":"happy"}),
 ("friend","wide","Across town, her friend eating ramen glances at the phone, puts it face down, and keeps eating.",{}),
 ("clock","square","A wall clock with hands spinning fast, comedic time passing.",{}),
 ("refresh","tall","The girl checks her phone again and again, motion-blurred arms, intense.",{"sora":"worried"}),
 ("kkpeek","tall",ALONE+"Kkachi peeks at something off-panel over a sofa back, a nervous sweat drop.",KK),
 ("story","square","Close-up of a phone screen showing a photo of a cozy cafe with a latte. No readable text.",{}),
 ("rage","square","Comedic chibi close-up: the girl fuming, steam blasting from her ears.",{"sora":"worried"}),
 ("reply","wide","Next day: the girl's phone buzzes and she instantly beams, all forgiven, sparkles.",{"sora":"happy"}),
 ("kkroll","wide",ALONE+"Kkachi rolls its eyes, arms crossed with its wings.",KK),
],"stare",[
 (["typing","wait"],"Here are the words.| 친구, friend. 읽다, to read. 답장, a reply. 하다, to do.",[fr,rd("읽다","to read"),rep,do("하다","to do")]),
 (["friend","clock"],"Now the particles. Your friend is the one who read it,| so 친구 gets 가. And the reply is the thing, so 답장 gets 을.",[fr,ga3,rd("읽다","to read"),rep,eul3,do("하다","to do")]),
 (["refresh","kkpeek"],"Two things happened. She read it, and then she didn't reply. To join them, 읽다 becomes| 읽고. Read, and.",[fr,ga3,rd("읽고","read, and"),rep,eul3,do("하다","to do")],"-고 = and (then)"),
 (["story","rage"],"Last, the reply never came. That's the past, with 안 in front.| 안 했어요.",[fr,ga3,rd("읽고","read, and"),rep,eul3,an2,do("했어요","did")]),
],["reply","kkroll"])
