(function (root, v) { if (typeof module === 'object' && module.exports) module.exports = v; else root.DWLines = v; })(typeof self !== 'undefined' ? self : this, {
  tutorial: [
    { id: 'room',   text: 'Tap a room to see what it does.' },
    { id: 'assign', text: 'Tap Add worker. A survivor goes to work here.' },
    { id: 'dig',    text: 'Open the menu, tap Dig, then tap the dirt twice.' },
    { id: 'build',  text: 'Open the menu, tap Room, then tap an empty spot twice.' },
    { id: 'wave',   text: 'This sign means zombies are coming. Get ready!' }
  ],
  tutorialButtons: { skip: 'Skip', gotIt: 'Got it', done: 'You are ready. Have fun!' },
  waveSign: 'ZOMBIES COMING',
  hud: { fit: 'Fit', turnPhone: 'Turn your phone sideways to play.' },
  menu: { oldSave: 'Old save from 0.8 can\'t continue. Start a new game.'  , title: 'DEAD WORLD', cont: 'Continue', newGame: 'New game', settings: 'Settings', credits: 'Credits', back: 'Back',
    replaceSave: 'This starts over. Tap New game again to be sure.' },
  update: { item: 'Update', now: 'Update now', version: 'Version v{v}', checking: 'Checking...', updating: 'Updating...',
    newer: 'You have v{have}, new is v{now}', newest: 'You have the newest version.', offline: 'No internet right now. Try later.', failed: 'Update did not work. Try later.' },
  settings: { title: 'Settings', soundOn: 'Sound: On', soundOff: 'Sound: Off', replay: 'Replay tutorial', layoutClassic: 'Layout: Classic', layoutCompact: 'Layout: Compact' },
  credits: { counter: 'Menu in', columnsFrom: 8  , title: 'Credits', lines: ['Game: Slimetrail production', 'Music: Slimetrail production', 'Art: Slimetrail production', 'Design: Slimetrail production'],
    faith: 'Be the salt and the light, Matthew 5:13-16' },
  room: { workers: 'Workers', addWorker: 'Add worker', noFree: 'No free survivors.', close: 'Close', building: 'Being built' },

  picker: { title: 'What will this room be?', cancel: 'Cancel', none: 'Nothing new yet. More rooms open as the base grows.' },
  command: { explore: 'Explore', mission: 'Mission', easy: 'Easy', medium: 'Medium', hard: 'Hard' },
  team: { pick: 'Who goes? Pick 1 to 4.', person: 'Survivor {n}', next: 'Loadout', back: 'Back', send: 'Send', rifle: 'Rifle', noWeapon: 'No weapon' },

  gameMenu: { build: 'Build', close: 'Close' },
  roomBuild: { room: 'Build room', stairs: 'Stairs' },
  panel: { workersNow: 'On this shift: {n}', shift: 'Shift {n}', shiftNow: 'now', nobody: 'nobody', power: 'Power draw: {n}', noPower: 'No power', made: 'Power made now: {n}', staffedNoPower: 'Staffed, no power', grime: 'Grime: {s}', grimeStates: { clean: 'clean', worn: 'worn', filthy: 'filthy' },
    foodDays: 'Food left: {n} days', tired: 'tired {n}', passedOut: 'passed out', add: 'Add', remove: 'Remove', upgrade: 'Upgrade', upgradeBusy: 'Being built', destroy: 'Destroy', destroySure: 'Destroy: tap again (nothing comes back)', shutOff: 'Shut off', turnOn: 'Turn on', refused: 'Not now.' },
  power: { line: 'Power: {made} made / {used} used ({net})' },
  offer: { title: 'This spot', dig: 'Dig', room: 'Room', stairs: 'Stairs', clearFree: 'Clear debris (free)', cleanStarter: 'Clean up: +{gain} materials ({days} days)', cleaning: 'Being cleaned: {days} days left', needClear: 'Clear the debris first' },
  pickWorker: { title: 'Who works shift {n}?', none: 'Nobody is free', cancel: 'Cancel' },
  loadout: { title: 'MISSION LOADOUT', soldiers: 'Soldiers', rifleSlot: 'Rifle', sidearmSlot: 'Sidearm (handgun or baton)', rifle: 'Rifle', handgun: 'Handgun', baton: 'Baton', empty: 'Empty', take: 'Take off', stock: 'Armory: {rifle} rifles, {handgun} handguns, {baton} batons free', none: 'none left', close: 'Close' },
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

