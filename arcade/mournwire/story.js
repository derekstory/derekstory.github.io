// The order of the lines is also the save format. Radio beats play during traversal.
const Story = (() => {
  const hunters = {
    ear: ['The Eavesdropper', 'Blind. It hears walking, sprinting and ringing relays through walls. Crouch to slip past.'],
    doll: ['The Still Bride', 'She moves only when unseen. Face her while backing away. Break sight around two corners.'],
    hound: ['The Ringer', 'Its jaw opens before it charges in a straight line. Sidestep or turn a corner. It needs time to recover.'],
    moth: ['The Wick', 'It follows your electric lamp through walls. Switch it off. Even in the dark, keep out of reach.'],
    diver: ['The Ballast', 'It follows wet footprints, even around corners. Crouch to stop leaving a trail. A red booth washes it away.'],
    mother: ['The Switchmother', 'She travels by wire. A red flare announces where she will surface. Move away before the wires close.']
  };
  const places = [
    // District, vista, fog, contrasting light, architecture, score.
    ['The Receiving Hall','harbor','13626e','ff9943','arcade','tide'],
    ['Bridal Registry','choir','583056','ff8887','chapel','tide'],
    ['The Bell Kilns','furnace','9e321b','ffb238','foundry','deep'],
    ['Orchard of Calls','orchard','12634a','fdba43','grove','tide'],
    ['The Diving Office','abyss','153772','46deff','pipes','deep'],
    ['The Salt Infirmary','choir','552d85','ff4b76','ward','deep'],
    ['The Last Ferry','harbor','1b4774','ff6638','piers','tide'],
    ['The Spinal Works','furnace','801539','ff5937','works','deep'],
    ['The Operator’s Sea','abyss','194959','f54840','spire','tide']
  ];
  const conditions = {
    lesson: 'Follow the gold current. Touch the lit relays, then take the lift. Red booths hide you.',
    hush: 'When the water listens, stop moving or crouch. Loud steps bring every hunter.',
    sweep: 'Red sweeps expose you. Hide in a booth or stand still with your lamp off until the sweep passes.',
    blackout: 'The house lights fail in waves. Your hand lamp still works.',
    surge: 'During a surge the floor burns. Crouch on the cool stone or step inside a booth.',
    pursuit: 'Every answered relay reveals you. Leave quickly. Throw an echo to pull hunters off your trail.',
    drain: 'The line drains your breath. Pass through the blue pools to restore your sprint.',
    static: 'Interference cuts the guiding current. The chart still works. Your lamp restores the path.',
    storm: 'The exchange cycles through sweeps, darkness and charged water. Watch the warnings.'
  };
  // Name, survival time, line hazard, cast, five live transmissions, optional violet recording.
  const lines = [
    ['A call from the sea',70,'lesson','ear',[
      'Ada|Kit? Put your ear to the glass. Can you hear my spoon?',
      'Kit|Three taps. Two taps. We used to do that through the wall.',
      'Ada|I’m at the bottom of the exchange. I can see the boat lights through the ceiling.',
      'Kit|They took your coat out of the water eleven years ago.',
      'Ada|I know. I was still in it.'],
      'A man asks for the time. The clock behind him chimes thirteen times.'],
    ['The dead shift',90,'hush','ear',[
      'Kit|There’s a man patrolling the floor. No eyes. Just these great big ears.',
      'Ada|Mr. Pell. He listened to our private calls. I once heard him laughing at a funeral.',
      'Pell|Station six. I can hear your stockings sticking to the boards.',
      'Kit|He said that to me on my first day.',
      'Ada|He kept every sound. Give him one to chase.'],
      'A girl whispers a joke to her father. Both wait for Pell to laugh first.'],
    ['Undelivered',95,'pursuit','ear ear',[
      'Operator|All outgoing speech is the property of the exchange.',
      'Kit|I tore this notice down the night of the flood.',
      'Ada|Check the violet lines. People were waiting on hold when the water came.',
      'Kit|I can patch them through to the lifeboats. Does anyone still listen?',
      'Ada|I do. Get nine through and we can open the public channel.'],
      'On a dock somewhere, a receiver lifts. A crowd holds its breath.'],

    ['White gloves',90,'lesson','doll',[
      'Ada|See the bride? Keep looking at her. She won’t take a step in front of a witness.',
      'Kit|That’s my wedding dress.',
      'Ada|It’s the one you drew in the margins of the duty book.',
      'Kit|I never showed that to anyone.',
      'Ada|You left the book open under the speaking trumpet.'],
      'A seamstress admits she sewed a penny into each hem, for the crossing.'],
    ['Something borrowed',100,'blackout','doll ear',[
      'Bride|Kit Vale. Will you take this call for the rest of your life?',
      'Kit|Why does she have my voice?',
      'Ada|They made her from the promises you broke.',
      'Bride|I’ll be home by nine. I’ll be home by nine. I’ll be home by nine.',
      'Kit|I stayed for the overtime. We needed the coal.'],
      'An unanswered invitation to a wedding in a town the sea has swallowed.'],
    ['Witness marks',105,'sweep','doll doll',[
      'Kit|Two witnesses signed the register. One signature is yours.',
      'Ada|Read the other one.',
      'Kit|Operator Zero. Under relationship it says “mother.”',
      'Ada|Mum couldn’t write, Kit. She used a thumbprint.',
      'Operator|I have been practicing.'],
      'An elderly woman asks for her wife. Another receiver clicks in the same room.'],

    ['Casting teeth',95,'lesson','hound',[
      'Ada|When you hear the bell draw breath, get out of its way.',
      'Kit|There’s something down here eating the clappers.',
      'Ada|We used to cast bells for fog. Now they ring for a warm body.',
      'Kit|A whole row of them has our street number.',
      'Ada|Those were the doors nobody knocked on.'],
      'A foundry apprentice counts his remaining teeth, and then keeps counting.'],
    ['Liquid hours',105,'surge','hound ear',[
      'Foreman|Six bells for a factory. One bell for a house. No bell for the poor.',
      'Kit|The flood alarm was working. I was there for the test.',
      'Foreman|An alarm is a very valuable minute in bronze.',
      'Ada|They melted ours down. Made a dinner gong for the hotel.',
      'Kit|I heard that gong all the way up the hill.'],
      'A cook rings for supper. Under the lid of each dish is a little black telephone.'],
    ['The warning',110,'pursuit','hound doll',[
      'Kit|I rang each house myself. Nobody picked up.',
      'Ada|You got one answer.',
      'Kit|A woman breathed for a minute. I thought it was a crossed line.',
      'Ada|She was learning how to do it.',
      'Operator|In. Out. In. Out. How am I doing?'],
      'A night porter orders twenty empty chairs carried up to the roof.'],

    ['Fruit of the wire',90,'blackout','moth',[
      'Kit|Moths as big as coats. One keeps turning when I turn.',
      'Ada|Kill your lamp. They think it’s the moon.',
      'Kit|There are receivers in the trees.',
      'Ada|Pick up a ripe one. The black ones are still growing.',
      'Unknown|Oh thank goodness. I’ve been hanging here since spring.'],
      'A botanist describes the first telephone to grow milk teeth.'],
    ['Honey for the sick',100,'static','moth ear',[
      'Ada|Remember the jar of honey I brought you in hospital?',
      'Kit|You said the bees spent all summer in the roses.',
      'Ada|I stole it from the switch room. It was warm and the lid was ticking.',
      'Kit|That was the week I started dreaming in numbers.',
      'Ada|I’m sorry. I wanted so badly to fix you.'],
      'A beekeeper plays the soft sound of an empty hive trying to dial home.'],
    ['A crop of tongues',110,'sweep','moth hound',[
      'Operator|How did you like the taste of your first word?',
      'Kit|You were in the honey.',
      'Operator|I was the orchard. I was each bee. You said my name first.',
      'Ada|She’s lying. Your first word was “more.”',
      'Operator|Yes.'],
      'A whole family says grace in the same voice, half a second apart.'],

    ['Wet ink',90,'lesson','diver',[
      'Ada|That suit has been following our footprints for years. Crouch and the water settles.',
      'Kit|Someone’s inside. I can see hands at the glass.',
      'Ada|Six divers went down to cut the trunk cable.',
      'Kit|How many suits came back?',
      'Ada|One. It signed for the others.'],
      'A diver asks the boat to stop letting out rope. The boat is already below him.'],
    ['Pressure ledger',105,'drain','diver moth',[
      'Diver|Surface. We found the fault. The line has burrowed into a whale.',
      'Kit|Can you hear me? What’s your depth?',
      'Diver|About six years. We’ve just passed our own wreck.',
      'Ada|The deeper you go the earlier it gets.',
      'Kit|Then I can still warn them.'],
      'A watchman records the sea falling upward past the lighthouse windows.'],
    ['Before the break',110,'hush','diver hound',[
      'Kit|I’m hearing my own shift. Someone’s calling from the seawall.',
      'Guard|Valve stuck open. Get me the hill exchange. Please, lady. My boots are full.',
      'Kit|I put him through. I remember the jack burning my hand.',
      'Guard|Why did you send me to the hotel?',
      'Kit|The labels. Someone switched the labels.'],
      'A guard practicing a marriage proposal hears his own widow on the line.'],

    ['A bed of salt',95,'sweep','doll ear',[
      'Nurse|Miss Vale, your sister has been under for some time now.',
      'Kit|Under what?',
      'Nurse|The impression that you survived.',
      'Ada|Kit, tell me something. When you came here tonight, how did you cross the bay?',
      'Kit|I walked.'],
      'A patient asks for an open window. A wave answers from the corridor.'],
    ['Night rounds',105,'surge','diver doll',[
      'Kit|There’s a bed for me. The chart says I died before the sea came in.',
      'Ada|You were electrocuted at the board. I came back for you.',
      'Kit|I can feel the floor. I have a pulse.',
      'Ada|That’s the tide knocking against the wires.',
      'Kit|I’ve been answering the same minute for eleven years.'],
      'The last visitor leaves a wet pair of shoes beside a bed of dry salt.'],
    ['The donor',110,'blackout','moth doll ear',[
      'Operator|A voice can keep a body for a very long time. I kept yours warm.',
      'Kit|What did you take in exchange?',
      'Ada|I agreed to stay on the line. Until you were ready.',
      'Kit|Ready for what?',
      'Ada|To tell me goodbye without hanging up.'],
      'A clerk files a receipt for eleven years of borrowed breath.'],

    ['An empty berth',100,'lesson','mother',[
      'Ada|Look out for red sparks. She can pull herself out of a live socket.',
      'Kit|She has Mum’s hair. Even that streak of white.',
      'Operator|There’s room for one on the boat. I kept your ticket.',
      'Kit|Our mother made us swim before she taught us to walk.',
      'Operator|Then you won’t mind if I move the shore.'],
      'A ferryman offers a crossing in exchange for a childhood address.'],
    ['Passenger list',110,'static','mother diver',[
      'Kit|I found the manifest. Hundreds of names. All signed off by me.',
      'Ada|Those are the people you tried to warn. She kept them as ballast.',
      'Operator|Every ship needs weight below the waterline.',
      'Kit|And the ones I sent through on violet?',
      'Ada|I can hear them getting into the boats.'],
      'A passenger with no name remembers the smell of a dog’s wet collar.'],
    ['Signal flags',115,'pursuit','mother hound',[
      'Ada|Red flag at the stern. That boat’s going back to the night of the flood.',
      'Kit|If I get there first I can change the labels back.',
      'Ada|You’d have to let this version of you die.',
      'Kit|You’ve been living with my ghost longer than you lived with me.',
      'Ada|I’d like one ordinary day without it. Just one.'],
      'A boy on the quay spells out his name with a pocket mirror.'],

    ['Copper nerves',100,'drain','hound moth ear',[
      'Kit|It’s warm down here. The wires contract when I touch them.',
      'Ada|You’re in the spine. Somewhere below you is a mouth.',
      'Operator|I began with a copper wire tied between two cups.',
      'Kit|We tied that wire.',
      'Operator|You taught me how to listen through a wall.'],
      'Two tin cups rattle against a bedroom wall. Someone between them taps once.'],
    ['The second voice',110,'surge','mother doll',[
      'Operator|Ada was so lonely when you worked nights. I spoke to her in your voice.',
      'Ada|She got better at it. After a while we even argued.',
      'Kit|Why did you move the labels?',
      'Operator|You were always leaving to answer other people.',
      'Kit|So you made a city full of calls that never end.'],
      'A repairman finds a warm human pulse in a coil of unconnected cable.'],
    ['Open circuit',115,'storm','mother diver hound',[
      'Ada|The cutout has two positions. Earth and return.',
      'Kit|Earth burns the whole exchange. Return sends one voice back up the wire.',
      'Ada|There’s a third contact under the brass plate. The public channel.',
      'Kit|That takes nine voices to carry the current.',
      'Ada|We only need them to say one word.'],
      'Someone has scratched the word “run” into the brass in nine different hands.'],

    ['House number zero',105,'static','mother moth doll',[
      'Kit|Our kitchen. Mum’s blue saucer. The tide’s coming up through the cracks.',
      'Ada|I was here when I heard your warning. I thought you were asking me to come in.',
      'Kit|It sounded like me?',
      'Ada|It even whistled where you lost that tooth.',
      'Operator|I can do it again if you like.'],
      'Warm tea pours from a broken cup back into a pot. A woman laughs in surprise.'],
    ['The short minute',115,'pursuit','mother ear hound',[
      'Guard|Valve stuck open. Get me the hill exchange.',
      'Kit|Stay with me. I know the way this time.',
      'Operator|When you put him through, who will stay to listen to me?',
      'Ada|I loved you, you terrible thing. You could have asked.',
      'Operator|I didn’t know the number.'],
      'A line of strangers passes a single ringing phone from hand to hand.'],
    ['The last connection',125,'storm','mother doll diver',[
      'Ada|Three taps. Two taps. I’m on the other side of the wall.',
      'Kit|I can hear you breathing.',
      'Ada|Whatever you choose, I want to hear your own voice this time.',
      'Operator|Please don’t leave me in the room between you.',
      'Kit|Pick up, Ada. It’s your sister.']]
  ];
  lines[26].push('In the last quiet second before the sea, the entire city takes a breath.');
  const endings = [
    ['Earth','Burn the exchange and let the dead go.','Low water','Kit|Goodbye, Ada. You can put it down now.','Ada|You first.','For the first time in eleven years the tide goes out. On the mudflats two black receivers lie side by side, joined by a strand of hair.'],
    ['Return','Send Ada back alone. Stay at the board.','The night operator','Kit|Ada, get up the hill. Don’t come back for me.','Ada|I’ll call you when I get there.','Ada grows old above the bay. Every Sunday she dials a number that has never existed. A woman who sounds a little less like Kit each year asks her to hold.'],
    ['Broadcast','Let the witnesses carry a warning to every house.','All lines open','Kit|On three. One. Two.','Everyone|RUN.','At supper every cup in the city speaks. The streets empty before the seawall gives way. Two sisters watch from the hill. Between their palms a little coil of warm copper falls asleep.']
  ];
  return {hunters, places, conditions, lines, endings};
})();
if (typeof module !== 'undefined') module.exports = Story;
