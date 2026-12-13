// Duskhollow Valley (72x42) tilemap, sequential story missions, entities, and puzzles

export const MAP_COLS = 72;
export const MAP_ROWS = 42;

// Legend:
// . = grass, , = dirt path, c = cobble, T = tree, w = water, = = pier
// # = stone wall, H = house, S = sign, R = rune pad, B = extendable bridge
// 1 = Cavern Vault Gate, 2 = Watchtower Seal Gate, 3 = Summit Gate
const RAW_MAP = [
  "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT##########################", // 0
  "T....TT.....T..........T......T......T.......#.........................#", // 1
  "T.,,..T..H..T..H.......T.,,...T..H...T.......#.....,,,,.......,,,,.....#", // 2
  "T.,,........T..........T.,,..........T.......#....,,,,,,.....,,,,,,....#", // 3
  "T.,,.TTTTT..T....,,,...T.,,..TTTTT...T.......#...,,,..,,,...,,,..,,,...#", // 4
  "T.,,.....T.......,,,...T.,,......T...........#...,,,..,,,...,,,..,,,...#", // 5
  "T..,,,,..T..TTT..,,,...T...,,,,..T...TTT.....#....,,,,,,.....,,,,,,....#", // 6
  "T.....,..T..T..........T......,..T...........#.....,,,,.......,,,,.....#", // 7
  "TTTT..,..T..T...,,,,...TTTTT..,..T...,,,,....######3####################", // 8
  "T..,,,...T......,,,,...T......,..T...,,,,....#.........................#", // 9
  "T..,,,...T..TTTTT......T..,,,,...T...........#....,,,R,,.......,,,,....#", // 10
  "T..,,,..........T......T..,,,,...T....H......#....,,,,,,.......,,,,....#", // 11
  "T.......TTTTT...T......T.........T...........#.....,,,,.........,,.....#", // 12
  "TTTTT.......T...T..H...T...H.....T...........#.........................#", // 13
  "T...,,,,,...T..........T.........T...........###########2###############", // 14
  "T..,,,,,,...T....ccccccccccccc...T.....................,...............T", // 15
  "T...,,,,,........ccccccccccccccccc........H............,.......H.......T", // 16
  "T.......T....,,,,ccccccccccccccccc.....................,...............T", // 17
  "T..H....T...,,,,,ccccccccccccccccc...,,,,,.............,...............T", // 18
  "T.......T..,,,,,,ccccccccccccccccc..,,,,,,,,,,,,,,,,,,,,...............T", // 19
  "T..,,,,,,..,,,,,,ccccccccccccccccc.....................##,,#############", // 20
  "T..,,,,,,........ccccccccccccccccc.......H.............#...............#", // 21
  "T.......T........ccccccccccccccccc.....................#...,,,,........#", // 22
  "T..TTT..T....,,,,ccccccccccccccccc.....................#..,,,,,,.......#", // 23
  "T....T..T........cccccccSccccccccc.....................#..,,,..,,,.....#", // 24
  "T....T..T...............,,.............................#..,,,..,,,R....#", // 25
  "T..,,,..T...H...........,,.............................#..,,,..,,,.....#", // 26
  "T..,,,..................,,.............................#...,,,,,,......#", // 27
  "T.......TTTTT...........,,..............TTTTT..........#....,,,,.......#", // 28
  "T..H........T...........,,..................T..........#########1#######", // 29
  "T...........T...........,,..................T..........#...............#", // 30
  "T..wwwwwwwwwwwwwwwwwwww====wwwwwwwwwwwwwwwwwT..........#.....,,,,,.....#", // 31
  "T..wwwwwwwwwwwwwwwwwwww====wwwwwwwwwwwwwwwwwwwwwwww....#....,,,,,,,....#", // 32
  "T..wwwwwwwwwwwwwwwwwwww====wwwwwwwwwwwwwwwwwwwwwwww....#....,,,,,,,....#", // 33
  "T..wwwwwwwwwwwwwwwwwwww====wwwwwwwwwwwwwwwwwwwwwwww....#.....,,,,,.....#", // 34
  "T..wwwwwwwwwwwwwwwwwwww==R=BBBB======wwwwwwwwwwwwww....#...............#", // 35
  "T..wwwwwwwwwwwwwwwwwwww====wwww======wwwwwwwwwwwwww....#################", // 36
  "T..wwwwwwwwwwwwwwwwwwww====wwwwwwwwwwwwwwwwwwwwwwww....................T", // 37
  "T..wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww....................T", // 38
  "T..wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww....................T", // 39
  "T..wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww....................T", // 40
  "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT", // 41
];

export const MISSIONS = [
  {
    id: "talk_elder",
    title: "1/6: Speak with Elder Rowan in Duskhollow Square",
  },
  {
    id: "forest_lantern",
    title: "2/6: Head West to Whispering Woods & light the Forest Lantern",
  },
  {
    id: "harbor_lantern",
    title: "3/6: Travel South to Sunken Pier & light the Harbor Lantern",
  },
  {
    id: "ember_shard",
    title: "4/6: Explore Crystal Cavern (East) & claim the Ember Shard",
  },
  {
    id: "summit_lantern",
    title: "5/6: Ascend Watchtower Hill (NE) & light the Summit Lantern",
  },
  {
    id: "reignite_hearth",
    title: "6/6: Return to Duskhollow Square & reignite the Hearthstone",
  },
];

export function createWorldState() {
  const grid = RAW_MAP.map((row) => row.split(""));

  const lanterns = [
    {
      id: "forest",
      name: "Forest Lantern",
      tx: 6,
      ty: 10,
      requiredMission: 1,
      lit: false,
      message: "You touch the Spark Rod to the Forest Lantern. Warm amber light blooms through Whispering Woods!",
    },
    {
      id: "harbor",
      name: "Harbor Lantern",
      tx: 35,
      ty: 35,
      requiredMission: 2,
      lit: false,
      message: "The Harbor Lantern ignites, casting golden ripples across Sunken Pier!",
    },
    {
      id: "summit",
      name: "Summit Lantern",
      tx: 64,
      ty: 5,
      requiredMission: 4,
      lit: false,
      message: "The Summit Lantern flares to life! From Watchtower Hill, all of Duskhollow glows.",
    },
  ];

  const hearth = {
    tx: 35,
    ty: 19,
    lit: false,
  };

  const shard = {
    tx: 63,
    ty: 33,
    collected: false,
  };

  const npcs = [
    {
      id: "elder",
      name: "Elder Rowan",
      sprite: "elder",
      tx: 33,
      ty: 19,
      pitch: 360,
      getDialogue: (state) => {
        if (state.missionIndex === 0) {
          return [
            "Pip! Thank goodness you're here. The Great Hearthstone has gone cold before the Solstice.",
            "Take your Spark Rod. First, head West into Whispering Woods and relight the Forest Lantern!",
          ];
        }
        if (state.missionIndex === 1) {
          return ["Head West into Whispering Woods to relight the Forest Lantern. Milo was last seen near the trail!"];
        }
        if (state.missionIndex === 2) {
          return ["The woods are glowing! Next, travel South to Sunken Pier and light the Harbor Lantern."];
        }
        if (state.missionIndex === 3) {
          return ["Watchtower Hill's ancient seal is locked. Venture East into Crystal Cavern to recover the Ember Shard!"];
        }
        if (state.missionIndex === 4) {
          return ["You have the Ember Shard! Climb North-East to Watchtower Hill and light the Summit Lantern."];
        }
        if (!state.hearth.lit) {
          return ["All three Ancient Lanterns burn bright! Step up to the Great Hearthstone and reignite it!"];
        }
        return ["The Solstice is saved! Well done, young Lantern Keeper."];
      },
    },
    {
      id: "milo",
      name: "Milo",
      sprite: "milo",
      tx: 16,
      ty: 20,
      pitch: 440,
      getDialogue: (state) => {
        const forestLit = state.lanterns.find((l) => l.id === "forest").lit;
        if (!forestLit) {
          return [
            "Whoa, the mist rolled in fast! I lost sight of the road back to Duskhollow.",
            "The Forest Lantern is tucked in the northwest clearing—if you light it, the whole woods will clear up!",
          ];
        }
        return ["What a relief! That warm glow cuts right through the mist. See you at the Square!"];
      },
    },
    {
      id: "mara",
      name: "Captain Mara",
      sprite: "mara",
      tx: 23,
      ty: 33,
      pitch: 410,
      getDialogue: (state) => {
        if (state.missionIndex < 2) {
          return ["The tide's rough tonight, Pip. Check in with Elder Rowan and the woods first before heading out to the pier."];
        }
        if (!state.bridgeOpen) {
          return [
            "The tide washed out the planks to the Harbor Lantern!",
            "Step on that glowing rune pad just south of here—it will raise the sunken bridge.",
          ];
        }
        const harborLit = state.lanterns.find((l) => l.id === "harbor").lit;
        if (!harborLit) {
          return ["The bridge is up! Head across the planks and light the Harbor Lantern."];
        }
        return ["Smooth sailing now! Next, Bram over in Crystal Cavern (East) might know how to unseal Watchtower Hill."];
      },
    },
    {
      id: "bram",
      name: "Bram the Miner",
      sprite: "bram",
      tx: 56,
      ty: 22,
      pitch: 340,
      getDialogue: (state) => {
        if (state.missionIndex < 3) {
          return ["Careful in these tunnels, kid! Come back once the Forest and Harbor lanterns are lit."];
        }
        if (!state.cavernGateOpen) {
          return [
            "Looking for the Ember Shard? It's locked inside the southern vault!",
            "Push that heavy mining crate onto the glowing rune pad to the east to unseal the vault gate.",
          ];
        }
        if (!state.shard.collected) {
          return ["The vault gate is open! Head south through the gate and grab the Ember Shard."];
        }
        return ["That Ember Shard will melt the seal on Watchtower Hill to the north. Good luck, Pip!"];
      },
    },
    {
      id: "lyra",
      name: "Lyra the Stargazer",
      sprite: "lyra",
      tx: 56,
      ty: 11,
      pitch: 480,
      getDialogue: (state) => {
        if (!state.summitGateOpen) {
          return [
            "You made it past the outer seal! Just one more hurdle to the Summit Lantern.",
            "Push the stone crate beside the path onto the rune pad to open the upper Watchtower gate.",
          ];
        }
        const summitLit = state.lanterns.find((l) => l.id === "summit").lit;
        if (!summitLit) {
          return ["The upper gate is open! Climb up to the ridge and light the Summit Lantern."];
        }
        return ["Look at that starlight! Head back to Duskhollow Square and reignite the Great Hearthstone!"];
      },
    },
  ];

  const signs = [
    {
      tx: 24,
      ty: 24,
      text: "DUSKHOLLOW SQUARE — West: Whispering Woods | South: Sunken Pier | East: Crystal Cavern | NE: Watchtower Hill",
    },
  ];

  const crates = [
    {
      id: "cavern",
      tx: 59,
      ty: 25,
    },
    {
      id: "summit",
      tx: 55,
      ty: 10,
    },
  ];

  const runes = {
    bridge: { tx: 25, ty: 35 },
    cavern: { tx: 66, ty: 25 },
    summit: { tx: 52, ty: 10 },
  };

  const fireflies = [
    { id: 0, tx: 4, ty: 4, collected: false },
    { id: 1, tx: 18, ty: 4, collected: false },
    { id: 2, tx: 5, ty: 26, collected: false },
    { id: 3, tx: 38, ty: 12, collected: false },
    { id: 4, tx: 33, ty: 36, collected: false },
    { id: 5, tx: 46, ty: 16, collected: false },
    { id: 6, tx: 68, ty: 22, collected: false },
    { id: 7, tx: 66, ty: 34, collected: false },
    { id: 8, tx: 48, ty: 3, collected: false },
    { id: 9, tx: 68, ty: 3, collected: false },
  ];

  return {
    grid,
    missionIndex: 0,
    lanterns,
    hearth,
    shard,
    npcs,
    signs,
    crates,
    runes,
    fireflies,
    bridgeOpen: false,
    cavernGateOpen: false,
    watchtowerSealOpen: false,
    summitGateOpen: false,
  };
}

export function isSolidTile(state, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= MAP_COLS || ty >= MAP_ROWS) return true;
  const ch = state.grid[ty][tx];

  if (ch === "T" || ch === "w" || ch === "#" || ch === "H" || ch === "S") return true;
  if (ch === "1" && !state.cavernGateOpen) return true;
  if (ch === "2" && !state.watchtowerSealOpen) return true;
  if (ch === "3" && !state.summitGateOpen) return true;
  if (ch === "B" && !state.bridgeOpen) return true;

  if (state.crates.some((c) => c.tx === tx && c.ty === ty)) return true;
  if (state.hearth.tx === tx && state.hearth.ty === ty) return true;
  if (!state.shard.collected && state.shard.tx === tx && state.shard.ty === ty) return true;
  if (state.lanterns.some((l) => l.tx === tx && l.ty === ty)) return true;
  if (state.npcs.some((n) => n.tx === tx && n.ty === ty)) return true;

  return false;
}

export function isCrateWalkable(state, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= MAP_COLS || ty >= MAP_ROWS) return false;
  const ch = state.grid[ty][tx];
  if (
    ch === "T" ||
    ch === "w" ||
    ch === "#" ||
    ch === "H" ||
    ch === "S" ||
    ch === "1" ||
    ch === "2" ||
    ch === "3" ||
    ch === "B"
  ) {
    return false;
  }
  if (state.crates.some((c) => c.tx === tx && c.ty === ty)) return false;
  if (state.hearth.tx === tx && state.hearth.ty === ty) return false;
  if (!state.shard.collected && state.shard.tx === tx && state.shard.ty === ty) return false;
  if (state.lanterns.some((l) => l.tx === tx && l.ty === ty)) return false;
  if (state.npcs.some((n) => n.tx === tx && n.ty === ty)) return false;
  return true;
}
