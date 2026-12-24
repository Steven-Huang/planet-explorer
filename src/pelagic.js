// Axial sections and hydrofoils in rest space. X points aft. The travelling
// spine wave in animals.js also deforms the fins, gills and tail.
import * as T from 'three'
import { mesh, group, ball, V, tau, clamp } from './util'
import { profile, noise, ease, bell } from './dromedary-coat'

const studies = {
  3: {
    // bottlenose dolphin
    sections: [
      [-1.534, -0.064, -0.066, 0.001],
      [-1.519, -0.026, -0.106, 0.05],
      [-1.478, -0.006, -0.129, 0.077],
      [-1.325, 0.008, -0.149, 0.113],
      [-1.261, 0.043, -0.165, 0.132],
      [-1.202, 0.152, -0.181, 0.165],
      [-1.101, 0.233, -0.204, 0.201],
      [-0.92, 0.288, -0.239, 0.246],
      [-0.57, 0.333, -0.278, 0.284],
      [-0.22, 0.342, -0.284, 0.301],
      [0.147, 0.297, -0.248, 0.242],
      [0.55, 0.197, -0.165, 0.139],
      [0.925, 0.113, -0.104, 0.068],
      [1.23, 0.052, -0.062, 0.057],
      [1.358, 0.027, -0.033, 0.068],
      [1.433, 0, -0.001, 0.002],
    ],
    eye: [-1.006, -0.045, 0.022],
    mouth: [
      [-1.534, -0.065],
      [-1.445, -0.074],
      [-1.263, -0.092],
      [-1.138, -0.054],
      [-1.092, -0.052],
    ],
    dorsal: [
      [0.24, -0.19, 0.438, 0.074],
      [0.339, -0.08, 0.333, 0.045],
      [0.46, 0.039, 0.255, 0.033],
      [0.559, 0.159, 0.271, 0.018],
      [0.619, 0.284, 0.291, 0.002],
    ],
    flipper: [
      [0, -0.68, -0.372, 0.046],
      [0.15, -0.635, -0.363, 0.048],
      [0.44, -0.482, -0.267, 0.036],
      [0.76, -0.324, -0.19, 0.019],
      [1, -0.126, -0.12, 0.001],
    ],
    tail: [
      [0, 1.083, 1.423, 0.048],
      [0.12, 1.123, 1.498, 0.042],
      [0.292, 1.228, 1.484, 0.03],
      [0.45, 1.374, 1.536, 0.012],
      [0.535, 1.564, 1.572, 0.001],
    ],
    fin: [0.2, -0.127, 0.477, 0.334],
    dark: 0x415461,
    light: 0xe4e1da,
  },
  8: {
    // orca
    sections: [
      [-1.571, 0.005, 0.004, 0.001],
      [-1.549, 0.074, -0.078, 0.123],
      [-1.456, 0.147, -0.161, 0.205],
      [-1.26, 0.28, -0.241, 0.274],
      [-0.988, 0.367, -0.299, 0.332],
      [-0.56, 0.409, -0.332, 0.355],
      [-0.118, 0.41, -0.349, 0.361],
      [0.295, 0.328, -0.268, 0.281],
      [0.751, 0.197, -0.148, 0.139],
      [1.079, 0.105, -0.096, 0.074],
      [1.314, 0.045, -0.058, 0.064],
      [1.417, 0, -0.001, 0.003],
    ],
    eye: [-1.146, -0.024, 0.018],
    mouth: [
      [-1.571, 0],
      [-1.507, -0.032],
      [-1.339, -0.086],
      [-1.166, -0.084],
      [-1.09, -0.102],
    ],
    dorsal: [
      [0.288, -0.374, 0.408, 0.103],
      [0.397, -0.266, 0.318, 0.073],
      [0.528, -0.155, 0.24, 0.058],
      [0.824, 0.003, 0.194, 0.031],
      [1.016, 0.116, 0.185, 0.017],
      [1.056, 0.171, 0.176, 0.001],
    ],
    flipper: [
      [0, -0.854, -0.337, 0.066],
      [0.226, -0.831, -0.222, 0.079],
      [0.59, -0.701, -0.116, 0.061],
      [0.84, -0.541, -0.122, 0.032],
      [0.979, -0.344, -0.199, 0.012],
      [1, -0.274, -0.268, 0.001],
    ],
    tail: [
      [0, 1.011, 1.396, 0.052],
      [0.145, 1.102, 1.517, 0.045],
      [0.387, 1.254, 1.519, 0.024],
      [0.516, 1.403, 1.544, 0.016],
      [0.614, 1.596, 1.602, 0.001],
    ],
    fin: [0.218, -0.184, 0.59, 0.437],
    dark: 0x111621,
    light: 0xfff9ee,
  },
  9: {
    // whale shark
    sections: [
      [-1.61, 0.019, 0.018, 0.002],
      [-1.597, 0.064, -0.034, 0.21],
      [-1.542, 0.114, -0.104, 0.338],
      [-1.414, 0.179, -0.154, 0.405],
      [-1.18, 0.241, -0.207, 0.441],
      [-0.829, 0.292, -0.253, 0.426],
      [-0.378, 0.317, -0.278, 0.356],
      [0.132, 0.295, -0.228, 0.273],
      [0.58, 0.211, -0.151, 0.17],
      [1.082, 0.088, -0.073, 0.077],
      [1.258, 0.057, -0.051, 0.06],
      [1.385, 0.001, -0.002, 0.001],
    ],
    eye: [-1.362, 0.016, 0.023],
    mouth: [
      [-1.61, 0.011],
      [-1.547, -0.021],
      [-1.482, -0.066],
      [-1.431, -0.082],
    ],
    dorsal: [
      [0.207, -0.075, 0.611, 0.088],
      [0.275, 0.021, 0.533, 0.073],
      [0.46, 0.183, 0.461, 0.045],
      [0.618, 0.356, 0.447, 0.025],
      [0.647, 0.401, 0.413, 0.001],
    ],
    flipper: [
      [0, -0.691, -0.215, 0.055],
      [0.23, -0.612, -0.2, 0.056],
      [0.57, -0.44, -0.138, 0.038],
      [0.841, -0.221, -0.072, 0.021],
      [1, 0.072, 0.08, 0.001],
    ],
    tail: [
      [-0.432, 1.553, 1.558, 0.002],
      [-0.36, 1.419, 1.535, 0.016],
      [-0.186, 1.255, 1.436, 0.041],
      [-0.083, 1.129, 1.432, 0.055],
      [0, 1.113, 1.417, 0.057],
      [0.192, 1.306, 1.473, 0.043],
      [0.414, 1.459, 1.609, 0.032],
      [0.574, 1.612, 1.696, 0.014],
      [0.631, 1.713, 1.721, 0.001],
    ],
    fin: [0.217, -0.121, 0.72, 0.229],
    dark: 0x2a505e,
    light: 0xdde1d9,
  },
  16: {
    // great white
    sections: [
      [-1.62, 0.062, 0.059, 0.001],
      [-1.539, 0.102, -0.003, 0.103],
      [-1.394, 0.156, -0.087, 0.166],
      [-1.256, 0.215, -0.18, 0.238],
      [-1.095, 0.264, -0.233, 0.275],
      [-0.78, 0.34, -0.314, 0.332],
      [-0.386, 0.367, -0.339, 0.347],
      [0.062, 0.34, -0.293, 0.311],
      [0.493, 0.249, -0.196, 0.216],
      [0.827, 0.138, -0.126, 0.112],
      [1.098, 0.084, -0.078, 0.086],
      [1.24, 0.072, -0.064, 0.114],
      [1.427, 0, -0.001, 0.002],
    ],
    eye: [-1.284, 0.056, 0.026],
    mouth: [
      [-1.41, -0.069],
      [-1.335, -0.109],
      [-1.224, -0.118],
      [-1.109, -0.094],
      [-1.029, -0.118],
    ],
    dorsal: [
      [0.243, -0.402, 0.269, 0.072],
      [0.343, -0.295, 0.184, 0.048],
      [0.56, -0.135, 0.124, 0.039],
      [0.737, 0.036, 0.136, 0.024],
      [0.769, 0.103, 0.119, 0.001],
    ],
    flipper: [
      [0, -0.768, -0.282, 0.053],
      [0.147, -0.716, -0.312, 0.058],
      [0.362, -0.623, -0.299, 0.046],
      [0.785, -0.392, -0.207, 0.024],
      [1, -0.143, -0.131, 0.001],
    ],
    tail: [
      [-0.483, 1.548, 1.553, 0.001],
      [-0.404, 1.419, 1.516, 0.015],
      [-0.211, 1.252, 1.413, 0.029],
      [-0.077, 1.131, 1.409, 0.054],
      [0, 1.103, 1.39, 0.068],
      [0.15, 1.241, 1.421, 0.048],
      [0.423, 1.463, 1.547, 0.021],
      [0.491, 1.546, 1.561, 0.016],
      [0.572, 1.602, 1.612, 0.001],
    ],
    fin: [0.203, -0.142, 0.747, 0.354],
    dark: 0x526477,
    light: 0xe8e8e0,
  },
}
// Rest-space sections for a rounded melon, a beak or a broad baleen jaw.
// Profiles without a dorsal fin end in a low continuous ridge.
const smallWhale = studies[3]
studies[46] = {
  ...smallWhale,
  dark: 0xdeb7b8,
  light: 0xf6eae7,
  sections: smallWhale.sections.map(([x, top, base, w]) => [
    x,
    top + 0.049 * bell(x - 0.16, 0.332),
    base,
    w * 1.074,
  ]),
  dorsal: [
    [0.289, -0.17, 0.461, 0.067],
    [0.384, -0.01, 0.333, 0.048],
    [0.462, 0.087, 0.253, 0.025],
    [0.523, 0.216, 0.225, 0.002],
  ],
  fin: [0.194, -0.126, 0.463, 0.269],
}
for (const id of [11, 47]) {
  const white = id === 11
  studies[id] = {
    ...smallWhale,
    dark: white ? 0xd2d9dd : 0x404d55,
    light: white ? 0xfffaf1 : 0xa7b3b4,
    sections: [
      [-1.445, -0.065, -0.066, 0.001],
      [-1.407, 0.031, -0.135, 0.114],
      [-1.326, white ? 0.096 : 0.151, -0.178, 0.176],
      [-1.247, white ? 0.258 : 0.19, -0.201, 0.221],
      [-1.08, white ? 0.356 : 0.261, -0.243, white ? 0.286 : 0.246],
      [-0.861, white ? 0.306 : 0.305, -0.25, 0.276],
      [-0.427, 0.362, white ? -0.368 : -0.314, white ? 0.379 : 0.317],
      [0.017, 0.357, white ? -0.326 : -0.281, white ? 0.342 : 0.282],
      [0.463, 0.243, -0.198, 0.203],
      [0.904, 0.131, -0.116, 0.085],
      [1.227, 0.051, -0.056, 0.061],
      [1.419, 0.001, 0, 0.001],
    ],
    mouth: [
      [-1.445, -0.065],
      [-1.383, -0.083],
      [-1.261, -0.099],
      [-1.147, -0.056],
    ],
    eye: [-1.058, -0.011, white ? 0.026 : 0.021],
    dorsal: null,
    fin: [0.205, -0.133, white ? 0.447 : 0.378, white ? 0.291 : 0.224],
    flipper: smallWhale.flipper.map(([v, x, b, d]) => [
      v,
      x - (white ? 0.097 : 0.018) * Math.sin(v * Math.PI),
      b,
      d,
    ]),
  }
}
studies[4] = {
  ...smallWhale,
  dark: 0x263341,
  light: 0xe0dcd0,
  sections: [
    [-1.583, -0.036, -0.037, 0.001],
    [-1.526, 0.058, -0.163, 0.179],
    [-1.312, 0.148, -0.252, 0.306],
    [-1.054, 0.234, -0.318, 0.361],
    [-0.721, 0.321, -0.384, 0.406],
    [-0.26, 0.4, -0.417, 0.414],
    [0.211, 0.366, -0.342, 0.341],
    [0.544, 0.305, -0.235, 0.246],
    [0.783, 0.21, -0.167, 0.166],
    [1.126, 0.071, -0.068, 0.083],
    [1.401, 0.001, 0, 0.001],
  ],
  eye: [-0.855, -0.033, 0.024],
  mouth: [
    [-1.583, -0.036],
    [-1.441, -0.049],
    [-1.28, -0.097],
    [-1.021, -0.123],
    [-0.917, -0.087],
  ],
  fin: [0.273, -0.14, 1.038, 0.443],
  flipper: [
    [0, -0.69, -0.341, 0.069],
    [0.28, -0.512, -0.202, 0.064],
    [0.591, -0.288, -0.013, 0.054],
    [0.859, 0.004, 0.163, 0.03],
    [1, 0.296, 0.299, 0.001],
  ],
  dorsal: [
    [0.189, 0.311, 0.871, 0.051],
    [0.289, 0.443, 0.748, 0.042],
    [0.376, 0.562, 0.683, 0.025],
    [0.432, 0.69, 0.696, 0.001],
  ],
  tail: smallWhale.tail.map(([v, x, b, d]) => [v * 1.39, x, b, d]),
}

// Species-specific silhouette studies from the atlas. Values are normalized
// relative lengths, not measurements of the photographed individual.
Object.assign(studies[3], {
  sections: [
    [-1.56, -0.057, -0.058, 0.001],
    [-1.54, -0.024, -0.104, 0.061],
    [-1.48, -0.009, -0.113, 0.089],
    [-1.29, 0.019, -0.147, 0.123],
    [-1.215, 0.095, -0.166, 0.158],
    [-1.155, 0.192, -0.19, 0.195],
    [-1.06, 0.249, -0.218, 0.226],
    [-0.84, 0.298, -0.253, 0.273],
    [-0.49, 0.371, -0.318, 0.335],
    [-0.12, 0.378, -0.299, 0.319],
    [0.24, 0.307, -0.248, 0.241],
    [0.6, 0.207, -0.163, 0.139],
    [0.94, 0.107, -0.088, 0.078],
    [1.23, 0.048, -0.057, 0.051],
    [1.38, 0, 0, 0.001],
  ],
  eye: [-1.055, -0.027, 0.02],
  mouth: [
    [-1.56, -0.057],
    [-1.42, -0.069],
    [-1.27, -0.085],
    [-1.16, -0.086],
    [-1.08, -0.069],
  ],
  dorsal: [
    [0.27, -0.25, 0.41, 0.073],
    [0.36, -0.12, 0.35, 0.049],
    [0.47, 0.015, 0.268, 0.037],
    [0.62, 0.16, 0.29, 0.016],
    [0.68, 0.31, 0.315, 0.001],
  ],
})
Object.assign(studies[4], {
  sections: [
    [-1.61, -0.05, -0.05, 0.001],
    [-1.56, 0.045, -0.162, 0.2],
    [-1.43, 0.103, -0.254, 0.304],
    [-1.2, 0.174, -0.322, 0.371],
    [-0.93, 0.243, -0.372, 0.4],
    [-0.65, 0.325, -0.415, 0.43],
    [-0.18, 0.423, -0.424, 0.447],
    [0.21, 0.373, -0.355, 0.347],
    [0.56, 0.299, -0.226, 0.237],
    [0.81, 0.194, -0.146, 0.159],
    [1.13, 0.083, -0.07, 0.088],
    [1.4, 0.001, 0, 0.001],
  ],
  eye: [-0.9, -0.025, 0.019],
  mouth: [
    [-1.61, -0.05],
    [-1.46, -0.077],
    [-1.27, -0.103],
    [-1.05, -0.12],
    [-0.94, -0.102],
  ],
  fin: [0.27, -0.16, 1.15, 0.37],
  flipper: [
    [0, -0.7, -0.31, 0.063],
    [0.14, -0.65, -0.25, 0.068],
    [0.35, -0.48, -0.18, 0.057],
    [0.58, -0.31, 0.038, 0.043],
    [0.82, -0.09, 0.19, 0.024],
    [0.97, 0.205, 0.255, 0.006],
    [1, 0.26, 0.265, 0.001],
  ],
})
Object.assign(studies[8], {
  sections: [
    [-1.57, -0.035, -0.036, 0.001],
    [-1.547, 0.075, -0.11, 0.151],
    [-1.45, 0.18, -0.213, 0.239],
    [-1.24, 0.31, -0.288, 0.307],
    [-0.97, 0.392, -0.348, 0.371],
    [-0.55, 0.45, -0.392, 0.403],
    [-0.1, 0.443, -0.365, 0.383],
    [0.32, 0.343, -0.282, 0.282],
    [0.75, 0.199, -0.15, 0.154],
    [1.08, 0.103, -0.087, 0.087],
    [1.32, 0.044, -0.05, 0.065],
    [1.42, 0, 0, 0.001],
  ],
  eye: [-1.16, -0.026, 0.015],
  fin: [0.25, -0.186, 0.72, 0.24],
  flipper: [
    [0, -0.78, -0.35, 0.063],
    [0.18, -0.81, -0.21, 0.075],
    [0.42, -0.72, -0.106, 0.061],
    [0.7, -0.57, -0.08, 0.04],
    [0.88, -0.43, -0.13, 0.024],
    [0.97, -0.28, -0.19, 0.012],
    [1, -0.22, -0.216, 0.001],
  ],
  tail: [
    [0, 1.01, 1.414, 0.063],
    [0.1, 1.06, 1.51, 0.047],
    [0.34, 1.19, 1.52, 0.032],
    [0.51, 1.34, 1.565, 0.018],
    [0.68, 1.62, 1.625, 0.001],
  ],
})
Object.assign(studies[9], {
  sections: [
    [-1.62, -0.017, -0.018, 0.001],
    [-1.605, 0.039, -0.084, 0.23],
    [-1.573, 0.083, -0.122, 0.38],
    [-1.475, 0.126, -0.149, 0.435],
    [-1.317, 0.175, -0.195, 0.461],
    [-1.05, 0.235, -0.241, 0.462],
    [-0.74, 0.295, -0.287, 0.445],
    [-0.34, 0.335, -0.308, 0.38],
    [0.14, 0.302, -0.25, 0.291],
    [0.58, 0.211, -0.161, 0.186],
    [1.07, 0.088, -0.078, 0.09],
    [1.26, 0.057, -0.051, 0.066],
    [1.39, 0, 0, 0.001],
  ],
  eye: [-1.43, -0.006, 0.018],
  mouth: [
    [-1.62, -0.018],
    [-1.574, -0.043],
    [-1.51, -0.055],
    [-1.445, -0.062],
    [-1.4, -0.064],
  ],
  fin: [0.285, -0.13, 0.79, 0.26],
  dorsal: [
    [0.25, -0.12, 0.61, 0.075],
    [0.36, -0.017, 0.52, 0.065],
    [0.54, 0.17, 0.46, 0.043],
    [0.71, 0.35, 0.42, 0.02],
    [0.76, 0.42, 0.425, 0.001],
  ],
})
Object.assign(studies[11], {
  sections: [
    [-1.42, -0.08, -0.081, 0.001],
    [-1.4, 0.018, -0.145, 0.12],
    [-1.36, 0.112, -0.174, 0.185],
    [-1.31, 0.199, -0.201, 0.229],
    [-1.25, 0.271, -0.215, 0.268],
    [-1.19, 0.312, -0.232, 0.291],
    [-1.12, 0.329, -0.241, 0.307],
    [-1.04, 0.325, -0.245, 0.309],
    [-0.94, 0.303, -0.237, 0.283],
    [-0.779, 0.278, -0.242, 0.263],
    [-0.57, 0.32, -0.342, 0.332],
    [-0.26, 0.393, -0.407, 0.388],
    [0.1, 0.368, -0.358, 0.349],
    [0.49, 0.25, -0.234, 0.214],
    [0.91, 0.125, -0.117, 0.101],
    [1.22, 0.055, -0.059, 0.069],
    [1.44, 0, 0, 0.001],
  ],
  eye: [-1.058, -0.022, 0.02],
  mouth: [
    [-1.42, -0.08],
    [-1.34, -0.095],
    [-1.25, -0.111],
    [-1.16, -0.092],
    [-1.12, -0.084],
  ],
  fin: [0.215, -0.128, 0.52, 0.26],
  flipper: [
    [0, -0.71, -0.38, 0.047],
    [0.25, -0.65, -0.28, 0.057],
    [0.52, -0.49, -0.18, 0.045],
    [0.77, -0.34, -0.13, 0.029],
    [0.94, -0.22, -0.155, 0.012],
    [1, -0.16, -0.158, 0.001],
  ],
  tail: [
    [0, 1.03, 1.432, 0.048],
    [0.14, 1.08, 1.51, 0.04],
    [0.33, 1.2, 1.47, 0.027],
    [0.51, 1.36, 1.5, 0.017],
    [0.63, 1.57, 1.58, 0.001],
  ],
})
Object.assign(studies[16], {
  sections: [
    [-1.59, 0.049, 0.048, 0.001],
    [-1.55, 0.104, -0.024, 0.085],
    [-1.45, 0.157, -0.099, 0.179],
    [-1.32, 0.214, -0.192, 0.244],
    [-1.19, 0.258, -0.248, 0.296],
    [-0.93, 0.326, -0.321, 0.359],
    [-0.58, 0.376, -0.354, 0.384],
    [-0.22, 0.385, -0.341, 0.365],
    [0.22, 0.317, -0.284, 0.288],
    [0.63, 0.209, -0.166, 0.177],
    [0.9, 0.124, -0.092, 0.115],
    [1.16, 0.083, -0.061, 0.125],
    [1.35, 0.047, -0.045, 0.101],
    [1.43, 0, 0, 0.001],
  ],
  eye: [-1.27, 0.058, 0.025],
  mouth: [
    [-1.39, -0.139],
    [-1.32, -0.164],
    [-1.24, -0.19],
    [-1.13, -0.179],
    [-1.04, -0.145],
  ],
  fin: [0.27, -0.16, 0.82, 0.3],
  tail: [
    [-0.54, 1.54, 1.545, 0.001],
    [-0.43, 1.37, 1.5, 0.014],
    [-0.2, 1.23, 1.41, 0.029],
    [-0.07, 1.12, 1.41, 0.056],
    [0, 1.1, 1.41, 0.07],
    [0.15, 1.21, 1.43, 0.05],
    [0.42, 1.4, 1.54, 0.027],
    [0.58, 1.57, 1.64, 0.012],
    [0.64, 1.65, 1.66, 0.001],
  ],
})
Object.assign(studies[46], {
  sections: [
    [-1.68, -0.063, -0.064, 0.001],
    [-1.64, -0.027, -0.099, 0.061],
    [-1.56, -0.015, -0.12, 0.085],
    [-1.35, 0.019, -0.141, 0.103],
    [-1.24, 0.087, -0.166, 0.141],
    [-1.12, 0.167, -0.199, 0.197],
    [-0.99, 0.229, -0.228, 0.242],
    [-0.76, 0.294, -0.262, 0.284],
    [-0.37, 0.362, -0.304, 0.319],
    [0.02, 0.371, -0.282, 0.296],
    [0.25, 0.36, -0.247, 0.242],
    [0.54, 0.234, -0.15, 0.146],
    [0.91, 0.117, -0.085, 0.074],
    [1.23, 0.05, -0.051, 0.057],
    [1.4, 0, 0, 0.001],
  ],
  eye: [-1.018, -0.029, 0.02],
  mouth: [
    [-1.68, -0.063],
    [-1.48, -0.078],
    [-1.29, -0.086],
    [-1.13, -0.078],
    [-1.05, -0.058],
  ],
  // Rounded paddle tip and a recessed centre in the trailing fluke edge.
  flipper: [
    [0, -0.728, -0.388, 0.056],
    [0.19, -0.681, -0.354, 0.052],
    [0.5, -0.547, -0.24, 0.037],
    [0.8, -0.393, -0.182, 0.025],
    [0.944, -0.3, -0.173, 0.014],
    [0.99, -0.246, -0.19, 0.006],
    [1, -0.216, -0.214, 0.001],
  ],
  tail: [
    [0, 1.054, 1.374, 0.052],
    [0.064, 1.061, 1.478, 0.048],
    [0.16, 1.086, 1.501, 0.045],
    [0.342, 1.176, 1.511, 0.031],
    [0.494, 1.337, 1.553, 0.021],
    [0.583, 1.515, 1.585, 0.009],
    [0.604, 1.584, 1.587, 0.001],
  ],
  dorsal: [
    [0.271, -0.111, 0.476, 0.06],
    [0.392, 0.046, 0.391, 0.043],
    [0.463, 0.135, 0.303, 0.024],
    [0.527, 0.238, 0.299, 0.011],
    [0.534, 0.269, 0.271, 0.001],
  ],
})
Object.assign(studies[47], {
  sections: [
    [-1.398, -0.039, -0.04, 0.001],
    [-1.381, 0.022, -0.116, 0.091],
    [-1.349, 0.129, -0.151, 0.157],
    [-1.286, 0.221, -0.195, 0.21],
    [-1.177, 0.272, -0.251, 0.263],
    [-0.974, 0.297, -0.266, 0.286],
    [-0.754, 0.311, -0.274, 0.302],
    [-0.36, 0.343, -0.347, 0.349],
    [0.055, 0.342, -0.32, 0.319],
    [0.47, 0.247, -0.216, 0.215],
    [0.88, 0.12, -0.104, 0.102],
    [1.18, 0.056, -0.052, 0.067],
    [1.4, 0, 0, 0.001],
  ],
  eye: [-1.067, -0.036, 0.021],
  mouth: [
    [-1.398, -0.039],
    [-1.339, -0.078],
    [-1.232, -0.099],
    [-1.159, -0.083],
    [-1.124, -0.069],
  ],
  fin: [0.208, -0.143, 0.447, 0.207],
  flipper: [
    [0, -0.65, -0.34, 0.047],
    [0.24, -0.6, -0.24, 0.048],
    [0.54, -0.468, -0.143, 0.038],
    [0.811, -0.297, -0.107, 0.022],
    [0.942, -0.214, -0.111, 0.014],
    [1, -0.16, -0.159, 0.001],
  ],
  tail: [
    [0, 1.08, 1.4, 0.049],
    [0.14, 1.11, 1.49, 0.041],
    [0.28, 1.2, 1.48, 0.028],
    [0.43, 1.36, 1.49, 0.02],
    [0.54, 1.54, 1.545, 0.001],
  ],
})
export const isPelagic = (id) => Object.hasOwn(studies, id)
const night = new T.Color(0x0b1218),
  cream = new T.Color(0xe6e5d6)
function finish(p, pts, colors, indices, roughness = 0.47) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return mesh(p, g, new T.MeshStandardMaterial({ vertexColors: true, roughness, side: T.DoubleSide }))
}
function ring(idx, i, j, k, n) {
  if (!i) return
  const l = j === n - 1 ? k + 1 - n : k + 1
  idx.push(k - n, l - n, k, l - n, l, k)
}
// Distorted spot rows and pale crossbars maintain their spacing as the tail bends.
function pattern(c, x, across, freq = 1) {
  const u = (x + 0.019 * Math.sin(17 * across) + 0.031 * Math.sin(6 * across + x * 4)) * freq
  const v = across * freq + 0.012 * Math.sin(11 * x + across * 3)
  const i = Math.round(11 * u),
    j = Math.round(13 * v)
  const d = Math.hypot(u - i / 11 + 0.031 * noise(i, j), v - j / 13 + 0.028 * noise(j, i))
  const r = 0.013 + 0.008 * noise(i - 71, j + 24)
  const cross = bell(Math.sin(17.28 * (u + 0.045)), 0.092)
  c.lerp(cream, 0.13 * cross + 0.64 * (1 - ease(r - 0.004, r + 0.006, d)))
}
function hydrofoil(parent, keys, point, paint, res = 40) {
  const path = profile(keys),
    pts = [],
    colors = [],
    idx = [],
    m = 32
  for (let i = 0; i <= res; i++) {
    const [v, leading, trailing, thick] = path(T.MathUtils.lerp(keys[0][0], keys.at(-1)[0], i / res))
    for (let j = 0; j < m; j++) {
      const t = (j * tau) / m,
        u = (1 - Math.cos(t)) * 0.5
      const x = leading + u * (trailing - leading)
      const h = thick * Math.sin(t) * (1.36 - 0.98 * u)
      const [X, Y, Z] = point(v, x, h, u)
      ring(idx, i, j, pts.length / 3, m)
      pts.push(X, Y, Z)
      const c = paint(v, x, h, u)
      colors.push(c.r, c.g, c.b)
    }
  }
  return finish(parent, pts, colors, idx)
}
export function pelagic(parent, id, steps) {
  const config = studies[id],
    spine = profile(config.sections),
    lip = profile(config.mouth)
  const hump = id === 4
  const orca = id === 8,
    dolphin = id === 3,
    whale = id === 9,
    shark = whale || id === 16
  const dark = new T.Color(config.dark),
    light = new T.Color(config.light)
  const [ex, ey, r] = config.eye
  const start = config.sections[0][0],
    end = config.sections.at(-1)[0]
  const pts = [],
    rgb = [],
    coating = [],
    idx = [],
    n = 128,
    m = whale ? 488 : 304
  const mouthEnd = config.mouth.at(-1)[0],
    mouthStart = config.mouth[0][0]
  const gill = (x, y) => {
    const a = x - (whale ? -0.948 : -0.855) - 0.036 * Math.cos(11 * y)
    const spacing = whale ? 0.078 : 0.055
    const j = Math.round(a / spacing)
    if (j < 0 || j > 4) return 0
    return bell(a - j * spacing, 0.009) * ease(-0.192, -0.129, y) * (1 - ease(0.098, 0.177 - 0.008 * j, y))
  }
  const sectionPower = (x) => (whale ? 1 - 0.53 * (1 - ease(-1.48, -0.82, x)) : hump ? 0.94 : 1)
  function width(x, y) {
    const [, top, base, w] = spine(x)
    if (top - base < 1e-7) return 0
    const v = (2 * (y - base)) / (top - base) - 1
    const power = sectionPower(x)
    return w * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 2 / power)), power * 0.5)
  }
  for (let i = 0; i <= m; i++) {
    const [x, top, base, w] = spine(T.MathUtils.lerp(start, end, i / m))
    const mid = (top + base) * 0.5,
      ry = (top - base) * 0.5
    const mouthY = lip(x)[1]
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n,
        cy = Math.cos(a),
        sz = Math.sin(a)
      const power = sectionPower(x)
      let y = mid + Math.sign(cy) * Math.pow(Math.abs(cy), power) * ry,
        z = w * Math.sign(sz) * Math.pow(Math.abs(sz), power)
      let bodyX = x
      // Carved dorsal ridge/tubercles, rather than detached beads. A beaked
      // dolphin also has a cheek and narrow throat, not an all-ellipse head.
      let relief = 0
      if (hump) {
        for (let k = 0; k < 12; k++) {
          const tx = -1.53 + k * 0.049,
            az = 0.4 + (k % 3) * 0.36
          relief += 0.016 * bell(x - tx, 0.024) * bell(Math.acos(cy) - az, 0.106)
        }
      }
      if (id === 47) {
        const dorsal =
          (1 - ease(0.065, 0.18, Math.acos(cy))) * ease(-0.62, -0.32, x) * (1 - ease(0.73, 1.2, x))
        relief +=
          dorsal *
          (0.019 +
            0.007 *
              Math.pow(Math.max(0, Math.cos(130 * x)), 6) *
              Math.pow(Math.max(0, Math.cos(54 * Math.acos(cy))), 6))
      }
      if (id === 11) {
        relief += 0.018 * bell(Math.acos(cy), 0.14) * ease(-0.3, 0.05, x) * (1 - ease(0.7, 1.0, x))
        relief -= 0.011 * bell(x + 0.78, 0.11) * bell(Math.acos(cy) - 2, 0.48)
      }
      if (dolphin || id === 46) relief += 0.009 * bell(x + 0.98, 0.18) * bell(Math.acos(cy) - 1.88, 0.32)
      if (shark)
        relief +=
          (id === 16 ? 0.073 : 0.032) * bell(x - 1.18, 0.23) * bell(Math.acos(cy) - Math.PI * 0.5, 0.13)
      y += cy * relief
      z += sz * relief
      // Whale-shark's transverse mouth continues across the broad front
      // plane, not only along the visible side of the body.
      const opening = whale ? 1 - ease(-1.572, -1.443, x) : 0
      const frontal = opening * bell(y - 0.011 + 0.12 * z * z, 0.028)
      bodyX += 0.044 * frontal
      // White shark has a parabolic ventral mouth: connect the paired sides
      // under the snout instead of ending with short lateral smile lines.
      const ventral =
        id === 16 ? bell(x - (-1.35 + 0.16 * Math.min(1, Math.abs(sz))), 0.016) * ease(0.5, 0.84, -cy) : 0
      y += 0.022 * ventral
      const arc = Math.acos(cy)
      const grain = noise(x * 35, arc * 16) + noise(x * 98, arc * 53) * 0.47
      const eyeSocket = bell(x - ex, r * 1.74) * bell(y - ey, r * 1.36)
      const mouth =
        ease(mouthStart - 0.01, mouthStart + 0.012, x) * (1 - ease(mouthEnd - 0.033, mouthEnd, x))
      const dy = y - mouthY,
        fold = mouth * bell(dy, id === 16 ? 0.017 : 0.009)
      const incisions = shark ? gill(x, y) : 0
      const ridge = whale
        ? (0.015 * bell(arc - 0.82, 0.091) +
            0.009 * bell(arc - 1.201, 0.071) +
            0.009 * bell(arc - 1.51, 0.084)) *
          ease(-1.29, -0.563, x) *
          (1 - ease(0.61, 1.21, x))
        : 0
      const recess = 0.011 * fold + 0.01 * eyeSocket + 0.025 * incisions
      z += sz * (ridge - recess)
      y += cy * (ridge - recess * 0.4)
      const c = dark.clone()
      if (hump) {
        const pleats =
          Math.pow(0.5 + 0.5 * Math.cos(66 * arc), 4) * ease(0.072, 0.58, -cy) * (1 - ease(-1.1, 0.04, x))
        c.lerp(light, ease(0.411, 0.76, -cy + 0.13 * grain)).multiplyScalar(1 - 0.53 * pleats)
        y += 0.014 * pleats
        z += sz * 0.006 * pleats
      } else if (id === 11 || id === 46 || id === 47) {
        c.lerp(light, ease(0.03, 0.83, -cy + 0.08 * grain))
        if (id === 46)
          c.lerp(new T.Color(0x907c82), 0.59 * ease(0.14, 0.395, grain) * ease(-0.44, 0.28, cy))
        if (id === 47) {
          // One continuous narrow ridge. Keep the throat lighter than the crown.
          c.lerp(light, 0.29 * bell(x + 1.19, 0.481) * ease(-0.25, 0.62, -cy))
          c.lerp(light, 0.09 * bell(x + 0.96, 0.74))
        }
      } else if (orca) {
        const saddle = bell(x - 0.368 - 0.182 * (arc - 0.98), 0.213) * bell(arc - 0.672, 0.417)
        c.lerp(new T.Color(0x9ba4ad), saddle * 0.96)
      } else if (dolphin) {
        const streak = bell(y + 0.055 + 0.204 * (x + 0.98), 0.017) * bell(x + 0.879, 0.176)
        const cape = ease(-0.08, 0.17, y - 0.066 * Math.sin(5 * x) - 0.034 * grain)
        c.lerp(new T.Color(0x9aaeb9), 0.73 * (1 - cape))
        c.lerp(light, ease(0.38, 0.91, -cy + 0.35 * bell(x + 1.41, 0.31)))
        c.lerp(night, 0.38 * streak)
      } else if (whale) {
        // Sample the spot pattern per fragment below.
        c.lerp(light, ease(0.537, 0.727, -cy + 0.048 * grain))
      } else {
        const line =
          -0.116 +
          0.046 * Math.sin(5 * x + 0.7) +
          0.071 * bell(x + 1.365, 0.33) +
          0.026 * grain +
          0.021 * noise(x * 61, y * 61)
        c.lerp(light, ease(-0.036, 0.009, line - y) * ease(0.02, 0.251, end - x))
      }
      const mottling = noise(x * 14, arc * 9) + 0.32 * grain
      if (hump) c.lerp(light, 0.39 * ease(0.153, 0.55, mottling) * ease(0.54, 0.91, -cy))
      if (id === 46) c.lerp(new T.Color(0xd78c89), 0.37 * bell(x + 0.941, 0.53) * bell(cy - 0.046, 0.48))
      if (id === 11) c.lerp(new T.Color(0xafbcbd), 0.32 * ease(0.08, 0.51, mottling))
      if (id === 47) c.lerp(light, 0.41 * bell(arc - 2.15, 0.27) * bell(x + 0.82, 0.71))
      if (dolphin) c.lerp(night, 0.44 * bell(y - ey + 0.132 * (x - ex), 0.025) * bell(x - ex, 0.16))
      if (orca) c.lerp(new T.Color(0x627887), 0.21 * ease(0.18, 0.65, cy) * bell(x - 0.43, 0.69))
      if (shark)
        c.lerp(
          light,
          0.3 *
            bell(x - (whale ? -0.948 : -0.855) - 0.036 * Math.cos(11 * y) - 0.013, 0.009) *
            ease(0.096, 0.156, 0.23 - Math.abs(y)),
        )
      c.multiplyScalar(0.942 + 0.107 * grain + 0.089 * noise(x * 4, arc * 2))
      c.lerp(
        night,
        clamp(
          0.45 * eyeSocket +
            0.93 * incisions +
            (id === 16 ? 0.79 : 0.69) * fold +
            1.562 * frontal +
            0.9 * ventral,
          0,
          1,
        ),
      )
      ring(idx, i, j, pts.length / 3, n)
      pts.push(bodyX, y, z)
      rgb.push(c.r, c.g, c.b)
      if (whale || orca) coating.push(arc, w, 1 - clamp(fold + incisions + eyeSocket + frontal, 0, 1))
    }
  }
  const body = finish(parent, pts, rgb, idx, shark ? 0.6 : 0.51)
  if (whale || orca) markings(body, whale, coating)
  if (whale) {
    // Stretch both lips around a recessed, dark oral surface. Preserve
    // vertex order so the existing swimming shader continues to bend it.
    const p = body.geometry.attributes.position,
      rest = p.array.slice(),
      lipVertices = []
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j),
        y = p.getY(j),
        z = p.getZ(j)
      if (x > -1.395) continue
      const rim = (1 - ease(-1.548, -1.395, x)) * (1 - ease(0.192, 0.388, Math.abs(z)))
      const jaw = ease(-0.023, 0.023, y - 0.011 + 0.12 * z * z)
      lipVertices.push([j, rim * (jaw * 0.051 - (1 - jaw) * 0.129)])
    }
    steps.push((t) => {
      const feed = ease(-0.34, 0.81, Math.sin(t * 0.869 - 2.972))
      for (const [j, dy] of lipVertices) p.setY(j, rest[3 * j + 1] + dy * feed)
      p.needsUpdate = true
      body.geometry.computeVertexNormals()
    })
  }
  // Rigid facial features stay ahead of the first bending segment.
  const face = group(parent)
  const globe = new T.SphereGeometry(1, 28, 18)
  for (const s of [-1, 1]) {
    const joint = group(face, ex, ey, s * (width(ex, ey) - 0.003))
    joint.rotation.y = -s * Math.atan((width(ex + 0.01, ey) - width(ex - 0.01, ey)) / 0.02)
    // Wet corneal patch sits down in the sculpted orbital recess; no
    // oversized separate black eyeball or fixed bright bead.
    const eyeMaterial = new T.MeshStandardMaterial({ color: 0x0a131a, roughness: 0.22 })
    ball(joint, eyeMaterial, -0.002, 0, s * r * 0.018, r * 0.98, r * (shark ? 0.83 : 0.69), r * 0.44)
    ball(joint, new T.MeshBasicMaterial({ color: 0xa7ccd9 }), -0.26 * r, 0.19 * r, s * r * 0.446, 0.098 * r)
    if (shark) {
      // Paired olfactory openings on the underside of the snout.
      const x = start + (ex - start) * 0.57,
        [, hi, lo] = spine(x),
        y = lo + (hi - lo) * 0.32
      const nostril = ball(face, 0x293537, x, y, s * width(x, y), r * 0.69, r * 0.27, r * 0.15)
      nostril.rotation.z = -0.27
      if (whale) nostril.position.x += 0.088
    } else if (hump || s === 1) {
      // Baleen whales have two blowholes; toothed whales have one.
      const x = hump ? -0.662 : orca ? -0.977 : -0.856
      const vent = ball(
        face,
        0x293237,
        x,
        spine(x)[1] - 0.001,
        hump ? s * 0.023 : 0,
        hump ? 0.032 : 0.024,
        0.006,
        hump ? 0.012 : 0.034,
      )
      vent.rotation.y = hump ? -s * 0.4 : 0
    }
    const points = []
    for (let i = 0; i <= 44; i++) {
      const x = mouthStart + ((mouthEnd - mouthStart) * i) / 44,
        y = lip(x)[1]
      points.push(V(x, y, s * Math.max(0, width(x, y) - 0.013)))
    }
    if (!whale) mesh(face, new T.TubeGeometry(new T.CatmullRomCurve3(points), 54, 0.0023, 6), 0x151925)
    const [z, y, span, drop] = config.fin
    const flap = group(parent, 0, y, s * z)
    hydrofoil(
      flap,
      config.flipper,
      (v, x, h, u) => [
        x - (hump ? 0.032 * Math.pow(Math.max(0, Math.cos(48 * v)), 2) * (1 - u) ** 3 : 0),
        h - v * drop - 0.028 * Math.sin(v * Math.PI),
        s * v * span,
      ],
      (v, x, h, u) => {
        const c = dark.clone().multiplyScalar(0.86 + 0.33 * v)
        if (hump) c.lerp(light, 0.72 + 0.24 * noise(v * 21, x * 32))
        if (whale) pattern(c, x, v * span)
        if (!orca) c.lerp(light, 0.69 * ease(0.002, 0.018, -h) * (1 - ease(0.75, 1, v)))
        return c
      },
      75,
    )
    steps.push(
      (t) =>
        (flap.rotation.x =
          s *
          ((hump ? 0.235 : orca ? 0.129 : whale ? 0.064 : 0.112) *
            Math.sin((hump ? 0.89 : 1.48) * t + 0.13 * s) -
            0.04)),
    )
    if (shark)
      hydrofoil(
        parent,
        [
          [0, 0.381, 0.651, 0.026],
          [0.12, 0.514, 0.691, 0.02],
          [0.206, 0.688, 0.698, 0.001],
        ],
        (v, x, h) => [x, -0.104 - v * 0.844 + h, s * (0.083 + v)],
        () => dark.clone().lerp(light, 0.49),
      )
  }
  face.traverse((obj) => {
    if (!obj.isMesh) return
    obj.userData.rigid = true
    if (obj.geometry.type === 'SphereGeometry') obj.geometry = globe
  })
  const vertical = (v, x, h) => [x, v, h]
  function paint(v, x, h, u) {
    const c = dark.clone().multiplyScalar(0.91 + 0.164 * noise(14 * x, 11 * v))
    if (whale) pattern(c, x, v + 0.22)
    return c
  }
  if (config.dorsal) {
    // Sink the full base into the curved back, including the trailing edge.
    const root = config.dorsal[0][0]
    hydrofoil(parent, config.dorsal, (v, x, h) => {
      const recess = Math.max(0, root + 0.03 - spine(x)[1])
      return [x, v - recess * (1 - ease(root, root + 0.15, v)), h]
    }, paint, 62)
  }
  if (shark) {
    hydrofoil(parent, config.tail, vertical, paint, 96)
    for (const side of [-1, 1]) {
      const dx = side === 1 ? 0 : 0.065
      hydrofoil(
        parent,
        [
          [0.065, 0.748, 0.988, 0.021],
          [0.132, 0.786, 0.948, 0.016],
          [0.21, 0.876, 0.89, 0.001],
        ],
        (v, x, h) => [x + dx, side * v, h],
        paint,
      )
    }
  } else {
    // Loft both flukes through one centre ring. The paired halves share
    // their normal across the midline and still retain the trailing notch.
    const left = config.tail.slice(1).reverse().map(([v, x, b, d]) => [-v, x, b, d])
    hydrofoil(
      parent,
      [...left, ...config.tail],
      (v, x, h) => {
        const r = Math.abs(v)
        return [x, h - (0.048 * r + 0.036 * Math.sin(r * 6)) * ease(0, 0.092, r), v]
      },
      (v, x, h) =>
        dark
          .clone()
          .lerp(light, (hump ? 0.85 : 0.54) * ease(0.004, 0.021, -h))
          .multiplyScalar(0.95 + 0.1 * noise(Math.abs(v) * 18, x * 38)),
      80,
    )
  }
}

// Interpolate the undeformed surface coordinates so markings do not swim
// across the skin. Anti-alias fine spots even on small, distant companions.
function markings(body, whale, coating) {
  body.geometry.setAttribute('coatParam', new T.Float32BufferAttribute(coating, 3))
  body.material.customProgramCacheKey = () => (whale ? 'spotRows' : 'eyePatch')
  body.material.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 skinXYZ; varying vec3 skinAttr;\n'
    shader.vertexShader =
      varying +
      'attribute vec3 coatParam;\n' +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        '#include <color_vertex>\n skinXYZ=position; skinAttr=coatParam;',
      )
    const spots = `
      float arc=skinAttr.x;
      float radius=skinAttr.y;
      float across=arc*mix(.24,.398,smoothstep(.08,.41,radius));
      float along=x-.56*(.426-radius)*(1.-smoothstep(-1.52,-1.21,x))-.062*exp(-10.*(x+1.56)*(x+1.56))*cos(arc);
      vec2 p=vec2(along,across);
      p+=.016*vec2(sin(15.*p.y+4.*p.x)+cos(5.*p.y),sin(9.*p.x+p.y));
      vec2 grid=p*vec2(14.,17.);
      vec2 cell=floor(grid+.5);
      vec2 jitter=fract(sin(vec2(dot(cell,vec2(13.723,38.33)),dot(cell,vec2(94.145,7.135))))*4358.55);
      vec2 d=grid-cell+.54*(jitter-.5);
      float aa=clamp(length(fwidth(d))*.42,.016,.14);
      float r=.092+.134*jitter.y;
      float bar=1.-smoothstep(.02,.147,abs(sin((grid.x+.47)*1.5707963)));
      float mark=.77*(1.-smoothstep(r-aa,r+aa,length(d)))+.048*bar;
      float region=(1.-smoothstep(1.88,2.29,arc))*smoothstep(.059,.165,radius);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.90,.86),region*mark*skinAttr.z);
    `
    const eyePatch = `
      float boundary=-.286+.168*exp(-14.*(x+1.13)*(x+1.13))+.289*exp(-13.*(x+1.62)*(x+1.62));
      float bib=1.-smoothstep(boundary-.007,boundary+.006,y);
      float ovalMark=length(vec2((x+.902)/.167,(y-.083-.26*(x+.902))/.054));
      float flank=length(vec2((x-.181)/.44,(y+.219+.274*(x-.181))/.104));
      float white=max(bib,1.-smoothstep(.954,1.031,min(flank,ovalMark)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.964,.946,.879),white*skinAttr.z);
    `
    shader.fragmentShader =
      varying +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n{float x=skinXYZ.x,y=skinXYZ.y;' + (whale ? spots : eyePatch) + '}',
      )
  }
}
