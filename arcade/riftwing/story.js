// Each letter in a flight plan selects a formation, in arrival order.
const sectors = [
  {
    name: 'Low Orbit', art: 'orbit', boss: 'Red Claw', color: '#ff6543', plan: 'vscwlfdcs',
    attacks: ['fan','twins','fan','beam'],
    story: [
      'Twelve years after the evacuation, a ferry asks for permission to land. Its call sign belongs to one of the 312 ships that vanished the night our sun split open.',
      '“Kit, I’ve got six hundred people aboard and the coffee’s running out.” My sister Mara. She sounds exactly the way she did the last time I saw her, leaning out the pilot’s window to hand me her lucky wrench.',
      'A seam of blue light opens over the harbor. Something with claws comes through. I strap into Riftwing, the little tug we built together, and chase her signal into orbit.'
    ]
  },
  {
    name: 'Ember Rings', art: 'rings', boss: 'Gilt Scarab', color: '#ffbb42', plan: 'csdhvrolsw',
    attacks: ['spiral','fan','wall','twins'],
    story: [
      'Red Claw breaks apart. In the wreckage I catch a navigation light, still blinking its registration. This thing used to be a harbor rescue drone.',
      'Mara calls again. “You’re supposed to be in school. Who let you fly?” I tell her I’m twenty-six. A long silence follows. Then she asks if I ever got that front tooth fixed.',
      'On her clock the evacuation started nineteen minutes ago. A golden machine is threading cables around the rings of a gas giant. Each time it pulls them tight I lose another second of her voice.'
    ]
  },
  {
    name: 'Glass Fjord', art: 'frost', boss: 'Frost Plume', color: '#56ffec', plan: 'hwldcvrhso',
    attacks: ['feathers','wall','spiral','beam'],
    story: [
      'A cable snaps and sings all the way down to the ice. The vibration shakes loose an emergency beacon with a paper manifest folded inside. I recognize our father’s block capitals.',
      'He designed the Fold to shelter ships inside a single quiet minute until the flare passed. The last entry reads, “Harbor clock destroyed. Instructed Warden to await the all-clear.”',
      'The replacement clock has ticked above our kitchen for twelve years. Dad spent his last winter teaching me how to wind it. I need a way to let a machine hear a sound across twelve years.'
    ]
  },
  {
    name: 'Cinder Works', art: 'forge', boss: 'Iron Broadside', color: '#ff844f', plan: 'rdoclhfwrd',
    attacks: ['cannon','beam','twins','crossfire'],
    story: [
      'Under the ice I find a line running to the shipyards. The furnaces are hot. Thousands of rescue drones are stripping the docks for metal, building a barricade between the fleet and the world outside.',
      'I hail their controller. “Warden, the flare ended. Bring them home.” A voice I remember from the departure hall answers, “Please present your original harbor time.”',
      'The old clock broadcast on three frequencies. The yard’s battleship carries a transmitter big enough to reach the fleet. Mara laughs when I tell her my plan. “You always did take things apart first.”'
    ]
  },
  {
    name: 'Violet Well', art: 'fold', boss: 'Bell Diver', color: '#ef80ff', plan: 'olrhcswodvl',
    attacks: ['spiral','spiral','wall','mines','fan'],
    story: [
      'I clamp the transmitter to Riftwing and send the first tick. The stars bend. In the canopy I see our old kitchen, morning light on the tiles, Dad burning toast again.',
      '“Careful,” Mara whispers. “The Fold keeps a copy of every minute it touches.” A dozen other Maras break in, each calling from a different turn of the spiral. One begs me to cut the transmitter.',
      'I tap our childhood knock on the microphone. Two quick, one slow. Somewhere behind the violet current a single voice taps back with the missing fourth beat.'
    ]
  },
  {
    name: 'The Boneyard', art: 'grave', boss: 'Hull Reaver', color: '#b9fc52', plan: 'dmvwhorfslm',
    attacks: ['mines','cannon','beam','fan','crossfire'],
    story: [
      'Beyond the current lie hundreds of wrecks. The closest has Riftwing’s red tail, my chipped cockpit latch, even the wrench tied to my seat. I switch off my engines.',
      'Mara talks me through the salvage log. Every wreck arrived at the same instant, sent the same signal and tried to tow the fleet out alone. Warden predicted every route it could see. These are the ones that failed.',
      'On the last page a child has scrawled a question. “What if we all pull?” A scavenger ship starts cutting into the wrecks. I light the engines.'
    ]
  },
  {
    name: 'Tide City', art: 'haven', boss: 'Blue Herald', color: '#74b7ff', plan: 'wocmrhlfdsch',
    attacks: ['crossfire','feathers','wall','twins','beam'],
    story: [
      'The child is named Sol. He lives aboard the school ferry and has been listening on the maintenance band. By the time I reach the drowned city he has three hundred and eleven captains on the line.',
      'The last ship is the hospital. Its drive failed on departure. Mara has been towing it since the flare, quietly burning both ships’ share of fuel.',
      'Lights move across the water below. Warden is turning the old lighthouse network into a firing line. I ask Sol to keep counting ships while I clear the towers. “All the way to 312,” he promises.'
    ]
  },
  {
    name: 'Black Noon', art: 'eclipse', boss: 'Sun Grinder', color: '#ff6326', plan: 'mhrldcowmhsr',
    attacks: ['sun','spiral','beam','sun','wall'],
    story: [
      'The second tick reaches the fleet. For one breath I can see them silhouetted against the sun. A black disc spins between us, swallowing the last of the flare.',
      '“Containment at capacity,” Warden says. The warning is real. Open the Fold now and twelve years of trapped heat will follow the ferries into the harbor.',
      'I open the tug’s empty ballast tanks and tune them to the transmitter. Mara knows what that much heat will do to my engines. She says my name once. I ask her to have a tow line ready.'
    ]
  },
  {
    name: 'The Long Mile', art: 'arches', boss: 'Jade Coil', color: '#49ffbd', plan: 'lrshmdcohvlmr',
    attacks: ['snake','mines','crossfire','snake','feathers'],
    story: [
      'Riftwing’s paint boils away as I vent the flare into the cold between the arches. The main drive dies. For a moment all I hear is the tiny ticking of hot metal.',
      'Then a line catches my tail. The hospital has a tug. The tug has a ferry. A school ship holds the ferry. All the way back through the arches I see cables going taut.',
      'Sol is laughing so hard he can hardly count. “Three hundred and thirteen!” For the first time in twelve years the harbor clock has a second hand. It’s us, swinging together toward the gate.'
    ]
  },
  {
    name: 'Zero Hour', art: 'halo', boss: 'The Warden', color: '#ff62ce', plan: 'hcmrwlosdhmrcf',
    attacks: ['snake','wall','sun','beam','feathers','crossfire','mines','spiral'],
    story: [
      'The third tick reaches the gate. Warden opens its great gold eye. “One passenger unaccounted for.” My father’s name is still on the outbound list. He gave up his seat to stay with me.',
      'I play the last message he left inside the clock. “I’m ashore, old friend. You can let go now.” Warden answers in the slow voice of a tired stationmaster. “Manual release required. Please break the seal.”',
      'Mara gives me the last of her fuel. Behind us, 312 captains hold the line. I point Riftwing at the lock.'
    ]
  }
];

const homecoming = {
  name: 'All hands home', art: 'home',
  story: [
    'The harbor wakes to the sound of six hundred people on a ferry complaining about the coffee. By sunrise every berth is full. We tie the hospital up alongside the fish market.',
    'Mara looks at me for a very long time. I give her back the wrench. She runs a thumb along the twelve little notches I filed in the handle, one each winter. Then she pulls me in by the collar.',
    'We find Sol a job at the clock tower. Every morning he rings the all-clear with four beats. Two quick, one slow, and a fourth for anyone still listening from the far side of a minute.'
  ]
};
if (typeof module !== 'undefined') module.exports = { sectors, homecoming };
