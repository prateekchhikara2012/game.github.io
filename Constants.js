export const GRAVITY = {
    DOWN: {
        rotation: [0, 0, 0],
        vector: [0, -9.8, 0],
        label: 'DOWN'
    },
    UP: {
        rotation: [0, 0, Math.PI],
        vector: [0, 9.8, 0],
        label: 'UP'
    },
    LEFT: {
        rotation: [0, 0, -Math.PI / 2],
        vector: [-9.8, 0, 0],
        label: 'LEFT'
    },
    RIGHT: {
        rotation: [0, 0, Math.PI / 2],
        vector: [9.8, 0, 0],
        label: 'RIGHT'
    }
};

export const LANE_WIDTH = 2.5;
export const TUNNEL_SIZE = 10; // Width/Height of the square tunnel
export const SEGMENT_LENGTH = 50;
export const INITIAL_SPEED = 15;
export const MAX_SPEED = 50;
export const ACCELERATION = 0.05;
