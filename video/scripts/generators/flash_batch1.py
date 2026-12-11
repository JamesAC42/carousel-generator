import json
D='/home/user/carousel-generator/video/flash/'
def verb(slug, base, en, items):
    d={"slug":slug,"mode":"beat","title":"1 Korean verb, 7 ways","base":{"ko":base,"en":en},
       "intro":"One Korean verb, seven ways to use it.","music":"music/beat-2.mp3","musicVolume":0.5,
       "beatsPerItem":4,"introBeats":4,"outroBeats":8,"outro":"Follow for the next verb","items":[]}
    for ko,hl,e,sora,kk,p in items:
        it={"ko":ko,"hl":hl,"en":e,"sora":sora,"prompt":p}
        if kk: it["kkachi"]=True
        d["items"].append(it)
    json.dump(d,open(D+slug+'.json','w'),ensure_ascii=False,indent=2)
def lst(slug,title,intro,outro,outroSay,items):
    d={"slug":slug,"mode":"list","title":title,"intro":intro,"music":"music/caper-1.mp3","musicVolume":0.12,"outro":outro,"outroSay":outroSay,"items":[]}
    for label,ko,e,sora,kk,p in items:
        it={"label":label,"ko":ko,"en":e,"sora":sora,"prompt":p}
        if kk: it["kkachi"]=True
        d["items"].append(it)
    json.dump(d,open(D+slug+'.json','w'),ensure_ascii=False,indent=2)

verb("gada","가다","to go",[
 ("가요","요","I go","happy",0,"The girl walks cheerfully down a Seoul street with a small backpack, mid-stride."),
 ("갔어요","어요","I went","happy",0,"The girl shows off a pile of souvenir bags and a photo of herself in front of a palace, proud and tired."),
 ("갈 거예요","ㄹ 거예요","I'm going to go","determined",0,"The girl stands at a train station platform with a suitcase, pointing dramatically at the incoming train, eyes sparkling."),
 ("가고 싶어요","고 싶어요","I want to go","surprised",0,"The girl presses her face against a travel agency window full of posters of Jeju island beaches, dreamy."),
 ("못 가요","못","I can't go","worried",0,"The girl sits buried under a mountain of homework papers at her desk, crying comically as friends wave outside the window."),
 ("가지 마세요","지 마세요","Please don't go","worried",1,"Kkachi the magpie clings desperately to the girl's leg as she tries to leave the apartment with her coat on, comedic."),
 ("가자!","자!","Let's go!","happy",1,"The girl and Kkachi the magpie run out the front door together, both pointing forward, full of energy.")])
verb("hada","하다","to do",[
 ("해요","요","I do","neutral",0,"The girl calmly does stretching exercises on a yoga mat in her room."),
 ("했어요","어요","I did","happy",0,"The girl proudly holds up a finished homework notebook covered in gold star stickers."),
 ("할 거예요","ㄹ 거예요","I'm going to do it","determined",0,"The girl ties a headband around her forehead, rolling up her sleeves in front of a huge pile of dishes, determined."),
 ("하고 싶어요","고 싶어요","I want to do it","surprised",0,"The girl stares longingly at people dancing K-pop choreography in a dance studio window."),
 ("못 해요","못","I can't do it","worried",0,"The girl is tangled up in a knot on a yoga mat, completely stuck, sweating, comedic."),
 ("하지 마세요","지 마세요","Please don't do it","scheming",1,"Kkachi the magpie frantically waves its wings to stop the girl, who is about to press a big red button on a machine."),
 ("하자!","자!","Let's do it!","happy",1,"The girl and Kkachi the magpie high-five in front of a whiteboard full of plans, both fired up.")])
verb("masida","마시다","to drink",[
 ("마셔요","요","I drink","happy",0,"The girl sips a big iced coffee through a straw in a cute cafe, relaxed."),
 ("마셨어요","어요","I drank","surprised",0,"The girl sits wide-eyed and jittery next to five empty coffee cups, hair sticking up, comedic."),
 ("마실 거예요","ㄹ 거예요","I'm going to drink","determined",0,"The girl holds a giant bubble tea with both hands, about to take the first sip, eyes sparkling."),
 ("마시고 싶어요","고 싶어요","I want to drink","worried",0,"The girl crawls through a hot sunny street, sweating, reaching toward a vending machine full of cold drinks, comedic."),
 ("못 마셔요","못","I can't drink it","worried",0,"The girl recoils from a cup of very bitter dark herbal medicine tea, face scrunched up, comedic."),
 ("마시지 마세요","지 마세요","Please don't drink it","scheming",1,"Kkachi the magpie blocks a glass of murky mystery juice with its wing as the girl reaches for it with a straw."),
 ("마시자!","자!","Let's drink!","happy",1,"The girl and Kkachi the magpie clink two glasses of banana milk together at a table, cheering.")])
verb("boda","보다","to see / watch",[
 ("봐요","요","I watch","neutral",0,"The girl watches TV on the couch wrapped in a blanket, holding a bowl of popcorn."),
 ("봤어요","어요","I saw it","surprised",0,"The girl stands frozen in shock with her mouth open in front of a laptop screen, having just seen a drama plot twist."),
 ("볼 거예요","ㄹ 거예요","I'm going to watch","determined",0,"The girl sits at a movie theater with 3D glasses on and a giant bucket of popcorn, excited, before the movie starts."),
 ("보고 싶어요","고 싶어요","I miss you / I want to see","worried",0,"The girl hugs a pillow and looks sadly at a phone photo of her friends back home, sitting by a rainy window."),
 ("못 봐요","못","I can't watch","worried",0,"The girl hides behind a cushion, covering her eyes while a scary movie plays on TV, comedic."),
 ("보지 마세요","지 마세요","Please don't look","scheming",1,"Kkachi the magpie covers its eyes with its wings in embarrassment while the girl hides a messy diary behind her back."),
 ("보자!","자!","Let's watch!","happy",1,"The girl and Kkachi the magpie sit together on the couch under one blanket, pointing excitedly at the TV.")])
verb("jada","자다","to sleep",[
 ("자요","요","I sleep","neutral",0,"The girl sleeps peacefully in bed, drooling a little, with a sleep bubble from her nose."),
 ("잤어요","어요","I slept","happy",0,"The girl stretches by a sunny window in the morning with messy bed hair, fully rested and glowing."),
 ("잘 거예요","ㄹ 거예요","I'm going to sleep","determined",0,"The girl in pajamas holds a pillow and points at her bed with determination, clock showing 9 o'clock."),
 ("자고 싶어요","고 싶어요","I want to sleep","worried",0,"The girl falls asleep standing up in a crowded subway car, holding the handle, eyes half closed, comedic."),
 ("못 자요","못","I can't sleep","worried",0,"The girl lies wide awake in bed at 3am, eyes huge and bloodshot, staring at the ceiling, comedic."),
 ("자지 마세요","지 마세요","Please don't sleep","scheming",1,"Kkachi the magpie pokes the girl, who is falling asleep on her desk during study time, with a feather."),
 ("자자!","자!","Let's sleep!","happy",1,"The girl and Kkachi the magpie snuggle into a big cozy bed together, both yawning, lights off.")])

lst("gomawo","How to say thank you in Korean","How to say thank you in Korean, depending on who it is.","Comment 고마워 for part 2","Want part two? Comment below.",[
 ("To a friend","고마워","Thanks","happy",0,"Instead of her usual hanbok, the girl wears a striped t-shirt and overalls, receiving a snack from a friend and grinning."),
 ("To a classmate or coworker","고마워요","Thank you","neutral",0,"Instead of her usual hanbok, the girl wears a cardigan and carries a tote bag, smiling as a coworker hands her a coffee in an office kitchen."),
 ("To a stranger or your boss","감사합니다","Thank you (polite)","neutral",0,"Instead of her usual hanbok, the girl wears a smart blazer and skirt, bowing politely to an older shop owner who hands her a bag."),
 ("In a speech","감사드립니다","I'm deeply grateful","determined",0,"Instead of her usual hanbok, the girl wears an elegant evening dress, standing at a podium with a trophy, giving a dramatic acceptance speech."),
 ("Joking with friends","땡큐","Thank you (Konglish)","happy",0,"Instead of her usual hanbok, the girl wears a baseball cap and a sporty jacket, doing a playful finger-gun pose at a friend.")])
lst("mianhae","How to say sorry in Korean","How to say sorry in Korean, depending on who it is.","Comment 미안해 for part 2","Want part two? Comment below.",[
 ("To a friend","미안해","Sorry","worried",0,"Instead of her usual hanbok, the girl wears a hoodie, holding out a melting ice cream she accidentally dropped on her friend's shoe, apologetic."),
 ("To someone you know","미안해요","I'm sorry","worried",0,"Instead of her usual hanbok, the girl wears a raincoat and rain boots, apologizing to a neighbor after splashing them with a puddle."),
 ("To your boss or a customer","죄송합니다","I'm very sorry","worried",0,"Instead of her usual hanbok, the girl wears a waitress uniform with an apron, bowing deeply after spilling a drink on a table, sweating."),
 ("Polite but softer","죄송해요","I'm sorry (polite)","worried",0,"Instead of her usual hanbok, the girl wears a school uniform, arriving late to class out of breath and bowing to the teacher."),
 ("Squeezing past someone","실례합니다","Excuse me","neutral",0,"Instead of her usual hanbok, the girl wears a puffy winter coat, squeezing through a packed subway car with an awkward smile.")])
lst("jalga","How to say goodbye in Korean","Korean has two ways to say goodbye. Here's when to use each.","Comment 안녕 for part 2","Want part two? Comment below.",[
 ("To a friend","안녕!","Bye!","happy",0,"Instead of her usual hanbok, the girl wears a hoodie and jeans, waving bye to a friend at a bus stop."),
 ("When a friend leaves","잘 가!","Get home safe!","happy",0,"Instead of her usual hanbok, the girl wears pajamas, waving from her apartment door as a friend walks away down the hallway."),
 ("When THEY leave","안녕히 가세요","Goodbye (go in peace)","neutral",0,"Instead of her usual hanbok, the girl wears a shop apron, bowing goodbye to a customer leaving her flower shop."),
 ("When YOU leave","안녕히 계세요","Goodbye (stay in peace)","neutral",0,"Instead of her usual hanbok, the girl wears a coat and scarf, bowing goodbye to a shop owner as she walks out the door with a bag."),
 ("See you next time","다음에 봐요","See you next time","happy",0,"Instead of her usual hanbok, the girl wears a cute sweater, waving goodbye to classmates outside a language school."),
 ("To coworkers after work","수고하셨습니다","Thanks for your hard work","neutral",0,"Instead of her usual hanbok, the girl wears an office outfit with a lanyard, bowing to coworkers at their desks as she leaves in the evening.")])
lst("ne","How to say yes in Korean","How to say yes in Korean, depending on who it is.","Comment 네 for part 2","Want part two? Comment below.",[
 ("To a friend","응","Yeah","neutral",0,"Instead of her usual hanbok, the girl wears a big t-shirt and shorts, lying on the couch nodding lazily while texting."),
 ("To anyone, politely","네","Yes","neutral",0,"Instead of her usual hanbok, the girl wears a cardigan, nodding politely to a cashier at a convenience store counter."),
 ("Very formal","예","Yes (formal)","determined",0,"Instead of her usual hanbok, the girl wears a military-style cadet uniform, standing at attention and saluting, very serious, comedic."),
 ("Sure, okay","그래","Sure","happy",0,"Instead of her usual hanbok, the girl wears a beanie and puffer vest, giving a thumbs up to a friend inviting her to eat."),
 ("Sounds good","좋아요","Sounds good","happy",0,"Instead of her usual hanbok, the girl wears a sundress, clapping happily at a picnic plan."),
 ("Of course","당연하죠","Of course!","determined",0,"Instead of her usual hanbok, the girl wears a superhero cape over casual clothes, hands on hips, confidently agreeing.")])
lst("hocheong","What to call people in Korean","What to call people in Korean, so you don't sound rude.","Comment 언니 for part 2","Want part two? Comment below.",[
 ("Older guy (if you're a girl)","오빠","oppa","happy",0,"Instead of her usual hanbok, the girl wears a cute sweater, calling out to a taller older guy friend who is carrying her heavy boxes."),
 ("Older girl (if you're a girl)","언니","unnie","happy",0,"Instead of her usual hanbok, the girl wears a matching outfit with an older girl friend, both taking a selfie at a cafe."),
 ("Someone above you at school or work","선배","sunbae","neutral",0,"Instead of her usual hanbok, the girl wears a university hoodie, bowing slightly to an older student in the campus library."),
 ("A shop or restaurant owner","사장님","boss / owner","neutral",0,"Instead of her usual hanbok, the girl wears a casual jacket, calling to a friendly restaurant owner behind a grill."),
 ("A middle-aged man","아저씨","ajusshi","neutral",0,"Instead of her usual hanbok, the girl wears a raincoat, asking a middle-aged taxi driver something through the window."),
 ("The auntie at a restaurant","이모","imo (auntie)","happy",0,"Instead of her usual hanbok, the girl wears a hoodie, sitting at a small Korean restaurant table, raising her hand to call a smiling middle-aged server.")])
print('ok')
verb("sada","사다","to buy",[
 ("사요","요","I buy","happy",0,"The girl happily hands money to a street food vendor and receives a fish-shaped bungeoppang."),
 ("샀어요","어요","I bought it","happy",0,"The girl proudly shows off a huge stack of shopping bags in a busy Myeongdong street, arms full."),
 ("살 거예요","ㄹ 거예요","I'm going to buy it","determined",0,"The girl stands at a store entrance holding her wallet up high like a sword, ready to shop, eyes sparkling."),
 ("사고 싶어요","고 싶어요","I want to buy it","surprised",0,"The girl stares longingly through a shop window at a giant plush toy, drooling a little, comedic."),
 ("못 사요","못","I can't buy it","worried",0,"The girl opens her wallet and only a moth flies out, while she looks at an expensive price tag, comedic."),
 ("사지 마세요","지 마세요","Please don't buy it","scheming",1,"Kkachi the magpie blocks a shop counter with its wings while the girl tries to buy a fifth identical plush toy."),
 ("사자!","자!","Let's buy it!","happy",1,"The girl and Kkachi the magpie both point excitedly at a shiny new rice cooker in a store, cheering.")])
lst("aniyo","How to say no in Korean","How to say no in Korean, without sounding rude.","Comment 아니요 for part 2","Want part two? Comment below.",[
 ("To a friend","아니","Nope","neutral",0,"Instead of her usual hanbok, the girl wears a big hoodie, shaking her head at a friend offering her a weird-looking snack."),
 ("To anyone, politely","아니요","No","neutral",0,"Instead of her usual hanbok, the girl wears a cardigan, politely shaking her head to a cashier asking if she needs a bag."),
 ("No thanks","괜찮아요","I'm okay, thanks","happy",0,"Instead of her usual hanbok, the girl wears a cozy sweater, waving her hands politely as a restaurant auntie offers a second helping of rice."),
 ("Firm, to a friend","됐어","I'm good / forget it","worried",0,"Instead of her usual hanbok, the girl wears a leather jacket and sunglasses, turning away from a friend with arms crossed, comedic."),
 ("I don't want to","싫어","I don't want to","worried",1,"Instead of her usual hanbok, the girl wears pajamas, clinging to her bed while Kkachi the magpie tries to pull her out to go jogging, comedic.")])
