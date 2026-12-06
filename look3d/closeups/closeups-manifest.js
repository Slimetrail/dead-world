/* 0.13.4 shipped close-up list (0.13.0: barracks, command center; 0.13.4: round-4 PASS rooms power plant, medical, hydroponics, entrance): ONLY rooms whose art passed Graphics Team Lead review (look-3d-r1/notes/CLOSEUP-PASS.json).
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
  },
  "power plant": {
   "room": "power",
   "frames": 16,
   "fps": 8,
   "scales": {
    "d263": {
     "w": 2402,
     "h": 1082,
     "still": "power/d263-still.webp",
     "loops": [
      {
       "x": 749,
       "y": 391,
       "w": 302,
       "h": 257,
       "cols": 12,
       "sheet": "power/d263-loop0.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 526,
       "y": 639,
       "w": 223,
       "h": 443,
       "cols": 16,
       "sheet": "power/d263-loop1.webp",
       "q": 94,
       "pad": 16
      },
      {
       "x": 1670,
       "y": 452,
       "w": 732,
       "h": 630,
       "cols": 5,
       "sheet": "power/d263-loop2.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 1067,
       "y": 558,
       "w": 136,
       "h": 156,
       "cols": 16,
       "sheet": "power/d263-loop3.webp",
       "q": 80,
       "pad": 16
      }
     ],
     "q": 96
    },
    "d175": {
     "w": 1601,
     "h": 721,
     "still": "power/d175-still.webp",
     "loops": [
      {
       "x": 499,
       "y": 261,
       "w": 202,
       "h": 171,
       "cols": 16,
       "sheet": "power/d175-loop0.webp",
       "q": 84,
       "pad": 16
      },
      {
       "x": 350,
       "y": 426,
       "w": 149,
       "h": 295,
       "cols": 16,
       "sheet": "power/d175-loop1.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 1113,
       "y": 301,
       "w": 488,
       "h": 420,
       "cols": 7,
       "sheet": "power/d175-loop2.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 711,
       "y": 372,
       "w": 91,
       "h": 105,
       "cols": 16,
       "sheet": "power/d175-loop3.webp",
       "q": 84,
       "pad": 16
      }
     ],
     "q": 96
    },
    "d131": {
     "w": 1201,
     "h": 541,
     "still": "power/d131-still.webp",
     "loops": [
      {
       "x": 374,
       "y": 196,
       "w": 152,
       "h": 128,
       "cols": 16,
       "sheet": "power/d131-loop0.webp",
       "q": 84,
       "pad": 16
      },
      {
       "x": 263,
       "y": 320,
       "w": 112,
       "h": 221,
       "cols": 16,
       "sheet": "power/d131-loop1.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 835,
       "y": 226,
       "w": 366,
       "h": 315,
       "cols": 10,
       "sheet": "power/d131-loop2.webp",
       "q": 84,
       "pad": 16
      },
      {
       "x": 533,
       "y": 263,
       "w": 85,
       "h": 94,
       "cols": 16,
       "sheet": "power/d131-loop3.webp",
       "q": 91,
       "pad": 16
      }
     ],
     "q": 96
    }
   }
  },
  "medical": {
   "states": {
    "empty": {
     "room": "medical_empty",
     "frames": 16,
     "fps": 8,
     "scales": {
      "d263": {
       "w": 2402,
       "h": 1082,
       "still": "medical_empty/d263-still.webp",
       "loops": [
        {
         "x": 1484,
         "y": 500,
         "w": 288,
         "h": 469,
         "cols": 12,
         "sheet": "medical_empty/d263-loop0.webp",
         "q": 80,
         "pad": 16
        },
        {
         "x": 625,
         "y": 86,
         "w": 396,
         "h": 52,
         "cols": 9,
         "sheet": "medical_empty/d263-loop1.webp",
         "q": 80,
         "pad": 16
        }
       ],
       "q": 92
      },
      "d175": {
       "w": 1601,
       "h": 721,
       "still": "medical_empty/d175-still.webp",
       "loops": [
        {
         "x": 989,
         "y": 333,
         "w": 193,
         "h": 313,
         "cols": 16,
         "sheet": "medical_empty/d175-loop0.webp",
         "q": 80,
         "pad": 16
        },
        {
         "x": 416,
         "y": 57,
         "w": 265,
         "h": 35,
         "cols": 13,
         "sheet": "medical_empty/d175-loop1.webp",
         "q": 80,
         "pad": 16
        }
       ],
       "q": 80
      },
      "d131": {
       "w": 1201,
       "h": 541,
       "still": "medical_empty/d131-still.webp",
       "loops": [
        {
         "x": 742,
         "y": 250,
         "w": 144,
         "h": 235,
         "cols": 16,
         "sheet": "medical_empty/d131-loop0.webp",
         "q": 80,
         "pad": 16
        },
        {
         "x": 312,
         "y": 43,
         "w": 199,
         "h": 26,
         "cols": 16,
         "sheet": "medical_empty/d131-loop1.webp",
         "q": 80,
         "pad": 16
        }
       ],
       "q": 80
      }
     }
    },
    "occupied": {
     "room": "medical_occupied",
     "frames": 16,
     "fps": 8,
     "scales": {
      "d263": {
       "w": 2402,
       "h": 1082,
       "still": "medical_occupied/d263-still.webp",
       "loops": [
        {
         "x": 0,
         "y": 419,
         "w": 800,
         "h": 663,
         "cols": 4,
         "sheet": "medical_occupied/d263-loop0.webp",
         "q": 95,
         "pad": 16
        },
        {
         "x": 625,
         "y": 86,
         "w": 396,
         "h": 52,
         "cols": 9,
         "sheet": "medical_occupied/d263-loop1.webp",
         "q": 80,
         "pad": 16
        }
       ],
       "q": 92
      },
      "d175": {
       "w": 1601,
       "h": 721,
       "still": "medical_occupied/d175-still.webp",
       "loops": [
        {
         "x": 0,
         "y": 279,
         "w": 533,
         "h": 442,
         "cols": 7,
         "sheet": "medical_occupied/d175-loop0.webp",
         "q": 98,
         "pad": 16
        },
        {
         "x": 416,
         "y": 57,
         "w": 265,
         "h": 35,
         "cols": 13,
         "sheet": "medical_occupied/d175-loop1.webp",
         "q": 80,
         "pad": 16
        }
       ],
       "q": 88
      },
      "d131": {
       "w": 1201,
       "h": 541,
       "still": "medical_occupied/d131-still.webp",
       "loops": [
        {
         "x": 0,
         "y": 209,
         "w": 400,
         "h": 332,
         "cols": 9,
         "sheet": "medical_occupied/d131-loop0.webp",
         "q": 88,
         "pad": 16
        },
        {
         "x": 312,
         "y": 43,
         "w": 199,
         "h": 26,
         "cols": 16,
         "sheet": "medical_occupied/d131-loop1.webp",
         "q": 80,
         "pad": 16
        }
       ],
       "q": 80
      }
     }
    }
   }
  },
  "hydroponics": {
   "room": "hydroponics",
   "frames": 16,
   "fps": 8,
   "scales": {
    "d263": {
     "w": 2402,
     "h": 1082,
     "still": "hydroponics/d263-still.webp",
     "loops": [
      {
       "x": 797,
       "y": 224,
       "w": 296,
       "h": 64,
       "cols": 12,
       "sheet": "hydroponics/d263-loop0a.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 781,
       "y": 288,
       "w": 784,
       "h": 432,
       "cols": 5,
       "sheet": "hydroponics/d263-loop0b.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 629,
       "y": 384,
       "w": 152,
       "h": 480,
       "cols": 16,
       "sheet": "hydroponics/d263-loop0c.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 909,
       "y": 720,
       "w": 616,
       "h": 224,
       "cols": 6,
       "sheet": "hydroponics/d263-loop0d.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 1485,
       "y": 1000,
       "w": 88,
       "h": 82,
       "cols": 16,
       "sheet": "hydroponics/d263-loop0e.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 733,
       "y": 1064,
       "w": 40,
       "h": 18,
       "cols": 16,
       "sheet": "hydroponics/d263-loop0f.webp",
       "q": 96,
       "pad": 16
      }
     ],
     "q": 80
    },
    "d175": {
     "w": 1601,
     "h": 721,
     "still": "hydroponics/d175-still.webp",
     "loops": [
      {
       "x": 500,
       "y": 149,
       "w": 264,
       "h": 88,
       "cols": 13,
       "sheet": "hydroponics/d175-loop0a.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 460,
       "y": 237,
       "w": 592,
       "h": 80,
       "cols": 6,
       "sheet": "hydroponics/d175-loop0b.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 516,
       "y": 317,
       "w": 472,
       "h": 64,
       "cols": 8,
       "sheet": "hydroponics/d175-loop0c.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 556,
       "y": 381,
       "w": 456,
       "h": 144,
       "cols": 8,
       "sheet": "hydroponics/d175-loop0d.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 756,
       "y": 525,
       "w": 192,
       "h": 136,
       "cols": 16,
       "sheet": "hydroponics/d175-loop0e.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 620,
       "y": 557,
       "w": 64,
       "h": 96,
       "cols": 16,
       "sheet": "hydroponics/d175-loop0f.webp",
       "q": 80,
       "pad": 16
      }
     ],
     "q": 80
    },
    "d131": {
     "w": 1201,
     "h": 541,
     "still": "hydroponics/d131-still.webp",
     "loops": [
      {
       "x": 338,
       "y": 112,
       "w": 472,
       "h": 128,
       "cols": 8,
       "sheet": "hydroponics/d131-loop0a.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 346,
       "y": 240,
       "w": 416,
       "h": 120,
       "cols": 9,
       "sheet": "hydroponics/d131-loop0b.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 522,
       "y": 360,
       "w": 200,
       "h": 64,
       "cols": 16,
       "sheet": "hydroponics/d131-loop0c.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 442,
       "y": 408,
       "w": 72,
       "h": 120,
       "cols": 16,
       "sheet": "hydroponics/d131-loop0d.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 578,
       "y": 424,
       "w": 184,
       "h": 56,
       "cols": 16,
       "sheet": "hydroponics/d131-loop0e.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 706,
       "y": 520,
       "w": 48,
       "h": 21,
       "cols": 16,
       "sheet": "hydroponics/d131-loop0f.webp",
       "q": 80,
       "pad": 16
      }
     ],
     "q": 80
    }
   }
  },
  "entrance": {
   "room": "entrance",
   "frames": 16,
   "fps": 8,
   "scales": {
    "d263": {
     "w": 2402,
     "h": 1082,
     "still": "entrance/d263-still.webp",
     "loops": [
      {
       "x": 870,
       "y": 380,
       "w": 853,
       "h": 702,
       "cols": 4,
       "sheet": "entrance/d263-loop0.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 1842,
       "y": 386,
       "w": 162,
       "h": 210,
       "cols": 16,
       "sheet": "entrance/d263-loop1.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 1057,
       "y": 117,
       "w": 360,
       "h": 237,
       "cols": 10,
       "sheet": "entrance/d263-loop2.webp",
       "q": 80,
       "pad": 16
      }
     ],
     "q": 80
    },
    "d175": {
     "w": 1601,
     "h": 721,
     "still": "entrance/d175-still.webp",
     "loops": [
      {
       "x": 580,
       "y": 253,
       "w": 568,
       "h": 468,
       "cols": 6,
       "sheet": "entrance/d175-loop0.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 1227,
       "y": 257,
       "w": 109,
       "h": 140,
       "cols": 16,
       "sheet": "entrance/d175-loop1.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 705,
       "y": 78,
       "w": 239,
       "h": 158,
       "cols": 15,
       "sheet": "entrance/d175-loop2.webp",
       "q": 88,
       "pad": 16
      }
     ],
     "q": 80
    },
    "d131": {
     "w": 1201,
     "h": 541,
     "still": "entrance/d131-still.webp",
     "loops": [
      {
       "x": 435,
       "y": 190,
       "w": 427,
       "h": 351,
       "cols": 8,
       "sheet": "entrance/d131-loop0.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 921,
       "y": 193,
       "w": 81,
       "h": 105,
       "cols": 16,
       "sheet": "entrance/d131-loop1.webp",
       "q": 80,
       "pad": 16
      },
      {
       "x": 528,
       "y": 58,
       "w": 181,
       "h": 119,
       "cols": 16,
       "sheet": "entrance/d131-loop2.webp",
       "q": 80,
       "pad": 16
      }
     ],
     "q": 80
    }
   }
  }
 }
};
