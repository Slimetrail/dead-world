/* 0.13.0 shipped close-up list: ONLY rooms whose art passed Graphics Team Lead review (look-3d-r1/notes/CLOSEUP-PASS.json).
   Rooms still in review are left out of the build (no art files, no close-up: the tap behaves as 0.12.0). Read by src/closeup.js and sw.js. */
self.DW_CLOSEUPS = {
 "rooms": {
  "barracks": {
   "room": "barracks",
   "frames": 16,
   "fps": 8,
   "scales": {
    "d340": {
     "w": 3207,
     "h": 1497,
     "still": "barracks/d340-still.webp",
     "loops": [
      {
       "x": 1222,
       "y": 389,
       "w": 1200,
       "h": 1108,
       "cols": 3,
       "sheet": "barracks/d340-loop.webp",
       "q": 94,
       "pad": 16
      }
     ],
     "q": 96,
     "bleed": 48,
     "inner": [
      3111,
      1401
     ]
    },
    "d263": {
     "w": 2402,
     "h": 1082,
     "still": "barracks/d263-still.webp",
     "loops": [
      {
       "x": 906,
       "y": 264,
       "w": 927,
       "h": 818,
       "cols": 4,
       "sheet": "barracks/d263-loop.webp",
       "q": 94,
       "pad": 16
      }
     ],
     "q": 96
    },
    "d175": {
     "w": 1601,
     "h": 721,
     "still": "barracks/d175-still.webp",
     "loops": [
      {
       "x": 604,
       "y": 175,
       "w": 618,
       "h": 546,
       "cols": 6,
       "sheet": "barracks/d175-loop.webp",
       "q": 80,
       "pad": 16
      }
     ],
     "q": 96
    },
    "d131": {
     "w": 1201,
     "h": 541,
     "still": "barracks/d131-still.webp",
     "loops": [
      {
       "x": 453,
       "y": 132,
       "w": 464,
       "h": 409,
       "cols": 8,
       "sheet": "barracks/d131-loop.webp",
       "q": 80,
       "pad": 16
      }
     ],
     "q": 80
    }
   }
  },
  "command center": {
   "room": "command",
   "frames": 16,
   "fps": 8,
   "scales": {
    "d340": {
     "w": 3207,
     "h": 1497,
     "still": "command/d340-still.webp",
     "loops": [
      {
       "x": 337,
       "y": 381,
       "w": 1887,
       "h": 986,
       "cols": 2,
       "sheet": "command/d340-loop0.webp",
       "q": 94,
       "pad": 16
      }
     ],
     "q": 94,
     "bleed": 48,
     "inner": [
      3111,
      1401
     ]
    },
    "d263": {
     "w": 2402,
     "h": 1082,
     "still": "command/d263-still.webp",
     "loops": [
      {
       "x": 223,
       "y": 257,
       "w": 1458,
       "h": 762,
       "cols": 2,
       "sheet": "command/d263-loop0.webp",
       "q": 95,
       "pad": 16
      }
     ],
     "q": 94
    },
    "d175": {
     "w": 1601,
     "h": 721,
     "still": "command/d175-still.webp",
     "loops": [
      {
       "x": 148,
       "y": 171,
       "w": 972,
       "h": 508,
       "cols": 4,
       "sheet": "command/d175-loop0.webp",
       "q": 96,
       "pad": 16
      }
     ],
     "q": 95
    },
    "d131": {
     "w": 1201,
     "h": 541,
     "still": "command/d131-still.webp",
     "loops": [
      {
       "x": 111,
       "y": 128,
       "w": 730,
       "h": 382,
       "cols": 5,
       "sheet": "command/d131-loop0.webp",
       "q": 95,
       "pad": 16
      }
     ],
     "q": 95
    }
   }
  }
 }
};
