// OPERATION FIREBREAK - the story told over the radio.
//
// The Crimson Wing, a rogue air armada led by Warlord Kael Vex, has seized the
// skies over the Coral Coast and grounded every civilian flight. Phoenix
// Squadron is the last free fighter wing. You are its newest pilot, call sign
// EMBER, flying beside Falcon (cocky, fast) and Hawk (steady, protective),
// under Captain Rhea Sen.
//   Act I   (missions 1-4)   the rookie earns a place; Vex starts to notice.
//   Act II  (missions 5-10)  the counter-attack; Falcon is shot down; the Dreadnought falls.
//   Act III (missions 11-15) Vex escapes and regroups; the final duel over the burning front.
// The secret: Kael Vex was once KESTREL, Rhea Sen's own wingman in Phoenix. During the
// Coral Coast evacuation Command ordered Sen to pull out, and Kestrel's flight was left
// behind. He survived, and built Crimson Wing out of that betrayal. Hints in Act I,
// the question in Act II, the truth after the Dreadnought, the choice to spare him in the finale.
// Team Battle is the same war: a skirmish between Phoenix and Crimson squadrons.
//
// {name} is replaced with the player's call sign.

export const CAST = {
  sen: { name: 'CAPT. RHEA SEN', role: 'Phoenix Command', color: '#2FB8A8', initials: 'RS', chirp: 'chirpA', voice: { gender: 'female', pitch: 1.0, rate: 1.0 } },
  falcon: { name: 'FALCON', role: 'Wingman', color: '#3D8BFF', initials: 'FA', chirp: 'chirpB', voice: { gender: 'male', pitch: 1.2, rate: 1.1 } },
  hawk: { name: 'HAWK', role: 'Wingman', color: '#7FB3FF', initials: 'HK', chirp: 'chirpC', voice: { gender: 'male', pitch: 0.85, rate: 0.98 } },
  wing: { name: 'WINGMATE', role: 'Squad comms', color: '#5AE6D7', initials: 'WM', chirp: 'chirpD', voice: { gender: 'male', pitch: 1.05, rate: 1.12 } },
  vex: { name: 'WARLORD VEX', role: 'Crimson Wing', color: '#FF4B4B', initials: 'KV', chirp: 'chirpE', voice: { gender: 'male', pitch: 0.55, rate: 0.9 } },
  // squad voices: every pilot in a battle sounds different (pitch, speed, voice and radio chirp)
  you: { name: 'YOU', role: 'Flight lead', color: '#FFD24A', initials: 'YO', chirp: 'chirpYou', voice: { gender: 'male', pitch: 1.0, rate: 1.15, pick: 1 } },
  viper: { name: 'VIPER', role: 'Wingman', color: '#9B7BFF', initials: 'VP', chirp: 'chirpD', voice: { gender: 'female', pitch: 1.25, rate: 1.12 } },
  ghost: { name: 'GHOST', role: 'Wingman', color: '#B8C4D6', initials: 'GH', chirp: 'chirpC', voice: { gender: 'male', pitch: 0.72, rate: 0.95, pick: 2 } },
  blaze: { name: 'BLAZE', role: 'Wingman', color: '#FF9B3D', initials: 'BZ', chirp: 'chirpB', voice: { gender: 'female', pitch: 0.95, rate: 1.2, pick: 1 } },
  nova: { name: 'NOVA', role: 'Wingman', color: '#5AE6A0', initials: 'NV', chirp: 'chirpA', voice: { gender: 'male', pitch: 1.35, rate: 1.05, pick: 3 } },
};

// id -> { who, text }  (an array means: pick one at random)
export const LINES = {
  intro: { who: 'sen', text: 'This is Phoenix Command. Crimson Wing holds our skies. Every pilot, to your jets.' },
  // ---------- campaign: one beat per mission ----------
  'm1.start': { who: 'sen', text: 'Welcome to Phoenix Squadron, {name}. Scouts only today. Show me you can fly.' },
  'm1.win': { who: 'sen', text: 'Clean flying, rookie. You just earned your call sign.' },
  'm2.start': { who: 'falcon', text: 'Raiders with missiles, {name}. Pop your flares and stay on my wing.' },
  'm2.win': { who: 'falcon', text: 'Not bad for the new kid. Drinks are on you.' },
  'm3.start': { who: 'sen', text: 'Crimson bombers are heading for the coast. Nothing gets through.' },
  'm3.mid': { who: 'vex', text: 'Phoenix still flies? Tell Rhea she taught me better than this.' },
  'm3.win': { who: 'sen', text: 'The coast is safe. Vex has started asking about you, {name}.' },
  'm4.start': { who: 'hawk', text: 'Interceptors. Fast, nasty, and they never fight fair. Keep turning.' },
  'm4.win': { who: 'hawk', text: 'Good kills. I have got your six, always.' },
  'm5.start': { who: 'sen', text: 'Missile carriers ahead, and something bigger behind them. Stay sharp.' },
  'm5.boss': { who: 'vex', text: 'Meet my Storm Carrier, little bird. Burn.' },
  'm5.win': { who: 'sen', text: 'The Storm Carrier is down. That is the first one they have ever lost.' },
  'm6.start': { who: 'falcon', text: 'Three full squadrons in tight formation. Let us break them up.' },
  'm6.win': { who: 'falcon', text: 'Formation? What formation?' },
  'm7.start': { who: 'sen', text: 'Vex has sent his elite pilots. They are armoured. Hit them with everything.' },
  'm7.mid': { who: 'vex', text: 'My aces have never lost. I trained them the way Phoenix trained me.' },
  'm7.win': { who: 'hawk', text: 'They have now. Nice work, {name}.' },
  'm8.start': { who: 'hawk', text: 'Stealth jets in the dark. Watch for the shimmer, then strike.' },
  'm8.win': { who: 'sen', text: 'Night sky is ours again. Get some rest. Tomorrow is the big one.' },
  'm9.start': { who: 'sen', text: 'This is their last push on the capital. Every wave. Hold the line.' },
  'm9.mid': { who: 'falcon', text: 'I am hit, I am hit! Ejecting! {name}, make it count!' },
  'm9.win': { who: 'sen', text: 'Falcon is safe, picked up by rescue. You held the line, {name}.' },
  'm10.start': { who: 'sen', text: 'The Dreadnought commands their whole fleet. Bring it down and this war ends.' },
  'm10.boss': { who: 'vex', text: 'Rhea left my flight to burn over the coast. Today, Phoenix learns how that feels.' },
  'm10.win': { who: 'sen', text: 'The Dreadnought is gone. Phoenix, the skies are free.' },
  'm11.start': { who: 'sen', text: 'Bad news. Vex survived. His jets are slipping through the mountain passes.' },
  'm11.win': { who: 'hawk', text: 'Passes are clear. He is running out of places to hide.' },
  'm12.start': { who: 'falcon', text: 'Guess who is back in the air? Bombers over the desert. Let us go.' },
  'm12.win': { who: 'falcon', text: 'Missed this. Missed you more, {name}.' },
  'm13.start': { who: 'sen', text: 'Our ground forces are pinned on the front. Keep the sky clear until relief arrives.' },
  'm13.mid': { who: 'vex', text: 'Every jet you destroy, I build two more.' },
  'm13.win': { who: 'sen', text: 'Relief has arrived. The front is holding because of you.' },
  'm14.start': { who: 'hawk', text: 'Four elite formations over the glacier. This is his last real air wing.' },
  'm14.win': { who: 'sen', text: 'We found him. Vex is leading the final assault himself.' },
  'm15.start': { who: 'sen', text: 'This is it, Phoenix. The Warlord flies the flagship. End this.' },
  'm15.boss': { who: 'vex', text: '{name}. She sent you, like she once sent me. Come then. Finish it.' },
  'm15.win': { who: 'sen', text: 'Crimson Wing is broken. Phoenix Squadron, come home. You are heroes.' },
  // ---------- boss phases ----------
  'boss.half': [{ who: 'hawk', text: 'It is breaking up! Keep hitting it!' }, { who: 'sen', text: 'Half its armour is gone. Do not let up.' }],
  'm5.bosshalf': { who: 'vex', text: 'You scratched it. Nobody scratches my carrier.' },
  'm10.bosshalf': { who: 'vex', text: 'Kestrel would never have lasted this long against me. You are good, little bird.' },
  'm15.bosshalf': [{ who: 'sen', text: 'Kael, it is over! Eject. Please.' }],
  // ---------- in-mission reactions (dropped when the radio is busy) ----------
  'camp.streak': [{ who: 'falcon', text: 'Three down! Save some for the rest of us!' }, { who: 'hawk', text: 'That is a streak, {name}. Stay calm, stay on it.' }, { who: 'sen', text: 'Three confirmed. Keep that rhythm.' }],
  'camp.rampage': [{ who: 'falcon', text: 'Five in a row?! Okay, I am officially jealous.' }, { who: 'vex', text: 'Who is that pilot? Find out. Now.' }],
  'camp.clean': [{ who: 'hawk', text: 'Not a scratch on you. Textbook flying.' }, { who: 'sen', text: 'Clean so far. Do not get comfortable.' }],
  // ---------- debriefs: short scenes after each win, advancing the story ----------
  'm1.debrief': [{ who: 'falcon', text: 'So, rookie. Ember suits you. Bit dramatic, but it suits you.' }, { who: 'hawk', text: 'Ignore him. You flew well. Get some sleep.' }],
  'm2.debrief': [{ who: 'hawk', text: 'Falcon talks big, but he would fly through fire for a wingman.' }, { who: 'falcon', text: 'I can hear you, Hawk.' }],
  'm3.debrief': [{ who: 'hawk', text: 'Captain, he used your first name. How does Vex know you?' }, { who: 'sen', text: 'Everyone knows Phoenix. That is all, Hawk.' }],
  'm4.debrief': [{ who: 'falcon', text: 'Did you see the Captain after the radio call? She would not stop staring at the map.' }, { who: 'hawk', text: 'The old Coral Coast charts. Same place she lost her wingman.' }],
  'm5.debrief': [{ who: 'sen', text: 'That carrier was Kestrel class. I have not seen that design in years.' }, { who: 'falcon', text: 'Kestrel? Like your old call sign for... never mind.' }],
  'm6.debrief': [{ who: 'falcon', text: 'Three squadrons and we are still here. Phoenix, baby!' }, { who: 'sen', text: 'Enjoy it tonight. Vex adapts. He always did.' }],
  'm7.debrief': [{ who: 'hawk', text: '"Always did"? Captain, you flew with him.' }, { who: 'sen', text: '...After the Dreadnought. I will tell you everything after the Dreadnought.' }],
  'm8.debrief': [{ who: 'falcon', text: 'Hey, {name}. If tomorrow goes bad, you look after Hawk, okay? He pretends he does not need it.' }],
  'm9.debrief': [{ who: 'falcon', text: 'Rescue chopper wifi is terrible. But I am alive! Somebody finish this for me.' }, { who: 'sen', text: 'We will. Tomorrow we hit the Dreadnought.' }],
  'm10.debrief': [{ who: 'sen', text: 'Kael Vex was Kestrel. My wingman. Command ordered me out of the Coral Coast and I left his flight behind.' }, { who: 'hawk', text: 'Then he is not just a warlord. He is someone you failed.' }, { who: 'sen', text: 'Yes. And he survived the Dreadnought too.' }],
  'm11.debrief': [{ who: 'hawk', text: 'He is running north, toward the old Phoenix base. Where it all started.' }],
  'm12.debrief': [{ who: 'falcon', text: 'Back where I belong. Did I miss anything? Big secret? Captain had an evil wingman? Cool, cool.' }],
  'm13.debrief': [{ who: 'sen', text: 'Our troops saw his jet over the front. He was not attacking. He was watching me fly.' }],
  'm14.debrief': [{ who: 'hawk', text: 'Last air wing gone. It is just him now, {name}.' }, { who: 'sen', text: 'If he ejects, nobody fires on his chute. That is an order.' }],
  'm15.debrief': [{ who: 'vex', text: '...You came back for the chute, Rhea. You never came back before.' }, { who: 'sen', text: 'I am here now, Kael. Phoenix, bring him home. We are done fighting.' }, { who: 'falcon', text: 'So... does this mean drinks are on Ember forever?' }],
  'boss.warn': { who: 'sen', text: 'Big contact inbound! All jets, focus fire!' },
  'camp.lowhp': [{ who: 'hawk', text: 'You are trailing smoke, {name}! Grab a repair!' }, { who: 'sen', text: 'Your hull is failing. Break off and find a repair.' }],
  'camp.dead': [{ who: 'sen', text: 'Ember is down! Pull out, we go again.' }, { who: 'hawk', text: 'Nooo! {name}! ... Regroup. We try again.' }],
  'camp.zone': { who: 'sen', text: 'Airspace is closing around the boss. Nowhere to run now, for either of you.' },

  // ---------- Team Battle: a skirmish in the same war ----------
  'b.start': [
    { who: 'sen', text: 'Phoenix, this is Command. Crimson squadron inbound. Weapons free.' },
    { who: 'sen', text: 'All wings, the zone is collapsing on their position. Take the sky.' },
  ],
  'b.taunt': [
    { who: 'vex', text: 'Phoenix. You should have stayed on the ground.' },
    { who: 'vex', text: 'Crimson Wing, leave none of them flying.' },
  ],
  'b.kill': [
    { who: 'falcon', text: 'Splash one! Nice shot, {name}!' },
    { who: 'hawk', text: 'Good kill. Keep it up.' },
    { who: 'falcon', text: 'Ha! Did you see him spin?' },
    { who: 'sen', text: 'Confirmed kill, {name}.' },
  ],
  'b.multi': [{ who: 'falcon', text: 'Two in a row! Save some for us!' }, { who: 'sen', text: 'Outstanding, {name}. Keep that pressure on.' }],
  'b.down': [{ who: 'sen', text: '{name} is down! Respawning, hang in there.' }, { who: 'hawk', text: 'I saw who got you. I will make them pay.' }],
  'b.wingkill': [{ who: 'hawk', text: 'Splash one, Crimson down.' }, { who: 'falcon', text: 'Got one! That is my kill, {name}!' }],
  'b.lock': [{ who: 'hawk', text: 'Missile on your six! Break, break!' }, { who: 'falcon', text: 'Missile lock on you! Shield up or turn hard!' }],
  'b.zone': [{ who: 'sen', text: 'The zone is shrinking. Get inside the circle.' }, { who: 'sen', text: 'Storm wall is moving. Stay inside the safe zone.' }],
  'b.outside': { who: 'hawk', text: '{name}, you are in the storm! Get back inside!' },
  'b.final': { who: 'sen', text: 'Thirty seconds. Everything you have got, Phoenix.' },
  'b.win': [{ who: 'sen', text: 'Crimson is retreating. Outstanding work, Phoenix.' }, { who: 'falcon', text: 'Woo! That is how Phoenix flies!' }],
  'b.lose': [{ who: 'vex', text: 'The sky belongs to Crimson Wing.' }, { who: 'sen', text: 'We lost this one. Regroup, we go again.' }],
  'b.lowhp': { who: 'hawk', text: 'You are smoking, {name}! Shield up and find a repair crate!' },
};

/** The lines worth recording with real voice actors first (used by tools/voices.mjs). */
export const PRIORITY_LINES = ['intro', 'm1.start', 'm1.win', 'm3.mid', 'm5.boss', 'm9.mid', 'm10.start', 'm10.win', 'm15.boss', 'm15.win', 'b.start', 'b.taunt', 'b.kill', 'b.down', 'b.lock', 'b.zone', 'b.final', 'b.win', 'b.lose'];
