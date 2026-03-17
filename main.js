const CELL_TYPES = {
    WALL: 0,
    FLOOR: 1,
    DOOR: 2,
    STAIRS_DOWN: 3,
    CHEST: 4
};

const player = {
    name: 'Héros',
    x: 1, y: 1,  
    stats: {
        hp: 100, maxHp: 100,
        attack: 15,
        defense: 5,
        speed: 1,
        level: 1,
        xp: 0,
        xpToNext: 100
    },
    inventory: [],
    equipment: {
        weapon: null,
        armor: null,
        accessory: null
    },
    gold: 0,

    move(dx, dy) {
        const newX = this.x + dx;
        const newY = this.y + dy;
        if (map[newY] && map[newY][newX] !== CELL_TYPES.WALL) {
            this.x = newX;
            this.y = newY;
            updateDisplay();
        }
    },

    updateDisplay() {
        document.getElementById('pos').textContent = `${this.x},${this.y}`;
        document.getElementById('hp').textContent = `${this.stats.hp}/${this.stats.maxHp}`;
    }
};

const WIDTH = 20;
const HEIGHT = 15;
let map = [];

function generateMap() {
    map = Array(HEIGHT).fill().map(() => Array(WIDTH).fill(CELL_TYPES.WALL));

    const rooms = [];
    const carveFloor = (x, y) => {
        if (y >= 0 && y < HEIGHT && x >= 0 && x < WIDTH) {
            map[y][x] = CELL_TYPES.FLOOR;
        }
    };
    const roomCenter = (r) => ({
        x: Math.floor(r.x + r.w / 2),
        y: Math.floor(r.y + r.h / 2)
    });
    const carveCorridorL = (a, b) => {
        if (Math.random() < 0.5) {
            const stepX = a.x <= b.x ? 1 : -1;
            for (let x = a.x; x !== b.x; x += stepX) carveFloor(x, a.y);
            const stepY = a.y <= b.y ? 1 : -1;
            for (let y = a.y; y !== b.y; y += stepY) carveFloor(b.x, y);
        } else {
            const stepY = a.y <= b.y ? 1 : -1;
            for (let y = a.y; y !== b.y; y += stepY) carveFloor(a.x, y);
            const stepX = a.x <= b.x ? 1 : -1;
            for (let x = a.x; x !== b.x; x += stepX) carveFloor(x, b.y);
        }
        carveFloor(b.x, b.y);
    };

    const intersects = (a, b, padding = 0) => !(
        a.x + a.w - 1 + padding < b.x ||
        b.x + b.w - 1 + padding < a.x ||
        a.y + a.h - 1 + padding < b.y ||
        b.y + b.h - 1 + padding < a.y
    );

    for (let i = 0; i < 6; i++) {  
        let roomW, roomH, roomX, roomY;
        let room = null;

        for (let tries = 0; tries < 60; tries++) {
            roomW = Math.floor(Math.random() * 5) + 3;
            roomH = Math.floor(Math.random() * 4) + 2;
            roomX = Math.floor(Math.random() * (WIDTH - roomW - 1)) + 1;
            roomY = Math.floor(Math.random() * (HEIGHT - roomH - 1)) + 1;
            const candidate = { x: roomX, y: roomY, w: roomW, h: roomH };

            if (!rooms.some(r => intersects(candidate, r, 1))) {
                room = candidate;
                break;
            }
        }

        if (!room) continue;

        for (let y = room.y; y < room.y + room.h; y++) {
            for (let x = room.x; x < room.x + room.w; x++) {
                map[y][x] = CELL_TYPES.FLOOR;
            }
        }

        rooms.push(room);
    }

    for (let i = 1; i < rooms.length; i++) {
        carveCorridorL(roomCenter(rooms[i - 1]), roomCenter(rooms[i]));
    }

    for (let y = 1; y < HEIGHT - 1; y++) {
        for (let x = 1; x < WIDTH - 1; x++) {
            if (map[y][x] !== CELL_TYPES.WALL) continue;
            const n = [map[y - 1][x], map[y + 1][x], map[y][x - 1], map[y][x + 1]];
            if (n.every(v => v !== CELL_TYPES.WALL)) {
                map[y][x] = CELL_TYPES.FLOOR;
            }
        }
    }

    const isInside = (x, y) => x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT;
    const hasWallNeighbor4 = (x, y) => {
        const n = [
            { x, y: y - 1 },
            { x, y: y + 1 },
            { x: x - 1, y },
            { x: x + 1, y }
        ];
        return n.some(p => !isInside(p.x, p.y) || map[p.y][p.x] === CELL_TYPES.WALL);
    };

    for (const room of rooms) {
        if (Math.random() >= 0.33) continue;

        const rand = Math.floor(Math.random() * 3);

        if (rand === 1) {
            const candidates = [];

            for (let x = room.x + 1; x <= room.x + room.w - 2; x++) {
                candidates.push({ x, y: room.y });
                candidates.push({ x, y: room.y + room.h - 1 });
            }
            for (let y = room.y + 1; y <= room.y + room.h - 2; y++) {
                candidates.push({ x: room.x, y });
                candidates.push({ x: room.x + room.w - 1, y });
            }

            const valid = candidates.filter(p =>
                map[p.y][p.x] === CELL_TYPES.FLOOR && hasWallNeighbor4(p.x, p.y)
            );

            if (valid.length) {
                const pick = valid[Math.floor(Math.random() * valid.length)];
                map[pick.y][pick.x] = CELL_TYPES.DOOR;
            }
        } else {
            const candidates = [];
            const ix0 = room.x + 1, ix1 = room.x + room.w - 2;
            const iy0 = room.y + 1, iy1 = room.y + room.h - 2;

            if (room.w >= 3 && room.h >= 3) {
                for (let y = iy0; y <= iy1; y++) {
                    for (let x = ix0; x <= ix1; x++) {
                        if (map[y][x] === CELL_TYPES.FLOOR) candidates.push({ x, y });
                    }
                }
            }

            if (!candidates.length) {
                for (let y = room.y; y < room.y + room.h; y++) {
                    for (let x = room.x; x < room.x + room.w; x++) {
                        if (map[y][x] === CELL_TYPES.FLOOR) candidates.push({ x, y });
                    }
                }
            }

            if (candidates.length) {
                const pick = candidates[Math.floor(Math.random() * candidates.length)];
                map[pick.y][pick.x] = rand === 0 ? CELL_TYPES.STAIRS_DOWN : CELL_TYPES.CHEST;
            }
        }
    }
    let placed = false;
    for (let attempts = 0; attempts < WIDTH * HEIGHT; attempts++) {
        player.x = Math.floor(Math.random() * WIDTH);
        player.y = Math.floor(Math.random() * HEIGHT);
        if (map[player.y][player.x] !== CELL_TYPES.WALL) {
            placed = true;
            break;
        }
    }
    if (!placed) {
        outer: for (let y = 0; y < HEIGHT; y++) {
            for (let x = 0; x < WIDTH; x++) {
                if (map[y][x] !== CELL_TYPES.WALL) {
                    player.x = x;
                    player.y = y;
                    placed = true;
                    break outer;
                }
            }
        }
    }
}


function renderMap() {
    const mapDiv = document.getElementById('map');
    mapDiv.innerHTML = '';  

    for (let y = 0; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
            const cell = document.createElement('div');
            cell.className = 'cell';

            switch (map[y][x]) {
                case CELL_TYPES.WALL: cell.classList.add('wall'); break;
                case CELL_TYPES.FLOOR: cell.classList.add('floor'); break;
                case CELL_TYPES.DOOR: cell.classList.add('door'); break;
                case CELL_TYPES.STAIRS_DOWN: cell.classList.add('stairs'); break;
                case CELL_TYPES.CHEST: cell.classList.add('chest'); break;
            }

            if (x === player.x && y === player.y) {
                const playerEl = document.createElement('div');
                playerEl.className = 'player';
                cell.appendChild(playerEl);
            }

            mapDiv.appendChild(cell);
        }
    }
}

function updateDisplay() {
    renderMap();
    player.updateDisplay();
}

document.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    switch (e.key) {
        case 'ArrowUp':
        case 'z': case 'Z': player.move(0, -1); break;
        case 'ArrowDown':
        case 's': case 'S': player.move(0, 1); break;
        case 'ArrowLeft':
        case 'q': case 'Q': player.move(-1, 0); break;
        case 'ArrowRight':
        case 'd': case 'D': player.move(1, 0); break;
    }
});

generateMap();
updateDisplay();
console.log('DungeonForge');