// Percent coordinates measured from the upper-left corner of each painting.
// Each line follows one continuous, visible surface from end to end. Keep an
// intermediate point wherever the edge of a branch, leaf or rock changes slope.
export const habitatSurfaces = {
  terrarium: [
    [
      [23, 37],
      [34, 36],
      [50, 38],
      [65, 38],
      [77, 41],
      [81, 48],
      [83, 54],
      [85, 65],
      [81, 74],
      [75, 77],
      [70, 83],
      [54, 87],
      [37, 85],
    ],
    [
      [20, 82],
      [35, 85],
      [48, 86],
      [60, 86],
      [80, 83],
    ],
    [
      [25, 30],
      [32, 30],
      [29, 38],
      [26, 45],
      [26, 57],
      [25, 70],
    ],
    [
      [68, 64],
      [75, 62],
      [78, 67],
      [79, 73],
      [72, 75],
    ],
  ],
  "habitat-mantises": [
    [
      [21, 24],
      [30, 30],
      [44, 31],
      [55, 36],
      [63, 39],
    ],
    [
      [24, 84],
      [38, 85],
      [49, 88],
      [66, 88],
      [81, 82],
    ],
    [
      [63, 39],
      [72, 38],
      [79, 35],
      [86, 28],
    ],
    [
      [54, 63],
      [65, 55],
      [70, 51],
      [78, 43],
    ],
  ],
  "habitat-butterflies": [
    [
      [17, 22],
      [29, 19],
      [40, 21],
      [53, 23],
    ],
    [
      [21, 73],
      [39, 70],
      [57, 71],
      [78, 75],
    ],
    [
      [66, 59],
      [75, 56],
      [83, 52],
      [91, 46],
    ],
    [
      [19, 56],
      [25, 49],
      [29, 43],
      [34, 34],
    ],
  ],
  "habitat-dragonflies": [
    [
      [14, 39],
      [23, 40],
      [31, 43],
    ],
    [
      [20, 86],
      [33, 88],
      [48, 91],
      [63, 90],
      [81, 86],
    ],
    [
      [73, 31],
      [82, 28],
      [91, 26],
    ],
    [
      [66, 55],
      [75, 52],
      [82, 47],
      [90, 46],
    ],
  ],
  "habitat-ladybugs": [
    [
      [14, 30],
      [23, 34],
      [33, 41],
      [41, 46],
    ],
    [
      [18, 65],
      [31, 66],
      [43, 65],
      [61, 66],
      [79, 70],
    ],
    [
      [74, 38],
      [80, 33],
      [85, 31],
      [90, 33],
    ],
    [
      [56, 56],
      [63, 50],
      [70, 47],
      [75, 50],
    ],
  ],
};

// The aquarium's foreground gravel, sand path, and the stone arch are
// different depths, even though they share the same two-dimensional image.
export const aquariumSurfaces = [
  [
    [12, 90],
    [29, 93],
    [46, 94],
    [64, 94],
    [85, 92],
  ],
  [
    [23, 85],
    [35, 83],
    [47, 81],
    [62, 82],
    [76, 87],
  ],
  [
    [66, 76],
    [74, 74],
    [81, 73],
    [88, 76],
  ],
  [
    [15, 67],
    [23, 70],
    [32, 75],
    [39, 78],
  ],
];

// Repaint just these foreground silhouettes over the paths behind them. Both
// layers use the same painting, so no extra images are loaded or generated.
export const habitatForegrounds = {
  terrarium: {
    depth: 85,
    outline: [
      [2, 94],
      [2, 77],
      [7, 73],
      [10, 75],
      [13, 72],
      [17, 76],
      [18, 81],
      [22, 82],
      [24, 87],
      [22, 94],
    ],
  },
  "habitat-mantises": {
    depth: 84,
    outline: [
      [2, 92],
      [2, 71],
      [5, 72],
      [10, 69],
      [11, 72],
      [14, 74],
      [18, 75],
      [20, 82],
      [24, 84],
      [25, 92],
    ],
  },
  "habitat-butterflies": {
    depth: 86,
    outline: [
      [2, 93],
      [2, 61],
      [8, 64],
      [13, 65],
      [15, 69],
      [17, 72],
      [18, 76],
      [22, 77],
      [24, 83],
      [23, 91],
      [15, 93],
    ],
  },
  "habitat-dragonflies": {
    depth: 87,
    outline: [
      [2, 94],
      [2, 77],
      [8, 78],
      [11, 75],
      [15, 79],
      [18, 81],
      [20, 86],
      [27, 87],
      [29, 94],
    ],
  },
  "habitat-ladybugs": {
    depth: 84,
    outline: [
      [2, 95],
      [2, 73],
      [8, 72],
      [12, 73],
      [16, 78],
      [21, 77],
      [25, 81],
      [31, 83],
      [37, 90],
      [36, 95],
    ],
  },
  aquarium: {
    depth: 73,
    outline: [
      [78, 69],
      [79, 62],
      [81, 56],
      [84, 53],
      [88, 50],
      [92, 51],
      [97, 54],
      [99, 61],
      [99, 79],
      [95, 77],
      [93, 69],
      [93, 60],
      [90, 57],
      [87, 58],
      [86, 62],
      [86, 70],
    ],
  },
};
