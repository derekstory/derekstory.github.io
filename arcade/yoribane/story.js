// Six illustrated introductions and a separate ending in each world.
(() => {
  const books=[
    [
      ['A familiar sound','Among the maple leaves on the bridge lies a little bell on a red cord. You tied it to your little sister’s sandal so you could find her in a crowd. It rings once in your palm. A dozen straw hats turn toward you.','tale1','45% 50%'],
      ['Against the current','Beyond the bridge, the river carries the village lanterns uphill. Inside each one a tiny shadow goes about its evening chores. You ring the bell. A thousand hands press against the paper.','tale2','56% 50%'],
      ['The twelfth lamp','A trail of broken masks leads to the festival square. The Keeper of Twelve Lamps stands beneath the last light. He raises his sword in the salute your old master taught you. Only two people knew it.','tale3','50% 42%'],
      ['The silent tower','As his mask broke, your master whispered, “I hid them in the lanterns. Ring the great bell and they can go home.” Now a single light guides you up the snowy pass. The bell hangs in the tower. Its ropes have been cut.','tale4','50% 75%'],
      ['The last knot','Burning footprints lead downhill from the empty ropes. Through the smoke you see the missing cedar striker across the gate. You untie the little bell’s red cord. The lanterns gather close, waiting for your signal.','tale5','20% 50%'],
      ['The other end','A thousand lanterns lift the cedar to the tower. The rope snaps tight. Across the causeway, the Lord of Ash holds the other end. From the nearest lantern comes the scuff of your sister’s sandal.','abyss','52% 46%'],
      ['Morning in Yoribane','The Lord lets go. The great bell sounds once, and every paper door swings open. Your sister is first down the steps. She has come to collect a bell. High on the pass, one last lantern goes out in the sun.','tale6','72% 45%']
    ],[
      ['The captain’s knot','At low tide the sea stops moving. An indigo cord washes up around a shell, tied in a knot your mother taught you aboard her red-sailed ship. You lift it to your ear. “Yuki,” she whispers. “Follow my wake.”'],
      ['A river of glass','Under the harbor you find a school of silver fish, frozen in the act of turning. A red ribbon runs between them. When you were small, your mother tied one just like it to the mast so you could find her ship.'],
      ['Light below','The lighthouse points straight down. The Pearl Diver has strung tiny moons around the lens. “I gave the dragon the tide,” she says. “In exchange he stopped the storm. Your mother would have drowned.”'],
      ['The whale’s harp','The Diver surrenders a string of pearls. Each holds the last breath of a sailor. You stretch the string between the ribs of a whale and the wind plays a song you know. The fleet answers from beyond the ice.'],
      ['The patched sail','There she is. One red sail with a square of your old winter coat sewn into it. The captain stands still as stone. In her log, a sketch shows the moon’s reflection caught in a cage beneath the keel.'],
      ['A moon in a cage','At the bottom of the sea the dragon cups the tide in his claws. “Break the cage and the storm returns.” You feel a tug on the cord. Three quick knots. Your mother’s order to raise full sail.'],
      ['Tea for two','The storm lasts nine minutes. Your mother steers through it in seven. By the time the last ship reaches the harbor she has poured two cups of tea. Neither of you mentions the square missing from your coat.']
    ],[
      ['The brass sparrow','At harvest the mill wheel stops. Your son went upriver to see why. At dusk a sparrow lands on the rail and taps out his name. You made that bird together. You never taught it to fly.'],
      ['One red mitten','An empty ore cart clatters out of the dark. One small mitten hangs over the rim, burned through at the thumb. You hear a hammer deep in the mine. Two taps, a pause, then three. Your signal to open the forge.'],
      ['Behind the bronze','The Warden lifts a fist the size of your anvil. Behind the gears, a boy is turning a crank with both hands. “Keep clear of the teeth!” your son calls. You taught him that, too.'],
      ['The price of iron','Your son climbs out and points beyond the bridge. “The Sovereign stole the river to cool his crown. I thought I could turn the wheel back.” The sparrow hops into his palm. You cross alone.'],
      ['Weightless','The rocks rise first. Then the hammers, the nails, even the pins in your armor. Every scrap of iron flies toward the crown. Only the little brass sparrow can still fly against it. Your son has sent it ahead.'],
      ['The maker’s mark','On the anvil lies a crown you forged for a king long dead. It has built itself a body from a mountain’s worth of iron. The sparrow lands on the seam you hid beneath your seal. One blow there will split it.'],
      ['Two apprentices','Water spills over the wheel and out across the terraces. Two brass sparrows quarrel on the rim. “You were gone a long time,” your son says. On his new bird, the wings fit better than yours.']
    ],[
      ['The borrowed dance','Your little brother lies asleep under the wisteria. His shadow, wide awake, is dancing on a paper parasol. It bows to you, folds itself into a ticket and slips away between the trees.'],
      ['Admit one','A stone fox holds the ticket between its teeth. On the back, in your brother’s uneven hand, are the words “For Aya. Front row.” Green flames light a path through a gate that stood bricked up yesterday.'],
      ['House lights','A thousand masks sit facing an empty stage. You take your seat. The Mask Weaver draws a silver thread from his sleeve. At the other end, your brother’s shadow bows. The masks begin to clap.'],
      ['The other shore','You cut the thread. The shadow flees, leaving its sandals at the lake. In the water a second moon hangs over a city of paper birds. One by one, the lights in the real sky go out.'],
      ['Fold by fold','Each crane carries a name under its wing. You unfold one. A child’s shadow drops to the street and runs home. High above, the flock circles a black mask. A familiar hand waves through its eye.'],
      ['The final bow','“If they leave, who will watch me dance?” asks the Lady of the Eclipse. Silver threads stretch from her mask to every shadow in the court. You lay your ticket at her feet. “I will. Let the children go.”'],
      ['On the walk home','You stay until the last bow. In the morning two shadows hurry down the lane beneath two paper parasols. Halfway home, your brother stops to show you a new step. You know it by heart.']
    ],[
      ['Four wishes','For a hundred nights you have held up the sky. Today four voices call your name. A bell, a shell, a little bird and a paper crane rise through the clouds. For the first time, Sora, you can let go.'],
      ['The second blade','Your first sword calls the lightning. The second remembers where it struck. Cross them and the storm splits open. Beyond it, the dragon that used to carry the dawn lies chained to the stars.'],
      ['A missing star','The Keeper has plucked the north star from the sky. “Without it the dragon can never find his way home.” She closes her golden instrument around the light. You hear four voices again. This time, they are singing.'],
      ['A borrowed sunrise','Inside the broken dial you find a tiny map. Each sunrise the Lord of the Firmament stole hangs here on a chain. You count ninety-nine. The last is still beating in the dragon’s chest.'],
      ['The long way home','The dragon opens a single eye. You remember riding on his back as a child, scattering stars like seed. You place the north star in his claw. “One more flight, old friend.”'],
      ['The last drum','The Lord strikes his drums. “If I stop the sky, no one need lose another day.” Below, a brother dances. A ship sets sail. A boy winds a bird. A girl ties her sandal. You raise both blades.'],
      ['Day one hundred','The drums fall still. Your dragon stretches from the sea to the mountains and shakes a hundred mornings from his mane. At the foot of the stairs, four strangers have saved you a place at breakfast.']
    ]
  ];
  function page(hero,index){
    const [title,body,image=window.Yoribane.campaigns[hero].id+'_t'+(index+1),position='50% 50%']=books[hero][index];
    return {title,image,position,body};
  }
  window.Yoribane.story=(level,hero=0)=>page(hero,level);
  window.Yoribane.epilogue=(hero=0)=>page(hero,6);
})();
