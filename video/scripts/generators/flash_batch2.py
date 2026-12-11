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

CO="Want part two? Comment below."
lst("saranghae","How to say I love you in Korean","How to say I love you in Korean, depending on who it is.","Comment 사랑해 for part 2",CO,[
 ("To your crush","좋아해","I like you","worried",0,"Instead of her usual hanbok, the girl wears a school uniform with a cardigan, blushing bright red and holding out a letter with both hands under a cherry blossom tree."),
 ("To your partner","사랑해","I love you","happy",0,"Instead of her usual hanbok, the girl wears a cozy oversized sweater, making a finger heart with a warm smile at a cafe table for two."),
 ("To your parents","사랑해요","I love you (polite)","happy",0,"Instead of her usual hanbok, the girl wears a neat dress and coat, hugging her smiling mother at the front door of a family home."),
 ("To your fans","사랑합니다","I love you (formal)","determined",0,"Instead of her usual hanbok, the girl wears a sparkly idol stage outfit with a long-sleeve jacket and trousers, making a big heart with her arms on a concert stage, lights behind her."),
 ("After a long time apart","보고 싶었어","I missed you","surprised",0,"Instead of her usual hanbok, the girl wears a winter parka and scarf, running toward someone at a train station with tears of joy.")])
lst("masisseoyo","What to say at a Korean meal","What to say at a Korean meal, from start to finish.","Comment 맛있어 for part 2",CO,[
 ("Before you eat","잘 먹겠습니다","I'll enjoy this meal","happy",0,"Instead of her usual hanbok, the girl wears a cute striped sweater, putting her hands together politely in front of a big Korean home-cooked meal with family."),
 ("To a friend","맛있어!","It's good!","happy",0,"Instead of her usual hanbok, the girl wears a hoodie, eating tteokbokki at a street food stall with a friend, cheeks puffed, giving a thumbs up."),
 ("To the cook","맛있어요","It's delicious","happy",0,"Instead of her usual hanbok, the girl wears a cardigan, smiling at a restaurant owner auntie while eating soup."),
 ("Pleasantly surprised","맛있네요!","Oh, this is good!","surprised",0,"Instead of her usual hanbok, the girl wears a blouse and skirt, eyes wide with surprise after tasting a strange-looking dish at a fancy restaurant."),
 ("To yourself","진짜 맛있다","So good...","happy",0,"Instead of her usual hanbok, the girl wears pajamas, eating instant ramyeon alone at midnight in her kitchen, blissful, steam rising."),
 ("After you eat","잘 먹었습니다","Thanks for the meal","happy",0,"Instead of her usual hanbok, the girl wears a puffy vest, bowing politely to a restaurant owner while leaving, patting her full tummy over her clothes.")])
lst("jaljayo","How to say good night in Korean","How to say good night in Korean, depending on who it is.","Comment 잘 자 for part 2",CO,[
 ("To a friend","잘 자!","Night!","happy",0,"Instead of her usual hanbok, the girl wears long cozy pajamas, waving at a friend on a phone video call from bed."),
 ("Politely","잘 자요","Good night","neutral",0,"Instead of her usual hanbok, the girl wears a long-sleeve nightgown, holding a candle, saying good night at a guest room door in a cozy guesthouse."),
 ("To your grandparents","안녕히 주무세요","Sleep well (honorific)","neutral",0,"Instead of her usual hanbok, the girl wears soft pajamas with a cardigan, bowing politely to her kind grandmother at a bedroom door."),
 ("Sweet dreams","좋은 꿈 꿔","Have good dreams","happy",0,"Instead of her usual hanbok, the girl wears a sleep cap and long pajamas, floating among stars and clouds in a dreamy night sky, smiling."),
 ("Konglish, to a friend","굿나잇","Good night (Konglish)","happy",1,"Instead of her usual hanbok, the girl wears a hoodie and sleep mask on her forehead, tucking Kkachi the magpie into a tiny bed.")])
lst("jamkkanman","How to say wait in Korean","How to say wait in Korean, depending on who it is.","Comment 잠깐만 for part 2",CO,[
 ("To a friend","잠깐만!","Wait a sec!","surprised",0,"Instead of her usual hanbok, the girl wears a hoodie and sneakers, running after a friend who is walking away, one hand raised."),
 ("Politely","잠깐만요","Just a moment","worried",0,"Instead of her usual hanbok, the girl wears a raincoat, holding up one finger to a delivery driver at her door while searching her bag."),
 ("At work or on the phone","잠시만요","One moment, please","neutral",0,"Instead of her usual hanbok, the girl wears an office blouse and headset, holding up one finger while typing at a call center desk."),
 ("Very formally","잠시만 기다려 주세요","Please wait a moment","neutral",0,"Instead of her usual hanbok, the girl wears a hotel front desk uniform with a vest and name tag, bowing slightly to a guest at the counter."),
 ("To your dog","기다려!","Stay!","determined",0,"Instead of her usual hanbok, the girl wears a puffer jacket and jeans, holding a dog treat up while a fluffy corgi sits perfectly still, drooling.")])
lst("gwaenchana","How to say are you okay in Korean","How to ask are you okay in Korean, and how to answer.","Comment 괜찮아 for part 2",CO,[
 ("To a friend","괜찮아?","You okay?","worried",0,"Instead of her usual hanbok, the girl wears a hoodie, crouching to help a friend who tripped on the sidewalk."),
 ("Politely","괜찮아요?","Are you okay?","worried",0,"Instead of her usual hanbok, the girl wears a cardigan and long skirt, offering a tissue to a classmate who is crying at a desk."),
 ("To an older stranger","괜찮으세요?","Are you all right? (honorific)","worried",0,"Instead of her usual hanbok, the girl wears a coat, helping an elderly man pick up apples that spilled from his bag on the street."),
 ("I'm fine","괜찮아","I'm fine","neutral",0,"Instead of her usual hanbok, the girl wears a bandage on her forehead and a sports jersey with track pants, giving a shaky thumbs up after falling off a bicycle, comedic."),
 ("No thanks, formally","괜찮습니다","I'm all right, thank you","neutral",0,"Instead of her usual hanbok, the girl wears a business suit, politely declining a third glass of soda from her boss at a company dinner, hands raised.")])
lst("jjan","How to say cheers in Korean","How to say cheers in Korean, depending on where you are.","Comment 짠 for part 2",CO,[
 ("With friends","짠!","Cheers!","happy",0,"Instead of her usual hanbok, the girl wears a cozy sweater, clinking cups of soda with friends at a Korean barbecue table, everyone laughing."),
 ("Anywhere","건배!","Cheers! (toast)","happy",0,"Instead of her usual hanbok, the girl wears a party dress with long sleeves, raising a glass of juice at a wedding reception table."),
 ("At a company dinner","위하여!","To us!","determined",0,"Instead of her usual hanbok, the girl wears an office suit, standing with coworkers raising cups high at a long company dinner table, very serious, comedic."),
 ("Bottoms up","원샷!","Down it in one!","surprised",0,"Instead of her usual hanbok, the girl wears a hoodie, chugging a giant cup of banana milk while friends chant and clap, comedic."),
 ("After you clink","잘 마시겠습니다","Thanks for the drink","neutral",0,"Instead of her usual hanbok, the girl wears a blouse and cardigan, receiving a drink with both hands from an older coworker and bowing slightly.")])
lst("chukha","How to say happy birthday in Korean","How to say happy birthday in Korean, depending on who it is.","Comment 축하해 for part 2",CO,[
 ("To a friend","생일 축하해!","Happy birthday!","happy",0,"Instead of her usual hanbok, the girl wears a party hat and striped sweater, holding a birthday cake with candles for a friend."),
 ("Politely","생일 축하해요","Happy birthday (polite)","happy",0,"Instead of her usual hanbok, the girl wears an office cardigan, handing a small gift bag to a smiling coworker at her desk."),
 ("To your grandparents","생신 축하드려요","Happy birthday (honorific)","happy",0,"Instead of her usual hanbok, the girl wears a formal pink hanbok, bowing deeply to her grandparents at a big family birthday table."),
 ("To a crowd","생일 축하합니다","Happy birthday (formal)","determined",0,"Instead of her usual hanbok, the girl wears a smart blazer, leading a room of people singing with a microphone, a big banner with balloons behind her, no text."),
 ("Congrats in general","축하해!","Congrats!","happy",1,"Instead of her usual hanbok, the girl wears a graduation gown and cap, throwing confetti with Kkachi the magpie.")])
print('ok')
