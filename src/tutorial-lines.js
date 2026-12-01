(function (root, v) { if (typeof module === 'object' && module.exports) module.exports = v; else root.DWLines = v; })(typeof self !== 'undefined' ? self : this, {
  tutorial: [
    { id: 'room',   text: 'Tap a room to see what it does.' },
    { id: 'assign', text: 'Tap Add worker. A survivor goes to work here.' },
    { id: 'dig',    text: 'Tap Dig. Then tap the dirt square two times.' },
    { id: 'build',  text: 'Tap Room. Then tap an empty spot two times.' },
    { id: 'wave',   text: 'This sign means zombies are coming. Get ready!' }
  ],
  tutorialButtons: { skip: 'Skip', gotIt: 'Got it', done: 'You are ready. Have fun!' },
  waveSign: 'ZOMBIES COMING',
  menu: { title: 'DEAD WORLD', cont: 'Continue', newGame: 'New game', settings: 'Settings', credits: 'Credits', back: 'Back',
    replaceSave: 'This starts over. Tap New game again to be sure.' },
  update: { item: 'Update', now: 'Update now', version: 'Version v{v}', checking: 'Checking...', updating: 'Updating...',
    newer: 'You have v{have}, new is v{now}', newest: 'You have the newest version.', offline: 'No internet right now. Try later.', failed: 'Update did not work. Try later.' },
  settings: { title: 'Settings', soundOn: 'Sound: On', soundOff: 'Sound: Off', replay: 'Replay tutorial', layoutClassic: 'Layout: Classic', layoutCompact: 'Layout: Compact' },
  credits: { title: 'Credits', lines: ['Game: Slimetrail production', 'Music: Slimetrail production', 'Art: Slimetrail production', 'Design: Slimetrail production'],
    faith: 'Be the salt and the light, Matthew 5:13-16' },
  room: { workers: 'Workers', addWorker: 'Add worker', noFree: 'No free survivors.', close: 'Close', building: 'Being built' },

  picker: { title: 'What will this room be?', cancel: 'Cancel' },
  command: { explore: 'Explore', mission: 'Mission', easy: 'Easy', medium: 'Medium', hard: 'Hard' },
  team: { pick: 'Who goes? Pick 1 to 4.', person: 'Survivor {n}', next: 'Loadout', back: 'Back', send: 'Send', rifle: 'Rifle', noWeapon: 'No weapon' },
  roomJobs: {
    'command center': 'Runs the base.',
    'medical': 'Heals hurt survivors.',
    'power plant': 'Makes power for the base.',
    'hydroponics': 'Grows food.',
    'barracks': 'Beds where survivors sleep.',
    'new room': 'A new room. Its job comes later.',
    'entrance': 'The front door. A security team guards it.',
    'test room': 'A test room.'
  },
  modeHints: { dig: 'Tap the same square again to dig.', room: 'Tap the same spot again to build.', stairs: 'Tap the same spot again for stairs.', bad: 'Can not do that here.' }
});

