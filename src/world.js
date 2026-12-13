// Duskhollow Valley tilemap, entities, dialogue, and puzzle state

export const MAP_COLS = 36;
export const MAP_ROWS = 24;

// Legend:
// . = grass, , = dirt path, c = cobble, T = tree, w = water, = = pier
// # = stone wall, G = gate, H = house, S = sign, R = rune pad, B = extendable bridge
const RAW_MAP = [
  "TTTTTTTTTTTTTTTTTTTTTTTT############", // 0
  "T....TT.....T..........#..........##", // 1
  "T.,,..T..H..T..H..c....#....,,.....#", // 2
  "T.,,........T.....c....#...,,,,....#", // 3
  "T.,,.TTTTT..T.....c....#..,,,,,,...#", // 4
  "T.,,.....T........c....#...,,,,....#", // 5
  "T..,,,,..T...ccccc#....#....,,.....#", // 6
  "T.....,..T...c....######G###########", // 7
  "TTTT..,..T...c.........,...........,", // 8
  "T........T..Hcccccccccc,...,,,.....T", // 9
  "T..,,,.......ccccccccccc..,,R,,....T", // 10
  "T..,,,..,,,..ccccccccccc..,,,,,....T", // 11
  "T..,,,.......ccccccccccc...........T", // 12
  "T.......T....ccccccccccc....H......T", // 13
  "TTTTT.,.T....cccccSccccc...........T", // 14
  "T.....,.T.........,................T", // 15
  "T..,,,,.T..H......,......TTTTT.....T", // 16
  "T.................,..........T.....T", // 17
  "T..wwwwwwwwwwwwww===wwwwwwwwwT.....T", // 18
  "T..wwwwwwwwwwwwww===wwwwwwwwwwwwwwww", // 19
  "T..wwwwwwwwwwwwww=R=BBB=====wwwwwwww", // 20
  "T..wwwwwwwwwwwwww===wwww====wwwwwwww", // 21
  "T..wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", // 22
  "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT", // 23
];

export function createWorldState() {
  const grid = RAW_MAP.map((row) => row.split(""));

  const lanterns = [
    {
      id: "forest",
      name: "Forest Lantern",
      tx: 4,
      ty: 11,
      lit: false,
      message: "You touch the Spark Rod to the Forest Lantern. Warm amber light blooms through the pines!",
    },
    {
      id: "harbor",
      name: "Harbor Lantern",
      tx: 25,
      ty: 20,
      lit: false,
      message: "The Harbor Lantern ignites, casting golden ripples across the Sunken Pier!",
    },
    {
      id: "summit",
      name: "Summit Lantern",
      tx: 30,
      ty: 4,
      lit: false,
      message: "The Summit Lantern flares to life! From Watchtower Hill, all of Duskhollow glows.",
    },
  ];

  const hearth = {
    tx: 18,
    ty: 11,
    lit: false,
  };

  const npcs = [
    {
      id: "elder",
      name: "Elder Rowan",
      sprite: "elder",
      tx: 16,
      ty: 11,
      pitch: 360,
      getDialogue: (state) => {
        const count = state.lanterns.filter((l) => l.lit).length;
        if (count === 0) {
          return [
            "Pip! Thank goodness you're awake. The Great Hearthstone has gone cold.",
            "Take your Spark Rod and relight the three Ancient Lanterns: in Whispering Woods (West), Sunken Pier (South), and Watchtower Hill (North-East).",
          ];
        }
        if (count < 3) {
          return [
            `You've lit ${count} of 3 lanterns! Keep going, Pip—Duskhollow is counting on you.`,
          ];
        }
        if (!state.hearth.lit) {
          return [
            "All three lanterns are burning bright! Step up to the Great Hearthstone and press Space/E to reignite it!",
          ];
        }
        return ["The Solstice is saved! Well done, young Lantern Keeper."];
      },
    },
    {
      id: "milo",
      name: "Milo",
      sprite: "milo",
      tx: 7,
      ty: 13,
      pitch: 440,
      getDialogue: (state) => {
        const forestLit = state.lanterns.find((l) => l.id === "forest").lit;
        if (!forestLit) {
          return [
            "Whoa, it got dark fast! I can't see the trail back to the square.",
            "The Forest Lantern is just northwest of here—if you light it, I'll find my way home!",
          ];
        }
        return [
          "What a relief! That warm glow cuts right through the mist. See you at the Hearthstone!",
        ];
      },
    },
    {
      id: "mara",
      name: "Captain Mara",
      sprite: "mara",
      tx: 17,
      ty: 19,
      pitch: 410,
      getDialogue: (state) => {
        if (!state.bridgeOpen) {
          return [
            "The tide washed out the middle planks to the Harbor Lantern!",
            "Try stepping on that glowing rune tile right next to us—it should raise the old bridge.",
          ];
        }
        const harborLit = state.lanterns.find((l) => l.id === "harbor").lit;
        if (!harborLit) {
          return ["The bridge is up! Head across and light the Harbor Lantern, Pip."];
        }
        return ["Smooth sailing now! That beacon can be seen from across the bay."];
      },
    },
  ];

  const signs = [
    {
      tx: 18,
      ty: 14,
      text: "DUSKHOLLOW SQUARE — West: Whispering Woods | South: Sunken Pier | NE: Watchtower Hill",
    },
  ];

  // Pushable crate for Watchtower Hill gate puzzle (push onto rune at 28,10 -> opens gate at 24,7)
  // Wait: let's place crate at (26,10) and rune at (28,10), gate at (24,7)!
  const crate = {
    tx: 26,
    ty: 10,
  };

  const gateRune = { tx: 28, ty: 10 };
  const bridgeRune = { tx: 18, ty: 20 };

  const fireflies = [
    { id: 0, tx: 3, ty: 3, collected: false },
    { id: 1, tx: 9, ty: 16, collected: false },
    { id: 2, tx: 26, ty: 21, collected: false },
    { id: 3, tx: 33, ty: 11, collected: false },
    { id: 4, tx: 26, ty: 3, collected: false },
  ];

  return {
    grid,
    lanterns,
    hearth,
    npcs,
    signs,
    crate,
    gateRune,
    bridgeRune,
    fireflies,
    bridgeOpen: false,
    gateOpen: false,
  };
}

export function isSolidTile(state, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= MAP_COLS || ty >= MAP_ROWS) return true;
  const ch = state.grid[ty][tx];

  if (ch === "T" || ch === "w" || ch === "#" || ch === "H" || ch === "S") return true;
  if (ch === "G" && !state.gateOpen) return true;
  if (ch === "B" && !state.bridgeOpen) return true;

  if (state.crate.tx === tx && state.crate.ty === ty) return true;
  if (state.hearth.tx === tx && state.hearth.ty === ty) return true;
  if (state.lanterns.some((l) => l.tx === tx && l.ty === ty)) return true;
  if (state.npcs.some((n) => n.tx === tx && n.ty === ty)) return true;

  return false;
}

export function isCrateWalkable(state, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= MAP_COLS || ty >= MAP_ROWS) return false;
  const ch = state.grid[ty][tx];
  if (ch === "T" || ch === "w" || ch === "#" || ch === "H" || ch === "S" || ch === "G" || ch === "B") {
    return false;
  }
  if (state.hearth.tx === tx && state.hearth.ty === ty) return false;
  if (state.lanterns.some((l) => l.tx === tx && l.ty === ty)) return false;
  if (state.npcs.some((n) => n.tx === tx && n.ty === ty)) return false;
  return true;
}
